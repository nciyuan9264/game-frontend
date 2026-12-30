# Gamebus 前端 AI 编码入口

本文件适用于本仓库的 Gamebus 游戏界面、共享游戏组件与游戏目录接入。用户最新要求优先；其他业务页面按其自身规范处理。

## 开工前阅读

1. [游戏 UI 主规范](docs/game-ui-contract.md)：产品结构、布局、文案、视觉与交互。
2. [组件复用与配置契约](docs/game-ui-components.md)：已有底座、必复用组件与待补齐能力。
3. [开发验收清单](docs/game-ui-checklist.md)：实施记录、尺寸测量、状态和交互验证。
4. [移动布局参考](docs/mobile-layout-system.md)及正在修改的游戏适配说明。

`.trae/documents/` 中的旧治理计划是历史依据。与主规范冲突的旧尺寸、旧滚动策略不能直接用于新实现。

## 必须遵守

- 所有游戏保留大厅、排行、玩法、我的四个公共目的地，统一准备房、对局、终局、回放和弹窗场景。
- 先查共享组件，再写游戏页面。相同结构换颜色、图标、配图或文案，必须使用同一个公共模板。
- 大厅 Hero 固定提供“创建房间”和“分享游戏”；顶栏、房间号加入卡、loading 和弹窗不允许每个游戏重写几何。
- 已存在的 `GameAppShell`、`GamePublicMobile`、`GameRoomMobile`、`GameMobileTopbar`、`GameFinalResult`、`ResponsiveDialog`、`GameAvatar`、`GameTabs`、`ActionButton` 必须按组件契约使用。
- 新增或重写结算使用 GameFinalResult standard、GameFinalResultHero、GameFinalResultStandings；不能只接外框后留下未排版的标题/排名。旧领域结算的 legacy presentation 按文档保留迁移范围。
- 新增公共页使用 `GamePublicPages` 的 `GameLobbyPage / GameRankingsPage / GameGuidePage / GameProfilePage`；房间卡使用 `GameRoomCard`，准备房使用 `GameRoomPage` 的 `StandardGameRoomPage / StandardGameRoomPageDialogs`。旧 Mobile 命名仅为兼容入口，不再创建独立 PC JSX。
- 尚缺少的共享能力按组件文档补齐公共实现；不得把缺少组件作为再次复制另一款游戏 JSX/CSS 的理由。
- 主题层负责颜色、材质、字体家族、品牌图标和插画；共享层负责尺寸、位置、间距、圆角、导航、滚动和交互状态。
- UI 建设不得改变游戏原有主题配色、品牌与配图；游戏颜色从 `game-core/ui/themes.ts` 的原主题来源取值，禁止使用首页宣传色。房间卡以原 Acquire 为标准；Acquire PC 环形座位是明确保留的领域 stage，不套通用席位网格。
- PC 和移动端对局均不得依赖 body 或整页纵向滚动。只允许明确命名的模块内部滚动，并保证棋盘操作和主要行动可达。
- 移动输入使用共享布局视口保持壳层稳定，弹窗使用实际可见视口；只滚动输入框所属 owner 或选择菜单，避免键盘和焦点带动整页。
- 会话终止必须提前返回独立 `GameSessionTerminal`，不与缓存房间、棋盘或准备栏同屏；移动准备栏由 `GameRoomPage` 统一几何。
- 同一对局场景中棋盘/牌桌与主要行动外框必须稳定；选点、翻页、费用、pending、当前玩家与同类阶段变化只替换操作区内容，不改变棋盘高度。复用 GameBoardActionLayout / GameActionPanel，并做同页连续 DOMRect 差值检查。
- 每款游戏开工前必须写高度预算与 Tall / Regular / Compact 信息优先级。空间不足先删装饰、精简重复文案、折叠次要内容，保留核心状态和行动。
- 横向滚动模块隐藏横向滚动条，并提供可发现、可键盘操作的浏览方式；游戏壳层内沿用已发布的隐藏滚动条样式，保留模块滚动和可发现入口；不得影响其他业务页面。
- 文字必须使用语义主题色并满足对比度要求；loading 使用本游戏标识，不能默认套用其他游戏图标或硬编码黑色文字。
- 底部主操作栏不附加与终局或按钮重复的标题/状态句；必要提示按游戏布局放到专门信息区域并计入高度预算，删文案时一并移除空行和专属间距。
- 页面和对局内容保持大屏边界，禁止整体 `scale`、`zoom` 或随屏幕等比例放大字体和控件。
- 使用共享 API、房间及权威会话 hooks。前端选择、动画和预览不能替代服务端骰子、规则、计分或历史。
- 保存用户已有改动，按任务范围增量实现；不要顺带重构或发布全部游戏。
- 窄范围 bug fix 只治理触及的场景并记录其余欠账；新增游戏或重写公共场景先补齐必要共享模板。

