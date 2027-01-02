# 组件复用与游戏配置契约

本文件回答“哪些必须复用、谁拥有布局、21 款游戏如何配置”。规则来自[UI 主规范](game-ui-contract.md)，完成证据见[验收清单](game-ui-checklist.md)。

**状态说明**：“已接入”仅表示指定场景已使用公共实现，不表示整款游戏所有页面完成治理。第一阶段完成基础组件；第二阶段已接入双端公共页、房间卡、准备房和 typed actions。领域模块排列与全状态验证仍有迁移项。详见[第一阶段记录](game-ui-construction.md)和[第二阶段记录](game-ui-stage2.md)。

当前第三阶段已完成上述范围内的布局区域、真实阶段/回放、键盘、文字放大和清理。最终入口与用户补充约束以 [完成记录](game-ui-complete.md) 为准。**原主题不重绘；房间卡以原 Acquire 为标准；Acquire 环形座位保留为领域 stage。**

## 1. 公共组件登记表

| 场景/能力 | 公共实现及位置 | 当前接入 | 后续迁移 |
| --- | --- | --- | --- |
| 身份/主题/配图/高度优先级 | `features/game-core/ui/{types,context,registry}` | 从首页目录派生 21 款配置；壳层提供 context，loading 支持独立指定 ID | 完整玩法/准备房/统计配置仍在 feature |
| 壳层、品牌栏、四项导航 | `components/GameUI/GameAppShell` | 21 款共享默认几何；Fugitive / War Chest 自定义壳已改为适配器 | 部分 feature 仍保留历史 classes；公共页面内部间距继续收敛 |
| 大厅创建/分享 Hero | `GameLobbyHero` | 21 款 PC Hero 和共享 Mobile Hero 已接入 | 游戏图案/插画保留，禁止调用方覆盖结构尺寸 |
| 房间号加入卡 | `GameJoinRoomCard` | 21 款 PC 卡片和共享 Mobile 卡片已接入；无默认冗余段落 | 业务错误映射仍由 feature 负责 |
| 大厅完整框架 | `GamePublicPages/GameLobbyPage`、`useGameLobbyPage` | 21 款双端已接入，统一 facts/浏览/侧栏/加入/滚动 | desktopAside 与领域 factsContent 保留内容和真实回调 |
| 房间卡 | `GameRoomCard`、`game-core/model/room` | 21 款双端已接入，身份/状态/容量/进度/行动共享 | 新游戏不重写 PC 卡片；进度必须有实际有界依据 |
| 排行/玩法/我的 | `GamePublicPages/GameRankingsPage/GameGuidePage/GameProfilePage` | 21 款双端已接入，滚动与公共行动共享 | 领域章节/详情继续通过数据、内容和回调提供 |
| 准备房 | `GameRoomPage/StandardGameRoomPage/Dialogs`、`useGameRoomPage` | 21 款双端已接入，单身份顶栏、席位、中部滚动与固定准备行动 | 各游戏保留 minPlayers/角色/规则和设置字段 |
| 局内顶部栏 | `GameMatchTopbar`；`GameMobileTopbar` 兼容适配器 | 21 款共用双端几何和 typed actions | Acquire 终局投票使用命名 businessActions 保留实时模型；legacyActions 仅兼容 |
| 对局视口与滚动模块 | `GameMatchViewport`、`GameScrollRegion` | 21 款局内根接入；顶栏与舞台分离；大屏/窗口边界统一 | variant 目前标记布局类别，不重新排列领域模块；完整 slots、各状态短屏预算仍需继续治理 |
| 游戏 loading | `GameLoadingState` | 21 款 loading wrapper 接入，支持独立主题/标识与骨架 | 可删除 wrapper 的历史无用 loading 样式 |
| empty/error/disconnected | `GameResourceState` | 公共 API 已实现，支持真实重试回调 | 历史加载/错误/重试已在共享 Profile 接入；其余 opaque 状态继续迁移 |
| 底部/中部弹窗 | `ResponsiveDialog` | placement、原生 modal、焦点返回、44px 关闭操作已实现；Fugitive / War Chest 自绘 modal 已适配 | 其余调用方采用默认 adaptive；明确中心/底部的使用场景继续逐项登记 |
| 最终结算 | `GameFinalResult/Actions` | 已有共享底座 | 旧 margin/fixed Dock/主题尺寸覆盖需逐项治理 |
| 回放 | `GameMobileReplayHeading`、`useProgressiveReplay` | 已有共享标题/领域 hook | PC 回放控制与只读框架尚未全量收敛 |
| 头像/按钮/Tab/音效 | `GameAvatar`、`ActionButton`、`GameTabs`、`GameAudio`、`ClickFeedback` | 直接复用；头像宽高比与 flex 固定，图片 cover | 游戏专属币/徽章仍需检查圆形安全区；不复制公共头像 |
| 战绩分享 | `game-core/result-share`、`GameShareContent` | 已有导出/缓存/二维码底座 | 只新增主题与合法结果模型 |

