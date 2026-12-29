# 黄金矿工

入口 `/game/goldminer`。公共场景由 GameUI 模板拥有，`pages` 仅负责数据与场景编排；`components/Board.tsx` 拥有 Canvas 绘制与局部地图视口；`model/session.ts` 校验 typed 权威视图，`hooks/session.ts` 接入共享权威会话。

服务端独立插件位于 `game-platform/internal/plugins/goldminer`，生产启动入口为 `cmd/roomhost-goldminer`。固定 20ms 逻辑积分只在玩家意图与关键事件到来时执行，调度器预测下一个抓取/回收/AI/阶段事件；前端 RAF 渲染不上传碰撞或分数。

默认八回合、每回合 60 秒、商店 20 秒；回合参数与目标可通过 typed `game_configure` 在准备房配置。前端提供模式选择；精确参数可由调用方通过同一协议配置。合作各自持有现金，汇总剩余余额达标；购物扣款。对抗永久淘汰未达标玩家，仅剩一人时结束。两模式支持 AI；AI 使用相同地图、钩子与道具，隐藏神秘袋由服务端揭晓。

开发可运行 `GOROOT=/usr/local/go GOCACHE=/tmp/goldminer-go-cache go run ./cmd/goldminer-preview`（在 game-platform 中）。此 harness 只用于 localhost，真实测试使用独立端口和真实插件；生产认证、可靠命令、持久化由共享 RoomHost 承担。

UI 预算与验收见 `docs/goldminer-ui-adaptation.md`。素材来源见 assets/README.md。
