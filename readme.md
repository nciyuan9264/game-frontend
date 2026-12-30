# Game Frontend

游戏 UI 开发先阅读 [AGENTS.md](AGENTS.md) 和 [规范入口](docs/README.md)。
页面结构、组件复用、PC/Mobile 几何、短屏信息优先级及验收要求统一由这些文档定义。

基于 React、TypeScript 和 Vite 的桌游前端，当前包含：

- Acquire（并购）
- DaVinci Code（达芬奇密码）
- Splendor（璀璨宝石）
- YINSH（圈套棋）
- Othello（黑白棋）
- Azul（花砖物语）：经典彩色墙面，2–4 人、AI、历史、排行和回放。

## 开发

```bash
pnpm install --frozen-lockfile
pnpm dev
```

质量门禁：

```bash
pnpm lint
pnpm test
pnpm build
```

## 发布验证

提交前先暂存本次改动，再运行按范围选择的自动化检查。安装依赖时自动安装 Git pre-commit hook；检查失败会阻止提交。

```bash
pnpm hooks:install
git add <本次改动文件>
pnpm release:plan
pnpm verify:changes
git commit -m "..."
git push origin HEAD:main
```

`main` 收到推送后，Actions 自动安装锁定依赖、构建源码、保存回滚入口、上传 OSS 并刷新 CDN。浏览器回归在提交前按范围执行，CI 不安装 Playwright。

真实浏览器回归：

```bash
pnpm exec playwright install chromium
pnpm test:e2e

REGRESSION_ACCESS_TOKEN=... \
REGRESSION_FRONTEND_URL=https://board.gamebus.online \
REGRESSION_HTTP_BASE=https://api.gamebus.online/pam-api \
pnpm test:e2e:production
```

浏览器测试固定单 worker，private room 通过 API 创建和关闭，token 只从环境注入
HttpOnly Cookie 和 Authorization header。生产模式不重试有业务副作用的测试。

## API 客户端

`src/api/generated` 由固定版本的 PAM IDL 生成并提交到仓库。生成代码由部署直接使用，不在生产构建阶段临时拉取或重新生成。

需要刷新客户端时，先准备相邻的 `pam-generate`，再运行：

```bash
pnpm generate:api
pnpm check:generated
```

不要手工修改生成目录。

## 当前前端发布方式

提交前验证暂存区源码，推送 main 后自动构建部署。无需上传本地构建包或手动触发工作流。完整范围规则与故障处理见 [前端发布](docs/frontend-release.md)。