## 2. 几何所有权

| 所有者 | 负责 | 游戏不得覆盖 |
| --- | --- | --- |
| 壳层 | 可见视口、header/nav、内容 max-width、gutter、safe area | height、position、外框宽度、补偿 padding |
| 页面模板 | 分区顺序、surface padding/radius、空错态、滚动归属 | Hero 尺寸、同级 gap、列表 frame、重复 header/footer |
| 顶栏/行动区域 | 返回、身份、状态、能力顺序、点击区域、pending | 自绘按钮坐标、随机 min-height、额外菜单框架 |
| 弹窗 | placement、焦点、遮罩、正文滚动与底部行动 | fixed/absolute 定位修补、独立 backdrop、重复 focus trap |
| 游戏领域组件 | 棋盘、骰子、卡牌、资源及域内排版 | 不得推动整页滚动或改变外层模板 |
| 主题配置 | 颜色、材质、字体家族、品牌、配图 | 不得改变公共几何和主要动作位置 |

相同结构换图标、文案、背景图或颜色时必须走配置。允许的 slots 是明确的游戏专属模块，不能通过 `children` 塞入另一套壳层、Hero 或底部操作框架。

## 3. 大厅 Hero 与加入卡

### GameLobbyHero（已实现）

组件拥有标题、描述、图片、遮罩、按钮、caption 的排列与响应式几何。

可配置：最多两行的标题、简短描述、游戏图片、图片裁切/安全文字区、主题色、可选装饰文案。

固定：`创建房间`、`分享游戏` 两个动作及其顺序、点击区域与位置；Hero 默认 PC 252px、Mobile 高度 token；标题 PC 34px/Mobile 26px。

不允许自由 HTML 标题、任意 ReactNode 重写 Hero、第三个主要动作或每游戏一个固定高度。文案超出容量时缩短文案或按统一短屏规则隐藏装饰。

### GameJoinRoomCard（已实现）

固定结构：图标/标题 → 房间号输入及提交。默认不渲染描述。

`输入完整房间号，找到朋友的桌` 不提供额外信息，不能作为默认文案。只在确有私密限制、输入验证或失败原因时显示补充内容。

组件统一输入/按钮高度、placeholder、键盘提交、空值禁用和 pending。错误和限制由调用方作为真实 error/detail 传入。游戏仅提供主题、数据与 `onLookup`；不能重复实现表单行为。

## 4. 双端局内顶栏（已实现，兼容迁移中）

`GameMatchTopbar` 的默认几何：Mobile 内容基线 57px，PC 72px；safe area、文字放大和特殊高度由共享组件统一处理。

固定结构：左侧返回 → 可伸缩的房间/阶段身份 → 可选倒计时 → 按固定顺序显示的能力动作。房间号可省略，但完整内容必须能查看/复制；不能挤压行动区域。

倒计时是只读状态，不等于一个按钮。仅在存在有效 deadline 时显示；结束/未启用时不产生 `--` 或“已结束”占位。

当前能力 ID：`rules`、`activity`、`history`、`hint`、`settings`、`invite`、`result`、`end-vote`、`resign`。各游戏声明支持哪些能力，并传入对应数据与回调。规则和对局记录等按钮的图标、尺寸、顺序由共享层负责。

游戏不能把“历史/规则/返回”做成另一套任意 JSX action 栏。配置支持的动作必须真实可用；没有能力时不渲染，当前阶段不可用时才 disabled 并解释原因。

