# Carcassonne · 卡卡颂

Gamebus 经典基础版，含农夫、2–5 人、AI 与权威服务端对局。

公共入口 `/game/carcassonne`，准备/对局 `/game/carcassonne/match?roomID=...`，回放 `/game/carcassonne/replay/:gameId`。开发布局预览 `/__dev/game?game=carcassonne&scene=play&controls=0`；公共页 scene 为 lobby/rankings/guide/profile，房间 room-empty/room-ready/room-ai，局内 play/meeple/round/result。

API、身份、房间、公共页、会话、最终结果和分享复用 game-core / GameUI。model 中仅定义展示适配、协议解析和临时选择；最终落点、牌堆、随从和分数由服务端裁决。catalog.json 由真实引擎 catalog 导出，不直接使用原型循环牌堆。

运行 `game-platform/cmd/carcassonne-preview` 后，可用 `engine=ws://127.0.0.1:18193/ws` 接入开发页面。此入口仅用于本机联调。正式 RoomHost 位于 `cmd/roomhost-carcassonne`。

双端适配说明见 `docs/carcassonne-ui-adaptation.md`，后端方案见相邻 `game-platform/docs/carcassonne-integration.md`。
