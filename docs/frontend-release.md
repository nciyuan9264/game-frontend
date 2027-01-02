# Gamebus 前端发布

正常流程：暂存本次改动 → 按范围验证 → 提交 → 推送 main → Actions 构建、上传 OSS、保存回滚入口、刷新 CDN。

## 提交前验证

首次安装依赖运行 `pnpm install --frozen-lockfile`，prepare 会安装 `.githooks/pre-commit`。已有依赖可运行 `pnpm hooks:install`；已有自定义 hooksPath 时安装器保留它并提示整合，不能覆盖已有钩子。CI 和无 Git 元数据的源码快照不安装 hook。

```bash
git add <本次改动文件>
pnpm release:plan
pnpm verify:changes
git commit -m "..."
git push origin HEAD:main
```

`release:plan` 展示本次范围、单元测试和浏览器文件清单。`verify:changes` 与 `verify:release` 使用同一套提交前检查；`--full` 可主动扩大到完整基线。只验证已经暂存的内容，未暂存的个人改动不会混入测试。脚本把暂存区导出到独立快照，执行所选用例，记录源码树和日志；检查过程中暂存区或 HEAD 变化时失败。新一轮改动必须重新验收。手动验证通过后 15 分钟内提交相同源码树，hook 复用验证记录，避免重复跑同一组检查。

| 改动范围 | 提交前自动化检查 |
| --- | --- |
| 文档 | 显示改动范围，不启动游戏回归 |
| 发布脚本、工作流、Git hook，仅验证命令的 package scripts | 发布选择器和 hook 集成测试、脚本语法及 shell 语法检查 |
| 仅单元测试文件 | 改动单元测试、TypeScript 和对应 ESLint；删除用例扩大到完整基线 |
| 管理后台 / 获客问卷 | 对应单元测试与后台 / 公共页浏览器回归 |
| 单个游戏 | TypeScript、改动 TS/TSX 的 ESLint、该游戏单元测试、UI 静态基线、该游戏前缀的浏览器用例及生产清单中的该游戏用例 |
| 已配置的局部场景 | scripts/release-checks.json 的 focusedScopes 将明确的文件路径绑定到对应场景的单元及开发/生产回归；同一提交包含其他场景时取并集 |
| 分享组件 | TypeScript、相关单元测试、分享视觉回归、UI 静态基线与生产构建 |
| 共享 GameUI / game-core | 共享单元测试、公共页面/对局/会话终止契约、生产基线 |
| 首页 | 首页回归、相关单元测试、TypeScript 与 UI 静态基线 |
| 独立 e2e 用例 | 该用例；生产清单中的用例同时在本地生产预览执行 |
| 全局样式、协议、注册表、依赖、构建配置、e2e helper 或未知路径 | 全量 lint、单元测试、生产构建、UI 基线及 scripts/release-checks.json 中的开发/生产浏览器基线 |

游戏从 gameCatalog 注册表枚举，新增游戏的同名前缀用例自动纳入选择。没有专属浏览器用例时补公共对局契约。多个范围取并集，旧路径删除或重命名仍参与选择。没有适用单元测试的范围不伪造测试通过；计划显示实际选中文件。生产浏览器检查指向本地 build 的 preview，不操作线上房间。需要真实引擎的用例使用相邻 game-platform 仓库，或 GAMEBUS_BACKEND_DIR；需要账号的用例仍需相应测试环境，不能跳过失败后提交。

音频播放器的 `game-audio` 范围保留共享 GameUI / game-core 单元检查与公共页、对局和会话终止契约，并在本地生产构建验证 Acquire、Yahtzee 和 Can’t Stop。`cantstop-play` 将局内代码、动效和专属音效资源绑定到玩家条、音效、棋盘、材质及真实引擎旅程；准备房和其他共享组件继续使用原有范围，未登记的资源仍进入完整基线。

验证日志和计划保存在 `/tmp/gamebus-precommit-*`，成功记录在当前 Git 工作树的 `gamebus-precommit-report.json`。失败保留日志并阻止提交，不生成可复用的成功记录。本地需准备 Chromium；按实际用例准备其他浏览器。

## 自动部署

`.github/workflows/deploy.yml` 在 main push 时启动，也保留 workflow_dispatch 供明确的重部署操作。正常发布不依赖 GitHub draft release、本地 tar 包或 release_tag。

Actions checkout 本次提交，使用 Node 22、pnpm 9 和冻结锁文件安装依赖，执行 `pnpm build`。构建失败不会上传 OSS。构建成功后备份旧 index.html、Service Worker 等入口到 `_releases/<提交 SHA>/previous/`，同步新文件并保留旧不可变资产，最后刷新 CDN。部署使用串行队列，不取消进行中的上传。默认不发送通知。

提交前的 Git hook 是本地门禁，需要每个开发者安装；不能替代服务器端分支保护，也无法防止刻意使用 --no-verify。工作区约定要求检查通过后才能提交。CI 负责构建所推送的源码，不重复运行本地 Playwright。发布后核对工作流成功及线上入口/CSS，记录版本和证据。

## 失败与回滚

提交前失败：查看该范围日志，修复后重新暂存并验证。main 构建或上传失败：修复后推送新提交，或明确手动重跑同一版本。线上回滚可恢复该 SHA 保存的旧入口；不要清理仍被旧入口引用的不可变资源。