顶栏保持紧凑且位置稳定。常用快捷动作一般不超过三个，倒计时是独立状态槽；认输等已有关键直接动作不能为腾空间被折叠。非关键设置可进入统一规则/资料面板，主要游戏行动属于行动区域。能力超过容量时明确映射和优先级，不缩小点击区域或挤出房间身份。

共享顶栏的动作 cell 为 44px，图标为 22px，只读计时 chip 为 24px 高。旧 `GameMobileTopbar` 现在是双端兼容适配器，不能再用于实现独立移动几何。`legacyActions` 仅为兼容 API；当前 21 款通用动作均已 typed 化，Acquire 的实时投票使用显式 `businessActions`。新游戏不使用 legacyActions。

## 5. 对局视口与滚动模块（基础边界已实现）

`GameMatchViewport` 必须接收已经明确的布局变体、核心模块和高度优先级；不接受游戏设置根页面的任意 fixed 坐标。

建议只保留少量变体：

- `board-with-sidebar`：棋盘与一个操作/状态侧栏。
- `board-with-two-rails`：棋盘与两侧域内模块，适用于 Acquire 等信息较多的游戏。
- `table`：卡牌/骰子与行动/计分模块。

变体共用同一顶栏、必要状态和主要行动框架。Mobile 顺序由共享变体确定，游戏负责提供领域内容和可折叠模块。

`GameScrollRegion` 声明 `axis`、模块名称、可访问标题和浏览方式。横向 owner 隐藏滚动条；纵向 owner 只在分配的空间内滚动。不要全局隐藏 scrollbar 或创建多层 scroll chain。

`GameHorizontalRail` 根据 `activeID` 显示当前项；可选 `followKey` 表示一次新活动，在同一玩家连续行动或用户已手动浏览到其他位置时重新定位。牛头王传入当前入列动画的key，准备布局帧后再测量收牌终点。未传入该字段的既有调用保持原有跟随时机。

`GameHorizontalRail` 复用具名横向 owner，提供触摸/鼠标拖拽、滚轮、左右键和当前玩家定位；接收 activeID、itemIDs、卡片定位属性与游戏专属卡片。Azul 与 Yahtzee 共用浏览模板，各自保留卡片内容和主题尺寸。

`ResponsiveDialog.contentLayout="stack"` 用于堆叠作品/摘要类内容：正文 padding 与区块 gap 使用同一 section-gap token，标题与 footer 的水平 inset 同步对齐。默认内容布局保持兼容，不允许游戏另外覆盖 dialog body 的结构尺寸。

`GameRoomPage / StandardGameRoomPage.mediaPlacement` 控制准备房已有媒体 slot：默认 `backdrop` 保留座位背后的淡色装饰，`lead` 将媒体放在座位上方的正常流中。共享层负责媒体位置和 Mobile 14px / PC 18px 的座位前间距；游戏提供插图、语义背景和插图内部构图。不能由游戏覆盖共享媒体外框的 position/inset 来模拟这一布局。

每个游戏提供：最小可辨识棋盘/目标尺寸、可用宽高约束、Tall/Regular/Compact 模块优先级、主要行动及可用性。核心模块不可被装饰、secondary 模块或全局 nav 挤出视口。

### 稳定棋盘与操作区：GameBoardActionLayout / GameActionPanel

`GameBoardActionLayout` 接收 board、actions 和静态 `actionBudget`（normal / compact）。在同一视口中，移动端按这份游戏预算给操作区分配固定空间，棋盘使用剩余空间；正文长短、候选数量和当前玩家不改变两块区域的尺寸。极短窗口按容器比例限制操作预算，仍保留局部模块浏览和主要行动。

`GameActionPanel` 将具名滚动正文与固定 primary 分开。当前步骤替换正文与按钮状态，不能改变主要行动区外框。两个组件从 `GameUI` 导出，游戏只提供自己的内容、主题、实际回调和覆盖各阶段的预算。

新建或改造具有“棋盘 + 下方操作”结构的游戏时复用这套组件；其他布局也必须按主规范保证场景内几何稳定。旧游戏是否完成逐阶段迁移需要真实测量后登记，不能因为组件新增就标记所有游戏已经稳定。

