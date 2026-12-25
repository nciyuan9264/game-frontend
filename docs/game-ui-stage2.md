# Gamebus 双端页面模板建设

第二阶段将公共页、房间列表卡、准备房和局内快捷动作收敛到共享实现。第一阶段底座与历史检查见 [game-ui-construction.md](game-ui-construction.md)；本文件记录本阶段实际接入和后续边界。

## 1. 当前必须复用的入口

| 场景 | 入口 | 游戏提供 |
| --- | --- | --- |
| 大厅 | `GamePublicPages/GameLobbyPage` | facts、领域 factsContent、房间数据与 renderRoom、筛选/搜索回调、创建/分享/加入回调、可选 desktopAside |
| 房间列表卡 | `GameRoomCard` | 房间号、房主身份、真实人数/上限/状态、有界进度、进入权限与回调 |
| 排行 | `GamePublicPages/GameRankingsPage` | 模式、榜单指标、头像、当前用户、状态/分页、可选 onEntrySelect 和领域详情弹窗 |
| 玩法 | `GamePublicPages/GameGuidePage` | 原创视觉、章节、规则正文、提示、主行动与可选次行动；共享上一页与章节选择同步 |
| 我的 | `GamePublicPages/GameProfilePage` | 身份、统计、历史链接或详情回调、加载/错误/重试、权限与退出回调 |
| 准备房 | `GameRoomPage/StandardGameRoomPage` | 服务端玩家/席位/状态、最少人数、游戏文案/facts/角色/媒体、准备/开局/席位管理回调 |
| 准备房弹窗 | `StandardGameRoomPageDialogs` | invite/settings/remove/start 的数据、领域设置字段与真实回调 |
| 局内顶栏 | `GameMatchTopbar` | typed actions、deadline、只读状态；有独立状态模型的业务控件通过 businessActions |

推荐从 `@/components/GameUI/GameUI` 统一导入；也可使用表中目录。公共数据类型提供 `GameRankingEntry`、`GameHistoryItem`、`GameProfileStat`、`GameRoomPlayer`、`GameRoomFact`、`GameRoomSummary` 等别名。

`GamePublicMobile` / `GameRoomMobile` 保留旧导入和移动样式兼容，不再拥有第二份场景 JSX。新游戏不能复制或重新实现一份 PC 页面。Acquire 的 `LobbyDesktop/RoomDesktop` 也已变为薄兼容入口。

## 2. 双端几何与滚动

- 大厅沿用共享 Hero；PC 浏览区和侧栏为受控两列，房间卡在可用宽度内 1/2/3 列重排；Mobile 回到单列、14px gap/gutter。
- 排行与我的使用有边界的内容区，PC 内容通常不超过 1100px；标题/列表为分区，不把超宽屏空间填满。正文为唯一滚动所有者，sticky 标题保留主题背景。
- 玩法 PC 为视觉/正文两列，阅读框高度上限 1000px；Mobile 沿用已治理的视觉/正文行预算。仅正文内部滚动，提示和行动位于滚动区外；上一页、下一页、章节选择共用同一状态。
- 准备房使用 72px / 57px 共享身份顶栏，内容区内部滚动，准备/开局行动在滚动区外。PC 席位/摘要为两列，Mobile 为纵向内容；外框 ≤1700px、需要高度上限的 PC 房间框 ≤1000px。
- 头像在房间卡中统一为 32px 且保持等宽高；席位头像/角色文字独立，复杂标签不放进圆形头像。
- 共享按钮、Tab 和顶栏按压保持几何稳定；继续使用背景、颜色和 ClickFeedback 表达按压。

`factsContent` 和规则视觉属于领域 slot。共享层不能通过宽泛 SVG 选择器改掉公司、阵营或资源的实际颜色。Acquire 七家公司颜色及股价速查入口已有独立浏览器回归。

## 3. 业务行为与状态

全部 21 款游戏接入四种公共页、共享房间卡、准备房框架和类型化局内动作。场景 JSX 和几何已共享；领域规则、模型、parser、会话和回调仍在 feature。

