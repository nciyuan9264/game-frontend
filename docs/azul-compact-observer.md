# Azul 紧凑对局与可选观察

本次按用户四项反馈调整对局：自动观察默认关闭且记住选择；弹窗与右上角设置共享同一开关；玩家条始终单行，横向浏览并在轮次切换时跟随当前玩家；来源、落位影响与本轮预计得分合并为一张紧凑卡；作品弹窗使用相等的内容 padding 与区块 gap。

## 组件与边界

- 横向玩家浏览从现有 Yahtzee 提取为 `GameHorizontalRail`，保留其卡片、主题和几何。Azul 提供自己的玩家卡，复用滚动、拖拽、键盘及当前玩家定位。
- `ResponsiveDialog` 增加显式的 `stack` 内容布局，统一拥有正文 padding/gap；只给本次 Azul 对局作品与设置弹窗启用。默认弹窗保留原有布局。
- 继续复用现有 MatchViewport/Topbar/Layout、GameScrollRegion、PlayerBoard、MotionNumber 和权威会话；不改变后端、计分、提交和已发布动效。

## 高度预算

- 顶栏 57px；固定主行动为 44px 按钮加共享 control gap、安全区；玩家条单行约 52px（Compact 44px），不随选砖/选行/当前玩家改变行数或高度。
- 选行摘要目标不超过 120px，取代原先来源/本轮得分两张大卡。重要字段为来源、颜色/数量、本轮预计或实际得分，以及本次上墙/地板影响；完整计分仍在轮末复盘。
- Mobile 棋盘可用高度 = 可见高度 − 顶栏 − 主行动 − 玩家条 − 区块 gap − safe area。320×568 用具名 `azul-placement-board` 浏览花纹行/地板，主行动留在外部。
- Tall 保留作品头与列说明；Regular 保留核心摘要和棋盘；Compact 隐藏既有作品装饰，保留 12px 以上必要状态、44px 行动与可浏览玩家卡。
- 弹窗唯一纵向 owner 是共享 dialog body；固定 footer 放观察开关，触摸、键盘、遮罩和关闭按钮由共享组件处理。正文 padding 与区块 gap 同用 match section gap（手机默认 14px，PC 20px，短屏按公共 token）。
- PC 延续 1700px 内容边界、1000px 舞台上限和现有棋盘/侧栏边界。document 不滚动，不整体缩放。

## 验证要求

使用既有实际 Azul/Yahtzee 插件快照验证：默认关闭、两个入口同步/持久化、手动查看、开启后当前/后续玩家观察、关闭后同步不重开、单行/横向跟随、同页棋盘与行动稳定、摘要高度、弹窗 padding/gap，以及原取砖/上墙动效。共享改动同时验证 Acquire 与 Yahtzee 的原有场景。
