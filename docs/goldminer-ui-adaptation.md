# 黄金矿工 UI 接入与验收

## 参考与规则

原型只用于主题、素材和交互参考；采用用户在本次会话确认的合作 1–8 人、对抗 2–8 人、固定机位、每回合刷新共享矿图、累计现金、永久淘汰规则。经典人物、矿物及道具来自用户在原型中提供的素材包，来源记录见 feature/assets/README.md。

## 结构复用

使用 GameAppShell、GameLobbyPage、GameRoomCard、StandardGameRoomPage/Dialogs、GameGuidePage、GameRankingsPage、GameProfilePage、ResponsiveDialog；对局使用 GameMatchViewport、GameMatchTopbar、GameBoardActionLayout、GameActionPanel；结算使用 GameFinalResult 的 quiet 变体；回放使用 GameReplayFrame/Controls。没有新增独立 PC 公共页面骨架，也未覆盖共享 header/nav 的几何。

游戏专属组件为矿场 Canvas。模型解析 typed 实时协议；会话使用 useAuthoritativeSession / useGameConnection。只有自己的明确命令 ack 才结束 pending，其他玩家推进 seq 不会被误当成自己的成功。

## 视口预算

- PC 使用 board-with-sidebar，主要行动为稳定侧栏；外框由共享壳层限制至 1700px，领域舞台高度最多 1000px。矿场保持统一 960×600 世界坐标，显示不影响碰撞规则。
- Mobile 最低 320×568。57px 顶栏、48px 必要状态、108px Compact / 112px 常规行动预算、具名区域之间 10px Compact / 14px 常规 gap、容器 padding；safe area 由共享壳层处理。
- Tall ≥761px：保留完整必要状态、横向矿场和操作；PC 名单在侧栏，手机多人局使用独立的具名现金模块，单人局不创建空白名单卡。
- Regular 641–760px：保留同一行动预算，矿场按宽高比和可用高度双向约束；剩余空间只用于有实际内容的多人现金区。
- Compact ≤640px：10px gap，隐藏侧栏名单；核心分数/目标、矿场、下钩与炸药仍可达。没有整体缩放页面或缩小全局文字。
- 矿场默认完整显示 960×600（8:5）视口，黄色 HUD 占顶部 136/600（22.7%），黄土背景绘制在 y=136 至 600。窄屏不再自动放大两倍或将 Canvas 纵向撑满；只有用户主动放大后才使用局部平移。必要数字由可访问 DOM 展示，最小操作始终由独立的 ≥44px 按钮承担。
- 同一场景保持棋盘和行动外框稳定；pending、钩子阶段、分数和日志只更新内部内容。行动正文由 goldminer-action-details 滚动，主按钮位于正文外。
- 商店/规则/名单/记录在统一弹窗内部滚动；回放、终局使用各自共享模板的内容滚动。对局 document 不滚动。

## 已完成验证

- TypeScript 检查、规则/协议测试、前端生产构建通过。
- goldminer-responsive：320×568、360×800、390×844、700×760、767×760、768×760、1024×768、1440×900、1920×1080、2560×1440 共十视口通过；检查 document 滚动、主要行动可见、棋盘及行动外框在局部缩放与规则弹窗前后变化 ≤1px。
- goldminer-live：八个独立浏览器会话连接同一真实 Go 插件，验证准备、对抗模式切换、同时下钩、pending 前后外框 ≤1px、重连和永久淘汰终局。测试引擎只绑定 localhost，不替代生产网关/持久化验证。
- 真实插件生成 room / waiting / play / shop / end fixture，八位 AI 在测试种子下完成默认八回合合作。测试配置与开发 fixture 不进入生产游戏规则。
- 样式路径已纳入 px-to-rem 排除；生产 CSS 的 .gm-board-tools 保留 min-height:44px、font-size:12px。生产构建在 320×568、390×844、1440×900、2560×1440 复测通过，顶栏 Mobile 57px / PC 72px，主要按钮 ≥44px，外框变化 ≤1px。Acquire 与黄金矿工的共享几何对照共 11 项通过。
- 200% 文字在 320×568 / 1024×768 通过；640/641、760/761 高度边界与 844×390 横屏、减少动效通过。

## 仍需验证的范围

生产 RDS / NATS / Redis 链路、实际移动设备及高延迟网络、长期人数/道具平衡、软件键盘情形。当前实现和本地验证不能宣称这些已完成。

## 比例纠正记录

用户指出首版移动矿场与原型交互 UI 比例不符。首版把剩余高度全部分配给 Canvas，并默认放大到约两倍；虽然外框稳定和滚动检查通过，画面比例与原型不符，因此首版截图不能作为视觉验收依据。

已重新读取原型 SVG `viewBox=0 0 960 600`，顶部 HUD 高度 136，背景从 y=136 起占 464。新版本采用相同的矿场整体比例，HUD 在矿场内部，恢复中央机位与经典矿工大小，矿物按素材原始宽高比绘制；显示坐标映射将钩子世界原点 66 对应到画面 136，规则与服务端碰撞不变。

局内领域高度以横向矿场、相同操作预算和固定人数信息预算约束，避免整页拉长或在单人局生成巨大的空名单卡；公共顶栏仍遵循 Mobile 57px / PC 72px。新增真实单人插件 fixture 只用于开发与截图比对。

本次比例修正后的复测：18 项响应式/文字放大/高度边界/横屏/单人 HUD 比例检查、1 项八个独立浏览器真实操作、5 项生产构建检查通过。390×844 中 Canvas 为 360×225，单人 HUD 为 51px（22.7%）。TypeScript、feature ESLint 和 26 项协议/注册表 fixture 测试通过。
