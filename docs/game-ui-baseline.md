# Gamebus UI 基线 v1

本基线将已确认的 UI 规范落实为共享组件、可检查的配置和发布门禁。当前完整页面浏览器矩阵覆盖 Acquire、Azul、Catan、Ticket to Ride、7 Wonders Duel、Yahtzee 和 Carcassonne，终局头像矩阵覆盖全部 21 款游戏；所有游戏的新增原生 select 和未登记的新游戏都会受到静态检查约束。

规范配置在 [game-ui-baseline.json](game-ui-baseline.json)，移动端整体几何沿用 [mobile-layout-system.md](mobile-layout-system.md)。每款游戏保留自己的颜色、字体、图标、配图和文案。

## 基础几何

| 区域 | 基线 |
| --- | --- |
| PC 公共页 | Header 72px，品牌字号 22px，侧栏 76px，最大宽度 1700px |
| PC 准备席位 | 165×126px；头像与文字在卡片内部留有间距 |
| Mobile | 页面 gutter / peer gap 14px；surface padding 18px；surface radius 8px；control radius 6px |
| 移动控件 | 默认最小 40px；紧凑控件采用既定 compact token |
| 视口 | 1440×900、1024×768、390×844、360×800、320×568；其他已有规范检查继续覆盖大屏和断点 |

容器使用 `min-width:0`、`min-height:0` 和 `minmax(0,1fr)`。不能只检查 document 没有横向滚动；标题、卡片、状态和操作也必须在各自 scrollport 内。长房间号省略显示时保留完整值，状态徽标不得被挤出。

## Select

- 生产游戏使用 `GameSelect`，不再新增原生 `<select>`。
- Trigger、选中态、选项、禁用态、边框、字体和箭头采用游戏主题，保证图标文字居中。
- 菜单通过独立浮层显示，并限制在视口 / 所属 dialog 内；不能被正文的 `overflow` 裁切。
- 支持鼠标、触摸、方向键、Home / End、Enter、Escape 和 Tab；选择后焦点回到 trigger。
- Escape 只关闭当前菜单，不能顺带关闭其父弹窗。
- 选项较多时保留列表滚动和当前项可见性。

历史原生 select 例外按文件及数量明确登记在 JSON 中，不允许继续增加；新增游戏必须登记基线与场景，不能自动落入历史例外。

## 滚动

- 游戏界面不绘制滚动条，包括人物列表、手牌、地图、弹窗和下拉菜单。
- 使用 `scrollbar-width:none` 和 WebKit scrollbar 隐藏规则；禁止通过 `overflow:hidden` 抹掉需要滚动的内容。
- 玩家列表、手牌和地图继续支持触摸 / 滚轮 / 键盘；可聚焦的滚动区域应标明用途。
- 页面只保留必要的滚动拥有者。指南正文滚动，提示和动作保持可见；准备房间中间内容滚动；回放导航独立于内容滚动。

## 图标与文字

- 同一行图标文字使用 `GameIconLabel`、`ActionButton` 或已有明确 `display:flex/inline-flex;align-items:center` 的组件。
- 普通标签使用 8px gap；紧凑数字 / 准备步骤使用其上下文间距（通常 2–3px）。
- 不依赖 SVG 默认 baseline 与匿名文字节点凑对齐，不使用负 margin 或 transform 补偿。
- `GameIconLabel` 的图标与文本中心差不超过 1.1px。多行提示按第一行对齐，紧凑提示同步缩小图标。
- 卡牌中的纵向图文、统计网格和纯数字标记属于不同布局，必须保留清晰的上下文，不能拿“同行标签”规则误判。

## 头像与结算身份行

- `GameAvatar` 固定宽高相等、`aspect-ratio:1` 和 `flex:none`，不参与父行的增长或收缩。只声明 `flex-shrink:0` 无法阻止父级规则把头像拉宽。
- 结算身份行的昵称是独立的 `min-width:0` 伸缩项，分数保留完整；禁止用 `article > span { flex:1 }` 同时命中头像和昵称。长昵称可以省略显示。
- 上传图片采用方形窗口内的 cover 裁切；AI 图标和无头像回退保持同样的外层几何。
- 检查最终结算与单人结算，不能只测大厅、准备房和进行中对局。宽高差最大 1px。
- `result-avatar-baseline.spec.ts` 从基线注册表枚举全部 21 款游戏，渲染各自实际的 Results/AppShell，覆盖 5 个 PC/mobile 视口、宽源图片、AI 与长昵称。另测 Yahtzee 单人结果和故意恢复旧伸缩规则的反例。
- 有些游戏在桌面结算中展示终局棋盘，或使用角色立绘/军徽，没有玩家头像；For Sale 的移动结算只显示姓名以保留财富列。按实际组件验收，不把这些内容强行改成头像。

## 结算分项与总分

