# Catan · 卡坦岛

Gamebus 的 3–4 人基础版，包含真人 / AI 席位、交易、强盗、五类发展卡、真实结算和公开回放。

`api / model / hooks` 适配平台房间与权威会话，`components` 提供棋盘、资源、交易与发展卡展示，`pages` 编排公共页面与双端对局。前端不执行决定游戏结果的规则。

移动公共页继承 GameAppShell / GamePublicMobile / GameRoomMobile；对局按可用空间组织棋盘与上下文面板，候选和确认触控区域至少 44px。主题与素材来自用户的 Catan v1.1 原型。

## 本地预览

```bash
pnpm dev
```

可通过 `/__dev/game?game=catan&scene=lobby` 查看真实路由的开发预览。对局场景包括 `opening`、`roll`、`play`、`discard`、`robber`、`development` 和 `result`。

若要驱动真实规则，在相邻后端运行只监听本机的内存服务：

```bash
cd ../game-platform
env -u GOROOT GOCACHE=/tmp/gamebus-catan-go-cache go run ./cmd/catan-preview
```

然后打开：

```text
/game/catan/match?__preview=1&game=catan&scene=play&controls=0&roomID=PREVIEW-CATAN&engine=ws%3A%2F%2F127.0.0.1%3A18192%2Fws
```

此服务每个连接创建独立测试牌局，适合前端联调，不提供数据库历史或跨连接恢复；生产使用房间运行时的恢复、持久化与多端接管。

## 验证

```bash
pnpm lint
pnpm test
pnpm build
pnpm test:e2e catan-responsive.spec.ts catan-live.spec.ts
```

浏览器真实引擎测试会在临时目录构建本地服务，并在测试结束后关闭。原型与 Acquire 的适配依据见 `docs/catan-ui-adaptation.md`，素材来源见 `assets/README.md`。