## 6. 统一游戏 UI 配置（身份与基础呈现已实现）

`features/home/model/gameCatalog.ts` 是唯一游戏身份目录。`features/game-core/ui/registry.tsx` 通过它派生全部游戏配置，使用 `Record<GameUIID, ...>` 校验标识和文案，避免遗漏新游戏。

当前实际类型（`features/game-core/ui/types.ts`）包括游戏 ID、名称/品牌、`Mark`、语义主题、Hero 配置、局内布局类别、能力声明和高度优先级。准备房、玩法、统计、棋盘最小尺寸尚未纳入该类型，不能把它描述成完整页面配置。

推荐 import：

```tsx
import {
  GameLobbyHero, GameJoinRoomCard, GameMatchTopbar,
  GameMatchViewport, GameScrollRegion, GameLoadingState,
} from '@/components/GameUI/GameUI';

<GameLobbyHero onCreate={createRoom} onShare={shareGame} />
<GameJoinRoomCard code={code} onCodeChange={setCode}
  onLookup={lookupRoom} pending={lookupPending} />
<GameMatchViewport variant="table" topbar={
  <GameMatchTopbar onBack={leaveGame} backLabel="离开牌桌"
    title={roomID} deadline={turnDeadline}
    actions={[{ id: 'rules', label: '玩法', onAction: openRules }]} />
}>
  <GameBoard />
  <GameScrollRegion name="scorecard" aria-label="计分卡">
    <Scorecard />
  </GameScrollRegion>
</GameMatchViewport>
```

`GameAppShell` 按 `basePath` 提供主题 context；壳层之外的 loading / 弹窗使用显式 `gameType`。独立组件展示可用 `GameUIProvider`。

`GameMatchViewport` 已支持 `topbar/status/actions` 固定槽位与弹性 stage。`variant` 用于声明类别；现有领域布局仍由 feature 编排，不能误认为传入类别即可自动完成短屏适配。阶段二将收敛领域模块 slots 与移动顺序。

`--game-match-stage-bottom-gap` 可单独配置正文底部空白，默认沿用section-gap；由共享视口处理安全区，不改变横向gutter、顶部间距或模块padding。牛头王短屏使用4px，将这段空白留给出牌归属信息。

静态配置负责主题、资源、文案和能力声明。运行时 props 负责玩家、房间、比分、deadline、连接状态、合法行动、数据加载和回调。不能把随机骰子、示例分数、固定“当前玩家”或后端状态写进静态配置。

静态人数/能力限制必须与已确认规则及领域契约一致；实际席位数、准备状态和进度使用服务端数据。UI 配置不能覆盖后端规则。

壳层从身份配置派生品牌/导航，Hero 从配置派生短文案；双端标准页面已经接入，领域静态章节/统计/准备房配置继续扩展。测试从同一注册表枚举所有游戏；新增游戏不应再修改十余份手写游戏名单。特定棋盘仍在各自 feature 中实现。

## 7. 业务和表现复用

- 大厅：`useGameLobbyPage`、`useLobbyRooms`、`game-core/api/room`。
- 准备房：`useGameRoomPage`、`orderGameRoomSeats`、共享 dialogs。
- 会话：`useAuthoritativeSession`、`useGameConnection`，游戏适配 parser/commands。
- 下一局/退出：`useStartNextMatch`、`useGameLeave`。
- 排行/统计/历史：`useGameLeaderboard`、`useGameStats`、`useGameHistory`。
- 玩法：`useGuideSteps`。
- 回放：`useProgressiveReplay`。
- 资源：`useAsyncResource`，统一映射为主题 loading/error/empty。
- 分享：`game-core/result-share` 和 `GameShareContent`。

这些 hooks 不是页面模板。不能把复用 hook 当成已经复用了页面结构，也不能把领域规则塞进共享 UI hook。

## 8. 迁移规则

新增游戏及被修改的共享场景按新规范实施。现有游戏通过兼容 adapter 逐步迁移；任务范围外的游戏在迁移表登记。

窄范围 bug fix 治理所触及的场景并登记其他欠账，不自动扩大为 21 款游戏或整款游戏重构。新增游戏、新增页面或重写公共场景必须使用目标公共模板；缺失的共享能力在该任务范围内先补齐。