- 创建、分享、搜索、加入、邀请、席位 AI、准备、移除、设置和开局保留原有回调/协议。
- 准备房按真实 minPlayers 和准备/在线状态控制开局；缺少多位玩家时显示实际数量，不固定说“再来一位”。成员准备与房主开局保持不同动作。
- RoomCard 只显示有界进度。Acquire 保留服务器进度或真实空地数的有界兼容信息，删除无依据的“一半进度”；Fugitive 保留公开逃亡信息。
- 历史既可导航回放，也可打开领域详情。DaVinci 使用详情按钮，不能为了统一模板伪造回放路由。
- Fugitive 的排行说明、身份筛选和玩家战绩详情仍可访问。
- 我的页面保留已有 PC 退出入口和移动端权限策略；旧 `GameMobileProfile` 兼容入口仍遵循 admin-only 策略。历史错误提供重试并保留已加载记录，不展示原始传输错误。
- 所有局内通用按钮使用 `GameMatchAction`。Acquire 实时终局投票保留为 `businessActions`，继续拥有票数、投票与说明；没有把它改成只有图标的假按钮。

## 4. 验证与证据

```bash
pnpm lint
pnpm test
pnpm build
PLAYWRIGHT_PORT=4186 pnpm test:e2e e2e/game-public-pages.spec.ts --workers=2
PLAYWRIGHT_PORT=4186 pnpm test:e2e e2e/game-ui-contract.spec.ts
PLAYWRIGHT_PORT=4186 pnpm test:e2e e2e/game-ui-primitives.spec.ts
```

公共场景从 `gameCatalog` 枚举全部游戏：每款在 320×568 / 1440×900 检查大厅、排行、玩法、我的、准备房就绪和空席位；Acquire / Yahtzee / War Chest 另覆盖 768×844 / 2560×1440。检查真实尺寸、document 边界、邀请/创建弹窗、固定准备行动、玩法正文滚动、身份编辑入口以及历史的真实可访问入口。

另检查 Fugitive 双端排行说明/玩家详情、Acquire 公司颜色/股价查询。对局基础矩阵继续覆盖全部 21 款的初始真实引擎视图、四种窗口尺寸与关键断点。核心规则和命令仍通过既有领域测试验证。

截图和检查输出保存在工作区 `.artifacts/game-ui-stage2/`。本阶段没有运行生产环境业务旅程。

完成结果：ESLint、149 个测试文件 / 593 项单元与领域测试、TypeScript + Vite/PWA 构建和 diff 格式检查通过。公共模板完整矩阵 50 项通过，Acquire 公司颜色/股价入口另 1 项通过；阅读框上限在三款大屏场景重跑通过。loading、圆形留白、头像、横向滚动和弹窗专项 3 项通过。

93 项对局基础几何已复核：主矩阵 92 项通过，编辑时语法 overlay 影响的首项在修正后独立重跑通过。原始日志保留在验收目录，不能将初始视图检查描述成全状态对局验证。

## 5. 后续治理边界

这是第二阶段结束时的记录。第三阶段已实施布局区域、真实阶段/回放验证、键盘/文字放大、静态文案与清理；同时按用户要求恢复原主题和 Acquire 房间卡/环形座位。当前状态见 [完成记录](game-ui-complete.md)，不再将以下历史清单作为未执行任务。

本阶段完成双端场景框架与动作配置。下列工作仍需独立证据：

1. `GameMatchViewport` 的领域模块 slots、受控移动顺序与逐游戏全状态高度预算；variant 当前仍是布局类别声明。
2. 每款游戏全部强制任务、长名字/房间号、200% 文字放大、软件键盘、终局和回放控制。
3. 领域筹码/资源圆片的 safe padding、复杂标签位置和最小操作尺度。
4. 完整玩法/统计/准备房静态文案进一步注册化，以及旧几何 CSS 和未使用 PC 专属组件的删除。
5. 排行等已有 ReactNode 状态适配继续迁移为显式资源状态；保持真实分页、错误和重试行为。

旧组件存在不代表推荐使用。新增游戏须使用本文件入口，缺少共享能力时补共享实现，不再复制既有游戏的整页 JSX/CSS。
