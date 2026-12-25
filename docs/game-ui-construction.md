# Gamebus 公共 UI 建设记录

本记录保留第一阶段公共组件建设的范围与历史证据。第二阶段已收敛双端公共页、房间卡、准备房和通用动作，当前状态见 [game-ui-stage2.md](game-ui-stage2.md) 和 [组件契约](game-ui-components.md)。**“场景已接入”不等于整款游戏所有状态已完成 UI 治理。**

## 1. 已实现的公共能力

| 能力 | 实现 | 几何/行为 |
| --- | --- | --- |
| 身份与呈现配置 | `features/game-core/ui/{types,context,registry}` | 从 `gameCatalog` 派生全部 ID/名称；每游戏独立 mark、语义配色、Hero 文案/配图、局内布局类别与高度优先级 |
| 应用壳层 | `GameAppShell` | Mobile header 57px、四项底部导航；PC header 72px、76px 侧栏；公共正文内滚动；局内不叠加公共 header/nav |
| 双端 Hero | `GameLobbyHero` | PC 252px / 34px 标题；Mobile 220–235px / 26px 标题；固定创建/分享、44px 操作；共享短文案和安全文字区 |
| 房间号加入卡 | `GameJoinRoomCard` | 默认无冗余段落；空值/pending 禁止提交；键盘表单提交；真实错误和限制作为 detail/error 传入 |
| 局内顶栏 | `GameMatchTopbar` | PC 72px / Mobile 57px；返回、身份、只读计时、按能力 ID 排序的 44px 操作；没有能力不生成假按钮 |
| 对局视口 | `GameMatchViewport` | 顶栏与弹性 stage 分离；Mobile 100dvh，PC `min(100dvh,1000px)` / 最大宽 1700px；阻止 document/body 滚动 |
| 具名滚动模块 | `GameScrollRegion` | x/y/both 轴向；横向隐藏滚动条且可聚焦、键盘浏览；纵向只滚分配空间 |
| 加载与资源状态 | `GameLoadingState`、`GameResourceState` | 独立 `gameType` 或 context；loading 独立游戏标识、64px 圆形/12px 内侧 padding/32px icon；empty/error/disconnected 支持真实回调 |
| 两种弹窗 | `ResponsiveDialog` | `adaptive/bottom/center`；原生 modal、焦点进入/返回、Esc、不可取消任务；正文滚动，footer 不随正文滚动；关闭和行动 ≥44px |
| 头像 | `GameAvatar` | 等宽高、`aspect-ratio:1`、`flex:0 0 auto`；图片 cover；fallback 字号随头像尺寸受限 |

推荐统一入口为 `@/components/GameUI/GameUI`。现有组件路径仍可直接 import。`GameAppShell` 提供 `GameUIProvider`；独立 loading 和 dialog 可显式指定 `gameType`。

同一 Hero 不能再套一个拥有固定高度、padding 或旧配图位置的游戏 Hero 卡片。PC 的旧 Hero 外框已移除；原有 SVG still life 可作为 `media`，仍由共享卡片拥有外框几何。创建/分享回调与已有身份禁用条件保留。

## 2. 本轮接入范围

以当前目录的 21 款游戏为快照：Acquire、DaVinci、Splendor、YINSH、Othello、Hex、Quoridor、Hive、Onitama、Fugitive、War Chest、Love Letter、6 nimmt!、Can't Stop、For Sale、Azul、Catan、Carcassonne、7 Wonders Duel、Ticket to Ride、Yahtzee。

全部接入：身份配置、四项公共导航、PC Hero/加入卡、共享 Mobile Hero/加入卡、loading wrapper、局内视口及双端顶栏几何。

