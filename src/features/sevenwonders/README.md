# 7 Wonders Duel · 七大奇迹：对决

Gamebus 经典基础版：2 人、73 张建筑 / 行会、12 座奇迹、10 枚进步标记、两组奇迹选秀和三种胜利。主题与四组原创插图来自用户提供的 v1.2 暮色地中海原型。

公共入口 `/game/sevenwonders`，准备 / 对局 `/game/sevenwonders/match?roomID=...`，回放 `/game/sevenwonders/replay/:gameId`。大厅、排行、指南、个人页、准备房、结算、分享及实时连接复用 `GameUI` / `game-core`。

前端只管理临时选牌、用途、奇迹目标和查看状态；后端产生合法操作、最优银行报价、随机牌阵、科技配对、特殊奇迹与终局计分。`model/catalog.json` 从真实引擎导出，避免前端和后端各自维护牌库。`components/Board` 使用服务端遮盖关系；未翻面的牌没有 ID / 名称。小屏牌阵另有 44px 可取牌按钮，点牌打开共享确认面板。

开发预览 `/__dev/game?game=sevenwonders&scene=lobby&controls=0`。公共 scene 为 lobby / rankings / guide / profile，准备 room-empty / room-ready / room-ai，对局 draft / opening / play / progress / starter / result。fixture 仅用于开发，由真实引擎生成，不进入正式 bundle。

`game-platform/cmd/sevenwonders-preview` 是 localhost-only 真实引擎联调入口；正式服务为 `cmd/roomhost-sevenwonders`。联调页面 `engine=ws://127.0.0.1:<port>/ws` 只在开发预览里生效，不属于生产连接协议。

双端规则见 `docs/sevenwonders-ui-adaptation.md`，后端方案见相邻仓库 `game-platform/docs/sevenwonders-integration.md`。