- 分项标签和数值使用独立列；标签可换行，数值和单位右对齐。禁止将名称、冒号和数字合并成普通段落作为得分明细。
- 分项完整显示，包括 0 分奖励。总分使用服务端结果，置于分隔线下，字号高于分项；前端不重新计算总分。
- 分项标签 14px、数值 16px；总分 Mobile 22px / PC 26px，不随大屏等比放大。
- Yahtzee、Catan、Ticket to Ride、Seven Wonders Duel、Carcassonne 复用 `GameResultBreakdown`。规则、奖励、扣分和说明由游戏适配器提供。
- 桌面 `GameFinalResult` 的 `desktopLayout="columns"` 使用 Acquire 的 1370px 内容边界、1.5:1 双列与 25px gap；1180px 以下改为纵向布局，移动端继续使用共享内容流。其他专属结算可保留已有布局。
- `result-breakdown-baseline.spec.ts` 验证 5 款游戏、5 个视口的数值列、总分层级、0 分、响应式列数和头像比例，并注入数值错位反例。
- 额外对照 Acquire 检查 767/768、1180/1181 断点和 2560px 大屏，锁定列数、内容边界与总分字号。

## 已有流程与布局回归

发布门禁还包含此前发现的问题：

- 单层搜索 / 房号输入框；标题与说明间距；清除搜索、无匹配重置。
- 可编辑的查找结果、重试、取消、过期响应隔离；成员 / 满员 / 已开局入口状态。
- 桌面指南保持 grid；Tabs 使用主题样式；指南逐章推进，末尾打开创建弹窗。
- 开局、设置、邀请、移除和分享弹窗的内部排版与底部动作可达。
- 移动个人资料的标准字号、短屏布局和准备房间的长标题约束。
- 回放棋盘 / 卡片尺寸与导航可达；分页失败后重试；Seven Wonders 的特殊回放阶段。

## 执行与发布

```bash
pnpm check:ui-baseline
pnpm test:e2e:ui-baseline
```

静态检查扫描游戏平台目录及游戏 TSX，拒绝未登记的新游戏和新增原生 select。浏览器检查按照 JSON 的规范和场景矩阵运行，并包含故意注入 select、滚动条和图标错位的反例，证明规则可以检出已知违规。

正式部署在上传 OSS 前执行静态和浏览器基线；失败会阻断上传。CI 保存 Playwright 报告和失败截图 / trace 14 天，供定位问题。新增游戏或交互应同时登记对应场景；基线锁定明确规范和已知回归，不替代所有玩法组合的验收。

## 房间设置 · 方案 C

- 所有游戏使用 `GameRoomSettingsDialog`；旧 `GameMobileRoomSettingsDialog` 仅是同一组件的兼容名字。Acquire PC 与 Mobile 共用设置弹窗，经典环形座位保持原实现。
- 单一“在大厅展示”开关、即时反馈、加入说明、可复制房间号及“完成”按钮。没有另一个保存步骤。
- 请求等待期间禁止重复切换；只有权威房间视图返回目标状态才显示成功，失败恢复服务端当前状态。关闭弹窗不撤销已提交的更改。
- 布局/字体/间距由共享层负责，配色只使用当前游戏的主题 token；不复制原型的固定配色。
- PC 最大590px，Mobile使用已有底部 placement与safe area；短屏仅正文内部滚动，“完成”保持可达。长房间号显示省略，复制始终使用完整值。
- `room-settings-c.spec.ts` 从游戏目录枚举全部21款，验证切换、反馈、复制、焦点和原主题；另查320短屏、767/768断点及2560大屏。组件测试覆盖非房主、失败回退、断连和不假报成功。

## 卡卡颂棋盘与主行动

- Mobile 的域内棋盘/操作 grid 必须清除 PC 固定侧栏，明确为 `minmax(0,1fr)` 单列；只设置行数无法覆盖桌面列宽。
- 初始、放地块、放随从、计分均检查地图实际宽高、SVG 视口和正向相机比例；不能仅用 document 无横向溢出判定对局可用。
- 操作正文是独立滚动 owner，旋转/确认/随从/下一回合在固定 footer 中，滚动正文不移动主行动。
- 五人条横向浏览，移动端不以两行玩家卡挤占棋盘；Compact隐藏重复标题/说明，保留当前地块与44px操作。
- `carcassonne-board-fit.spec.ts` 使用真实插件初始和阶段 fixture，覆盖320/360/390、767/768、1024/1440/2560、横屏和更矮窗口。此检查与设置门禁一起在发布上传前执行。

## 地图直接点选与公共留白

- Mobile 顶栏后由共享视口留出14px / Compact10px，领域顶部padding不重复计算；从目录枚举21款游戏检查，另覆盖767/768与大屏。
- SVG role/button 的公共按压反馈不能替代其定位 transform，按住和松手后位置都不变化；用正常动效设置测试。
- 卡卡颂 Mobile 不显示外部候选列表，棋盘提供全部合法落点和44px触控范围；待抽数量与倒计时分别在回合行和顶栏。
- 规则摘要的标题/正文对齐，编号独立列，正文14px，正文滚动不移动返回行动。
- 发布门禁包含 game-match-spacing、svg-board-press、carcassonne-map-interaction 与原有全目录 geometry 检查。

移动随从选择采用三列短卡，字号保持13px/12px，点击区域至少44px；常见三选项须完全可见，选择农夫后也不增加正文滚动。carcassonne-meeple-compact 从真实插件驻守视图验证十种窗口尺寸，并纳入发布门禁。
