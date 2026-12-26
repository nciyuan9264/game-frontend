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

GitHub Actions 发布流水线执行 lint、单元测试、生产构建和 UI 基线静态检查。
UI 浏览器回归在本地执行，CI 不安装 Playwright 浏览器，也不运行 UI 回归。

```bash
pnpm test:e2e:ui-baseline
```

发布前完成与改动相关的本地浏览器检查，并保留验证日志。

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

所有门禁、生产构建和浏览器验收在本地通过 pnpm verify:release 执行；产物通过 pnpm release:stage 暂存并触发CI。CI只下载校验、上传OSS、保存回滚入口和刷新CDN，不再运行质量门禁或重新构建。完整步骤见 [前端发布](docs/frontend-release.md)。