第一阶段已补齐：双端 Hero/加入卡、品牌 header 和导航、局内 topbar、主题 loading、placement 弹窗、对局视口基础边界及身份注册层。第二阶段已收敛双端完整公共页、准备房、房间卡和 typed actions；下一阶段是领域模块 slots 与全状态高度预算。

每次抽取先验证 Acquire，再验证至少两款不同主题/布局游戏。不能为了减少重复代码抹掉游戏专属的棋盘、规则、计分语义和必要操作。

没有完成源码接入、浏览器几何和状态验证的游戏，不能在清单中标为“已迁移”。

## 最新生产控件的复用

`GameSelect` 是游戏筛选和表单选择的统一控件；使用真实 value、options 与 onChange，不恢复原生 select。支持键盘选择、菜单定位和弹窗内 Escape，菜单关闭后不能同时关闭父弹窗。

`GameLobbyControls` 提供公共搜索清空、状态 Tab、无匹配结果重置以及可编辑、可重试、可取消的 `GameRoomLookupDialog`。`GamePublicPages` 直接组合这些控件；房间号加入卡仍使用无冗余描述的 `GameJoinRoomCard`。`GameGuideControls` 统一提示与固定行动，最后一章通过 `?create=1` 打开大厅创建弹窗。

回放分页失败统一交给 `GameReplayControls` 的重试入口，保留已经加载的棋盘和前后选择状态。领域阶段使用原有阶段展示器，例如七大奇迹的 `ReplayStage`；公共回放框架不能把选秀、进步标记或奇迹效果简化成空棋盘。最终结算继续使用已发布的 `GameResultBreakdown` 和 `GameAvatar`。

地图型回放显式使用 `GameReplayFrame variant="map"`，棋盘放入 `data-game-replay-stage`：共享框架分配有上限的剩余高度，地图保留自己的平移与缩放，控制条固定在外部。其他回放使用默认正文滚动变体。壳层内容必须保持 `width:100%`，避免居中 margin 与棋盘自然宽度将移动对局撑开；不能用外层裁切代替此约束。


## 共享排版与完整视口补充

公共页几何必须同时拥有 PC 和 Mobile 的实现，不能仅保留 Mobile 样式后依赖默认块布局。`GameLobbyPage` 的空态填满浏览区；`GameJoinRoomCard` 通过父级 gap 分隔标题与表单。排行和个人页的完整内容采用同一个阅读宽度，不能只居中表格。PC 玩法组合按内容高度排列，图片和 facts 连续显示，正文、提示与行动相邻，长正文由模块滚动。

`GameAppShell` 拥有完整聚焦外框；大屏准备房、对局、结算及回放双轴居中并显示轮廓。领域页面使用 `GameSurfaceViewportContext / useGameSurfaceViewport / useGameElementSize` 获取实际分配空间。Fugitive、Warchest 的独立对局及结算入口也必须进入公共壳层；已经位于壳层的只读回放不再重复包壳。不能分别限高 topbar、正文、底栏。

`GameLoadingState` 区分 page、screen、compact：页面填满父级可用空间，独立页面填满可见窗口，局部请求使用 compact。显示本游戏原有标识、一条标题与一条说明；status 可作为可访问名称，不重复占一行。个人页隐藏非必要 PLAYER ID，邮箱独立成行并允许长地址换行。

回归必须检查实际完整棋盘（Acquire 的 108 块地、末行及图例）、各区域裁切边界、外框的双轴中心和顶栏/正文一致宽度。`e2e/shared-page-composition.spec.ts` 使用真实生产构建与拦截的引擎协议 fixture 覆盖本次问题；窗口或 document 无溢出不能替代这些检查。

移动原生表单控件通过 `game-form-controls.css` 保证聚焦前至少 16 CSS px，覆盖手机与粗指针触控平板；PC 普通鼠标视口保持原密度。组合输入框的焦点由外层负责，内部 input 的 outline 不得被裁切成竖线。局内倒计时固定 80px 宽和 24px 高，带图标时使用固定时钟轨道，位数及等待文案变化不移动时钟或相邻控件。

## 准备栏、会话终止与输入视口

