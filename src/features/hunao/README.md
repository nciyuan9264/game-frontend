# 胡闹运动会

Gamebus 多人竞速：3–6 人、36 名基础选手、每人四名队友、四场累计积分。支持蛇形招募/随机组队及温和/狂野交替或全程温和。规则由 `game-platform/internal/plugins/hunao` 权威执行，前端负责意图和展示。

## 路由与职责

- `/game/hunao`：大厅；`/game/hunao/rankings`、`/guide`、`/me`：排行、玩法、我的。
- `/game/hunao/match?roomID=…`：准备、招募、秘密选人、竞速、结算。
- `/game/hunao/replay/:gameId`：服务器公开事件回放。
- `model`：图鉴/协议校验；`hooks`：共享权威会话；`api`：共享房间 API 适配。
- `components`：身份/卡片/赛道；`pages`：公共模板与领域内容；`styles`：主题/领域几何。

## 本机体验

[真实引擎体验](http://127.0.0.1:4189/game/hunao/match?__preview=1&game=hunao&scene=ui-play&controls=0&roomID=PREVIEW-HUNAO&engine=ws%3A%2F%2F127.0.0.1%3A18196%2Fws)是一名真人加三名 AI，默认随机组队以直接试跑。每连接独立开局，刷新不保留本机赛事；生产使用共享 RoomHost 持久化及恢复。

[大厅预览](http://127.0.0.1:4189/__dev/game?game=hunao&scene=lobby&controls=0)和[准备房预览](http://127.0.0.1:4189/__dev/game?game=hunao&scene=room-ready&controls=0)使用统一开发场景。只读阶段用 `scene=ui-state&state=race-copy` 等参数；这些入口只存在于开发模式。

重启前端，在 `game-frontend` 运行：

```bash
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4189
```

重启引擎，在 `game-platform` 运行：

```bash
env -u GOROOT GOCACHE=/tmp/gamebus-hunao-go-cache go run ./cmd/hunao-preview
```

## 验证

后端在 `game-platform` 运行：

```bash
env -u GOROOT GOCACHE=/tmp/gamebus-hunao-go-cache go test ./internal/plugins/hunao ./internal/plugins ./internal/gateway ./internal/rpc ./cmd/hunao-preview ./cmd/roomhost-hunao
```

前端类型与构建用 `node node_modules/typescript/bin/tsc --noEmit`、`node node_modules/vite/bin/vite.js build`。浏览器专项为 `e2e/hunao-responsive.spec.ts`，共享契约用 `--grep 'hunao:'` 筛选；不同运行使用独立 `--output`，避免互删 trace。

双端预算和完成证据见[UI 验收](../../../docs/hunao-ui-preparation.md)，规则与架构见[后端记录](../../../../game-platform/docs/hunao-integration-plan.md)，素材见[assets/README.md](assets/README.md)。已正式上线：[胡闹运动会](https://board.gamebus.online/game/hunao)。前端版本 `77c906c`，后端 `hunao-v1`、回放 schema 1；线上验证见下方发布记录。

## 正式发布

前端源码 `77c906cc161f10725f578d3b1e6affeed9f8dd04` 已通过本地完整暂存区发布门禁，[OSS/CDN 工作流](https://github.com/nciyuan9264/game-frontend/actions/runs/52938036060) 成功。生产账号通过真实浏览器创建私密房间、配置随机组队、添加三名 AI，完成四场赛事（80 次操作）并进入标准结算；双端回放读到 RDS 最终快照，历史编号 `2270`。测试房间与临时会话已清理。

手机 390×844、PC 1440×900 公共页与真实 Acquire 的 Hero、header、圆角和字号一致；对局同页操作的棋盘及主要行动外框变化不超过 1px。320×568、其他断点、短屏、安全区和文字放大由发布门禁覆盖。
