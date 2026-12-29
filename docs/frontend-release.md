# Gamebus 前端发布

门禁、生产构建和浏览器验收只在本地执行。CI 只下载已经验收的产物、校验其源码身份及文件摘要、上传 OSS、保存回滚入口并刷新 CDN；不再安装 pnpm/Node/Playwright，不运行 lint、单元测试、UI 回归或重新构建。

1. 在独立、干净且已提交的前端工作树运行 pnpm verify:release。它执行 lint、单元测试、生产构建、UI 静态基线、产物校验测试，以及 scripts/release-checks.json 中的开发态和生产态浏览器回归。
2. 成功后在 /tmp/gamebus-frontend-release-* 输出日志、已验证的 frontend-dist.tar.gz 和 release-manifest.json。源码变化或任一步失败都不能生成可发布的完整产物。
3. 按用户已有授权创建/合并 PR。源码树与验收时一致时，合并提交的 SHA 可以写入产物清单；若 main 的源码树不同，必须先集成并重新验收。
4. 运行 pnpm release:stage /tmp/gamebus-frontend-release-…。脚本校验产物与当前工作树、main 的源码树，上传到私有的 GitHub draft release，并触发 deploy.yml，默认 notify=false。draft 仅保存部署产物，不发布 GitHub Release 公告。
5. CI 检查 manifest 的提交与工作流提交、源码树与 checkout、产物 SHA-256 及本地检查记录，才上传已验收的字节。CI 不补跑测试、不重建；manual dispatch 必须提供 release_tag。不再通过 push 自动发布。
6. 跟踪上传与 CDN 刷新，完成线上布局/交互核验后记录版本和证据。

本地回归清单是门禁唯一来源；新增共享布局检查加入该清单，不将浏览器或质量检查重新放回 CI。GameFinalResult 新标准场景也由此清单覆盖。需要安装依赖或 Chromium 时在本机准备。

lint、单元测试、构建、UI 静态基线与产物校验测试并行执行，各自写入独立日志；全部通过后才开始浏览器检查。开发态与生产态浏览器回归同时执行，每组默认使用可用 CPU 数的一半，最多 8 个 worker。使用独立页面与只读 transport 的布局矩阵显式允许用例并行；有共享引擎或状态的测试保留原执行顺序。可用 `GAME_RELEASE_BROWSER_WORKERS` / `GAME_RELEASE_PRODUCTION_WORKERS` 设置正整数，以适应不同机器的资源。检查失败仍停止本次子进程，源码身份、完整检查清单和构建摘要校验不变。

Gamebus 界面实现与发布仍按本轮授权执行；已经授权的发布无需重复征求许可。仅整理文档时不触发发布。

开发态的大量 Vite 模块和字体请求会与并行页面竞争资源，可用 `GAME_RELEASE_DEV_EXPECT_TIMEOUT=30000` 为开发态等待提供预算；默认仍为 15000，生产态固定为 15000。该选项不改变用例总时限、显式等待、规则和布局断言，不添加跳过或重试。长时间运行的本地预览需由任务独立进程管理，先预热游戏目录，再执行原始 `pnpm verify:release`。

War Chest 的原生 GTK WebKit 运行器在本机使用软件渲染；全量并行时，大屏 Canvas 与测试时钟推进可能超过默认 60 秒用例总时限。使用 `WARCHEST_NATIVE_WEBKIT_TEST_TIMEOUT_MS=180000` 可单独增加这套运行器的真实时间预算，默认仍沿用原时限。它不改变模拟动画时间、15 秒生产断言等待、布局差值、粒子或规则检查，也不增加跳过或重试。