个人页邮箱行由 `GameProfilePage` 的专属样式拥有布局、字号与首行对齐；旧移动层不再覆盖成 block，也不能让通用 span 样式把邮箱正文压小。跨主题检查图标/文字中心、长邮箱换行与固定图标尺寸。创建弹窗的 description 是可选信息，省略默认行为的冗余解释；准备房不再向顶栏传入“准备中”，席位与行动区保留完整准备状态。

- `GameRoomPage` 统一所有游戏的移动准备栏：摘要左对齐，12px 纵向 padding、16px 横向 padding、11px 内容间距；≤640px 高度使用摘要/按钮同排并隐藏次说明，主操作至少 44px。不能按游戏覆盖共享几何。
- `GameSessionTerminal` 通过 title / message / onLeave / onRetry / icon 接收内容，统一拥有独立终止场景、居中状态卡、标题/说明层级、固定触控尺寸的行动及具名内部滚动；游戏不再传入各自维护几何的退出 JSX。所有 Session 必须在 loading 与缓存 snapshot 渲染前处理 `connection.fatal` 并提前返回，只保留现有主题退出内容；不可与旧房间、棋盘、准备栏或离开弹窗同时渲染。
- `useGameLayoutViewport` 供页面壳层和游戏平台首页使用，触屏编辑时保持稳定布局高度；`useGameViewport` 供弹窗使用实际可见高度。键盘遮挡时只在声明的滚动 owner 内增加临时空间并显露焦点；关闭键盘后恢复，不能通过 window 滚动补救。
- `GameSelect` 使用菜单自身 `scrollTop` 显露活动选项，不使用会滚动祖先的 `scrollIntoView`。
- `GameMatchLayout.actionsSizing="fill"` 供主要计分/行动模块填满分配高度，移除默认移动 300px 上限；默认仍为 `bounded`。采用 fill 的游戏必须声明内部唯一滚动 owner，不能让外层行动区和选项列表同时滚动。

回归入口为 `e2e/room-terminal-score.spec.ts` 和 `e2e/game-keyboard-layout.spec.ts`：从完整游戏目录枚举准备栏、接管状态和输入视口；Yahtzee 按实际计分列表高度分配 44–64px 行高，保留骰盘、掷骰与确认。

## 顶栏间距、SVG 按压与玩法速查

GameMatchViewport 的 topbar 行在 Mobile 后留出常规14px / Compact10px；领域 data-game-play-content 根的顶部padding归零，不能再次补同一段留白。PC 使用共享 20px section-gap 与 22/32px gutter；领域根不再额外添加 padding。间距从受控舞台高度扣除，不增加页面滚动。

公共按压 transform/transition 不作用于 SVG role=button，避免覆盖地图坐标；图形控件保留原生指针、键盘和辅助技术激活能力。

GameRulesSummary 接收 items（id/title/content）和可选 note。用于弹窗内的简短编号规则：序号独立列、标题/正文对齐、正常正文14px；ResponsiveDialog 继续拥有外框padding、正文滚动和固定footer。当前卡卡颂速查已接入，其他旧玩法正文保持各自迁移状态。

## 局内间距所有权与迁移

GameMatchViewport 提供 `--game-match-section-gap / gutter / surface-padding / control-gap / tight-gap`。GameMatchLayout 只拥有 peer gap 与排列；布局 wrapper 使用 `data-game-match-body` 清除旧的补偿留白。`data-game-match-group` 用已有 Flex/Grid 的 row-gap，`data-game-match-block` 用块流的相邻 margin，不能同时使用两者。`data-game-match-peer` 不再拥有外部 margin；`data-game-match-surface` 明确声明文字表面的四边 padding。

actions slot 拥有正常流中的行动栏与安全区。游戏仅提供原有内容和回调，不能再 fixed 到页面底部或另算补偿高度。横向浏览的箭头避让、纸牌/棋子/格子的内侧几何保留领域规则。

actions slot 不要求附带标题或状态文案。终局回看只需返回行动时，直接展示按钮；必要任务、费用或先手信息由游戏已有的阶段/资源/选择区域或专门提示区域承担，并有明确高度预算。Azul 末轮回看的行动区仅保留“返回结算”，作品和末轮分数由正文表达；轮末下一位先手仍使用已有的独立提示。