- Acquire / Yahtzee / Catan 使用 `GameMatchTopbar.actions` 的类型化能力配置。
- 其他游戏通过 `GameMobileTopbar → GameMatchTopbar` 适配器保留原有事件；该名称已不表示只在移动端渲染。
- Acquire 终局投票包含实时票数、投票与帮助，暂保留为业务控件 `legacyActions`，不把它简化为失去投票行为的通用按钮。
- Fugitive / War Chest 自定义应用壳和 modal 已改为公共实现的薄适配器。
- Carcassonne 操作台为 `carcassonne-actions` 内部滚动，确认操作留在操作台底部。
- War Chest 的 `warchest-factions`、`warchest-unit-info` 和 `warchest-commands` 为独立信息/指令模块，棋盘与指令区分配剩余高度；手机确认区保持在指令模块中可达。

游戏专属棋盘、卡牌、合法行动、权威状态、随机、计分、领域 parser 与会话 hooks 保留原有职责。开发 fixture 不参与正式规则。

## 3. 高度预算与边界

共享预算：Mobile stage = `窗口高度 − 57px 顶栏`；PC stage = `min(窗口高度,1000px) − 72px 顶栏`。额外 `status/actions` 固定槽位从 stage 中继续扣除。safe area、领域状态条、gap、模块最小尺寸需要在各游戏预算中继续计入。

| 游戏/布局 | 必须保护 | 短屏处理/滚动 | 本轮验证范围 |
| --- | --- | --- | --- |
| Acquire / 两侧信息 | 城市棋盘、当前阶段、必要现金、提交/终局投票 | 沿用 `useMobilePlayFit` 逐级隐藏棋盘标题、合并行情与阶段信息 | 初始真实视图；现有阶段/合并结算/终局行为单测 |
| Yahtzee / table | 骰盘、计分选择、确认 | 隐藏向导/说明，计分卡内部滚动；确认位于滚动区外 | 初始真实视图；掷骰/选择/0 分取消/结算预览 |
| Carcassonne / 地图和操作台 | 候选地块、旋转、随从、确认 | 地图占弹性行；具名操作台内滚动；Compact 隐藏 legend、缩小非操作地块插图 | 初始真实视图；选择候选/随从/轮末/终局预览 |
| Catan / 地图和行动 | 建设节点、必要资源、强制弃牌与确认 | 地图局部视口，操作明细和长弹窗内部浏览 | 初始真实视图；起始放置/弃牌/发展卡等预览 |
| War Chest / 棋盘和指令 | 棋盘目标、指令币、确认/取消 | 手机指令区 `clamp(214px,30dvh,260px)`，Compact 214px；隐藏 legend；信息/指令具名内部滚动 | 初始真实视图；领域指令/追加决策单测 |
| 其他游戏 | 领域棋盘、当前任务、主要行动 | 注册配置声明 essential/secondary/decorative；沿用既有领域布局 | 初始真实视图；既有领域单测。完整状态预算仍需逐款登记 |

`GameMatchViewport.variant` 当前声明布局类别，默认读取 context 配置；它没有自动重排游戏领域模块。完整受控 slots 和各状态 Tall/Regular/Compact 预算属于后续迁移，不能仅传入 variant 就报告“适配完成”。

## 4. 可重复运行的验收

```bash
pnpm lint
pnpm test
pnpm build
PLAYWRIGHT_PORT=4186 pnpm test:e2e e2e/game-ui-contract.spec.ts
PLAYWRIGHT_PORT=4186 pnpm test:e2e e2e/game-ui-primitives.spec.ts
```

完整几何矩阵按 `gameCatalog` 枚举：21 款 × 320×568 / 390×844 / 1440×900 / 2560×1440，外加 Acquire / Yahtzee / Catan 在 700 / 767 / 768px 的断点检查。验证真实 header/Hero/操作尺寸、四项导航、无 document/body 滚动、大屏边界、头像比例、旧顶栏不可见和主要行动可达性。

局内 fixture 来自后端全部插件的真实初始玩家视图，全部通过前端 parser 检查；`ui-play` 是只读布局场景，显式拒绝写命令。新游戏只需补目录/注册配置与 fixture，测试会随目录枚举；不能在模板测试维护过时的固定游戏名单。

生成器已保存在后端仓库 `cmd/game-ui-fixtures/main.go`。在 `game-platform` 目录执行：