## 写入与验证

- 新游戏通过统一 UI 注册配置接入；业务状态和事件回调通过运行时 props 传入，不在配置中伪造对局数据。
- 使用 CSS 变量和布局 token。新游戏样式必须命中 `postcss-pxtorem` 排除范围，并检查构建后的几何，不能只验证开发预览。
- 新测试必须纳入 Vitest / Playwright 的发现范围；跨游戏模板测试从游戏注册表枚举，不能固定旧的 15 款列表。
- 跑与改动相关的检查；共享几何变化必须对照真实 Acquire 路由，验证正常、短屏、断点与大屏。
- 只有浏览器实际尺寸、滚动归属和关键交互都符合清单，才能报告“已适配”；仅无横向溢出不够。
- 新游戏必须在 `features/game-core/ui/registry.tsx` 补齐身份/语义主题/Hero/高度优先级；公共组件推荐从 `components/GameUI/GameUI` 导入。源码 API 与接入范围见 `docs/game-ui-construction.md`。
- 新局内顶栏使用 `GameMatchTopbar.actions` 的能力 ID 和真实回调；`GameMobileTopbar` / `legacyActions` 仅是旧游戏兼容接口。`GameMatchViewport.variant` 当前用于声明布局类别，不能替代领域模块的高度预算。
- 共享几何回归使用 `e2e/game-ui-contract.spec.ts`，它按游戏目录枚举并使用真实引擎初始视图；该检查不能替代完整对局、强制任务、终局和回放测试。
- 公共模板回归使用 `e2e/game-public-pages.spec.ts`；验证创建/邀请、历史链接或详情回调、固定准备行动和玩法正文滚动。领域 slot 的颜色和标识不能被默认 facts 样式覆盖。
- 局内右侧动作全部使用 typed actions；Acquire 实时终局投票通过显式 `businessActions` 传入有状态控件。`legacyActions` 只保留兼容 API，新游戏不使用。
- 对现有游戏的例外或未迁移项写明组件、原因和后续动作，不能把目标规范描述成已全部落地。
- 当前完成范围与原主题/Acquire 保留约束见 `docs/game-ui-complete.md`；高度预算见 `docs/game-layout-budgets.md`。所有游戏的阶段与回放验证从真实插件 fixture 枚举，不伪造随机或计分。
- 文档任务无需改造或部署游戏。实现、提交、发布按用户本轮授权执行；已授权的工作无需再次征求相同许可。

- 所有游戏局内使用统一的 section-gap/gutter/surface-padding/control-gap 角色。间距只有一个所有者，纯布局 wrapper 不叠加 padding/margin，group/block 不同时使用；移动行动栏进入共享 actions slot，删除补偿高度。保留图形棋盘与卡牌格的领域几何，并枚举完整游戏目录实测。

- 提交前先暂存本次改动，运行 pnpm release:plan 查看范围、pnpm verify:changes 执行相应用例；Git pre-commit hook 验证暂存区快照，失败不得提交。共享修改必须覆盖受影响的公共契约，未知范围按完整基线处理。通过后提交并推送 main；Actions 自动安装锁定依赖、构建提交源码、上传 OSS、保存回滚入口并刷新 CDN。本地 UI 验收按改动范围执行，CI 不重复运行 Playwright；不再上传本地 draft 构建包或手动触发正常发布。流程见 [前端发布](docs/frontend-release.md)。

- 信息弹窗不因对手快照/回合/阶段变化关闭；对应操作弹窗在自己的命令权威确认后收起，失败保留输入，迟到回执不能关闭新弹窗。强制任务与独立结束场景分别处理。
