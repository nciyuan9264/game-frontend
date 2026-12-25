# 共享游戏 UI 的维护规则

先阅读仓库根目录 `AGENTS.md` 和 `docs/game-ui-components.md`。本目录拥有所有游戏公共界面的结构与几何。

- 同一种场景只有一个几何实现，PC / Mobile 的变化由共享组件的响应式规则或受控布局变体处理。
- 游戏通过品牌、资源、文案、主题 token、能力开关、状态和回调配置组件。禁止要求调用方复制完整模板。
- 不把某个游戏的城市图标、颜色、房间人数、规则或结束条件作为通用组件的默认语义。
- 壳层、Hero、顶栏、加入卡、loading、弹窗、终局和滚动模块的尺寸由本目录拥有。调用方类名不得覆盖结构尺寸。
- 新 API 优先显式 `scene`、`variant`、`capabilities` 和有类型的 props；避免多个布尔参数叠加出不清晰的页面状态。
- 没有能力的操作不渲染；能力存在但当前不可用，才使用有原因的 disabled / pending 状态。
- 导航目的地、按钮点击区域和主要行动的位置跨游戏保持一致。倒计时 chip 的视觉尺寸与点击区域必须分开定义。
- 移动底部弹窗和居中弹窗都要有明确 placement 契约，不能让各游戏通过 CSS 改 `margin`、`inset` 或 `position` 实现不同位置。
- 对局视口和具名滚动模块应形成明确父子链；共享几何不得依赖游戏补偿 padding 或 fixed 底部坐标。
- 组件必须覆盖 loading、empty、error、pending、readonly 等适用状态，以及长名字、长房间号、文字放大和短视口。
- 保留原生按钮、导航、表单和 dialog 语义；处理焦点、可访问名称、键盘和减少动效。
- 兼容迁移先提供公共 API 和适配器，再逐游戏替换；在文档登记迁移状态，不让旧实现成为新模板。
- 双端公共页的唯一入口是 `GamePublicPages`，准备房是 `GameRoomPage`，房间列表卡是 `GameRoomCard`。`GamePublicMobile` / `GameRoomMobile` 负责兼容旧导入和移动样式，不再拥有第二份 JSX。
- 用户要求原主题保持不变：不要用宣传色替换游戏 token，不替换图标/插画资产。RoomCard 必须沿用原 Acquire 断点字号、padding、渐变和按钮；Acquire 的环形座位通过 `acquire-classic` stage 保留，不能强制改成通用网格。
- 使用 `GameMatchLayout` 声明领域区域与优先级、`GameViewport` 处理可视高度、`GameReplayFrame/Controls` 处理只读回放、`GameCircleContent` 处理圆形短内容。原有无独立回放的游戏保留真实历史详情入口。
- `factsContent`、玩家角色、规则演示等领域 slot 保留自己的颜色与图形语义；共享 CSS 只设置明确的公共字段，不用宽泛 `svg` 选择器重绘整个 slot。
- `status` 表示只读状态，通用动作通过有类型的能力数组；有独立状态模型的业务控件使用命名 `businessActions`，不能将它作为复制整个顶栏的通道。
- 共享变更需提供相关组件检查、至少 Acquire 加两款不同主题/布局游戏的浏览器验证，以及构建后的尺寸证据。