```bash
env -u GOROOT go run ./cmd/game-ui-fixtures
```

它直接使用 `plugins.Registry()`，以 seed 42 创建本地房间、默认 AI 席位和初始玩家视图，写入相邻前端仓库的 `src/features/dev-preview/game-ui-fixtures.json`。可用 `-out` 指定校验输出；不依赖 RDS、密钥或远程服务。parser 检查要求 fixture 的游戏集合与前端目录完全一致，缺少 parser 也会失败。

专项浏览器检查覆盖全部游戏的 loading 文字对比度 ≥4.5:1、圆形安全区、窄 flex 行头像、横向键盘滚动，以及 320px / PC 的 center/bottom 长正文弹窗、焦点返回、Esc、不可取消任务和 footer 稳定性。

三款游戏既有短屏预览回归覆盖准备房、排行/玩法/我的、地块候选、弃牌/发展卡、掷骰/计分、0 分取消与结算。这些预览验证交互接线；不能替代真实引擎完整对局旅程。

生产构建检查共享 header/Topbar/Hero/viewport 的 CSS 仍为预期 px，开发 bootstrap 和布局 fixture 不进入生产 bundle。截图与测量保存在工作区 `.artifacts/game-ui/`；最终检查结果以本轮完成记录为准。

并行运行不同 Playwright 套件时指定独立 `--output`，避免报告和 trace 被另一套件清理。

## 5. 剩余迁移项

以下是第一阶段结束时的清单；公共页、准备房/房间卡及 typed actions 已在第二阶段实施，当前剩余边界以 [第二阶段记录](game-ui-stage2.md) 为准。

| 项目 | 当前边界 | 后续动作 |
| --- | --- | --- |
| 完整 PC 大厅/排行/玩法/我的 | 已统一壳层与 Hero/加入；facts、浏览、aside 仍由 feature 编排 | 建立双端完整页面模板和明确 slots |
| PC 准备房/房间卡 | Mobile 标准模板已有；PC 席位/摘要/房间卡仍分散 | 建立双端 `GameRoomPage` / `GameRoomCard` |
| 顶栏全部能力 | 几何已统一，18 款仍有兼容 actions | 逐款转为能力 ID，保留直接认输与实时投票语义 |
| 资源状态 | 公共 API 已实现 | 逐款迁移旧 Feedback / loading error，校对真实重试行为 |
| 领域圆片 | 头像与 loading 有执行性约束和浏览器检查 | 筹码/资源徽章逐项检查 safe padding、短数值与圈外复杂标签 |
| 完整局内状态 | 初始视图跨游戏检查已有，三款有短屏交互预览 | 补每款强制任务、终局、回放、长名字/房间号、文字放大和键盘状态 |
| 历史几何 CSS | 兼容选择器仍保留；未命中的旧 Hero/loading 规则有少量残留 | 在有完整页面回归后删除旧覆盖，避免误删领域样式 |

新增游戏必须复用本轮公共实现。尚缺少的完整场景模板应先补公共能力，不再复制另一款游戏的整个 JSX/CSS。

## 6. 本轮完成检查

- ESLint、147 个测试文件 / 590 项单元与领域测试通过。
- TypeScript + Vite/PWA 生产构建通过，共享几何保留预期 px，开发 fixture 不进入生产资源。
- 21 款跨游戏几何/断点回归 93 项通过。
- loading 主题对比度、圆形留白、头像、横向键盘滚动、两种弹窗的专项回归 3 项通过。
- Yahtzee / Catan / Carcassonne 短屏交互预览 10 项通过；Carcassonne 终局与对局视口分离后另重跑 2 项完整手机页面检查通过。
- 后端生成器直接生成 21 款真实玩家视图通过，游戏集合与前端 fixture 一致。

检查原始输出、结果 JSON、构建尺寸与截图位于工作区 `.artifacts/game-ui/`。以上是明确范围内的完成证据，未覆盖项目仍按第 5 节迁移。