这次全部 21 款游戏接入统一间距上下文；11 款旧移动操作栏迁到 actions slot。Can’t Stop 给路线板和决策带分配明确高度，Compact 次要玩家/记录信息通过现有菜单可达；原主题与牌桌媒体不重绘。

## 标准结算布局与迁移

GameFinalResult.presentation="standard" 提供完整的标题/排名/分项/行动编排。正文使用唯一 final-result-body 滚动区域，包含 Hero 与详情；行动在正文外占固定布局位置。Mobile 使用14px gutter和14/10px分区间距，主按钮至少44px；PC 内容保留1434px上限和双列详情，在可用区域内排列。

GameFinalResultHero 接收 mark/kicker/title/description；GameFinalResultStandings 接收 title 与玩家的 id/rank/name/avatar/value/unit/self。共享层拥有图标、姓名和分数轨道；游戏只传真实数据、主题和图形。不能只接外框后留下未排版的 Hero 或 inline 排名行。

Seven Wonders 已迁移；其他游戏仍使用默认 legacy presentation 及原有主题排版，本次未改造其领域结算。新游戏优先 standard，新组件从 GameUI 公共入口导出。发布门禁和构建的归属见 [前端发布](frontend-release.md)，禁止在上传 CI 重复执行。

`ResponsiveDialog.contentSizing="stable"` 在本次打开期间保持外框高度，视口变化时重新适配；`contentKey` 更新只重置正文滚动，不重建原生 modal。Azul 观察/作品弹窗使用该组合，默认弹窗仍随内容排版。

## 对应命令完成与骰子渲染复用

useAuthoritativeSession.submit(type,payload,{onAccepted})支持一次性完成回调。只有匹配pending commandID的成功结果或域内confirmsCommand识别的权威快照才执行；拒绝、错误、重同步和迟到的无关回执不会执行，回调不进入传输payload。Catan操作弹窗绑定自身代次，信息弹窗保留直到用户关闭；其他旧游戏按实际任务逐步采用。

GameDice/cube提供drawDiceCube、骰子静止/翻滚姿态与时间常量。Yahtzee保留其五骰、保留按钮和原渲染颜色，Catan复用图形核心实现两颗只读骰子；游戏自行提供颜色和空间，图形动画不替代服务端随机结果。

### 留白结算：GameFinalResult

标准结算可用 `onBack/backLabel` 启用共享 57/72px 标题栏，正文与固定 footer 的内侧间距由模板承担；未提供时保留既有结构。`GameFinalResultStandings variant="table"` 接收显式 `columns` 和每位玩家的 `scores`，统一渲染身份、逐场数值和总分；零分显示 `0`，尚未发生的场次显示 `—`。其他 standings 变体保持原行为。

`variant="quiet"` 提供标题栏、`final-result-content` 具名滚动正文、固定底部行动与 720px 大屏宽度上限。游戏通过 `heading/headerActions/hero/heroDecoration/standings/summary/actions`（配合 `presentation="standard"`） 提供内容，不覆盖模板几何。`GameFinalResultStandings` 接收身份、头像、胜负与真实状态；`GameFinalResultStats` 接收真实数值与说明。主题通过 `--game-final-result-*` 配置纸面、文字、分隔线和数字字体。

`GameFinalResultActions variant="quiet"` 将再开局放在第一行，回看与退出放在第二行；分享用 `ResultShareAction presentation="icon"` 放在标题栏，避免重复入口。回放模式只提供返回回放棋盘，非房主和 pending 保持真实禁用语义。默认变体保持原来的 DOM 顺序与操作排列。

## 游戏连接恢复

GameSessionRecovery 接收 connection（status、attempt、retry）与可选 feedback，提供连接恢复的紧凑浮层和重试耗尽后的按钮。所有游戏 Session 在已有 snapshot 时接入；提示不参与房间或棋盘的高度分配，恢复后移除。不可恢复状态继续提前返回 GameSessionTerminal。GameAppShell / GameMatchViewport 拥有定位容器，游戏不重写位置与尺寸。完整范围和回归见 [连接恢复](game-session-recovery.md)。
