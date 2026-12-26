# Carcassonne 双端 UI 适配

规范优先级：用户本次要求 → 平台共享组件 / Acquire 当前页面 → [移动布局规范](mobile-layout-system.md) → 原型视觉与交互。原型固定尺寸不直接用于生产页面。

已审阅原型保存版本 1、PC / Mobile 源码和设计说明。两份 artifact 使用同一预览 bundle。原型提供奶油纸 `#f7f5ee`、鼠尾草绿 `#365442`、陶土 `#b75c3d`、微缩城镇/随从探索者插画、SVG 地形与躺放农夫、旋转/选点/确认/驻守流程。

## 实测比例

| 视口 / 项目 | 原型 | Acquire | Carcassonne |
| --- | --- | --- | --- |
| 390×844 Hero | 355px | 227.875px | 227.875px |
| 320×568 Hero | 355px | 220px | 220px |
| Mobile Hero 标题 | 32px | 26px | 26px |
| Mobile gutter | 16px | 14px | 14px |
| PC Hero（1440×900） | 300px | 252px | 252px |
| PC Hero 标题 | 43px | 34px | 34px |
| Mobile header | 原型自绘系统栏 + 52px | 57px | 共享壳层 57px |
| PC header | 76px | 72px | 72px |

实测与截图位于 `../.artifacts/carcassonne/layout-audit.json`。浏览器测试进一步比较真实 Acquire / Carcassonne 的移动 Hero 高度、padding、radius、标题字号，而不是只检查横向溢出。

## 公共页和准备房

使用 GameAppShell 的 100dvh 结构。手机不绘制系统状态栏、电量或 HomeIndicator；底栏使用平台大厅 / 排行 / 玩法 / 我的和真实 safe-area。PC 壳层最大 1700px，正常 gutter 32px，中等桌面 22px；品牌字号和 rail 密度对齐 Acquire。

移动页面边距 14px、同级 gap 14px、四边 padding 18px、surface radius 8px、control radius 6px。640px 以下沿用共享 Compact gap 10px / padding 14px，不缩小整页文字或触控区域。

大厅、排行、个人页使用共享滚动责任；房间列表和历史随页面正常流动，排行/历史标题按治理规范 sticky。指南仅章节正文滚动，提示和操作始终可达。准备房复用 StandardGameMobileRoom，中部可滚动，准备/开始由共享底部区域管理。

房间卡沿用 Acquire 的房间号、状态、房主身份、公开/私密、容量和进入操作层级。Carcassonne 暴露真实抽牌进度 0–71，只有有界 total 才显示进度条。

## 对局

PC：共享局内顶部 → 五人信息条 → 当前任务 → 左侧地图/右侧操作台。地图与操作台独立，页框不随超宽屏无限拉伸。

Mobile：共享局内顶部 → 五人信息条 → 回合状态 → 地图 → 当前阶段操作台。使用 GameMatchViewport 限定窗口高度，document/body/整页不纵向滚动；地图拥有平移/缩放视口，carcassonne-actions 操作模块内部滚动。地图按可用宽高保持 SVG 比例；短屏先省去次要说明，保留地图、角色选择和 44px 地图落点，确认操作位于操作台底部并保持可达。

Mobile 直接点地图，显示当前方向的全部合法落点，不再展示外部候选按钮或分页。地图地块最小 48px，使候选触控范围达到 44px；地图过大时保留拖动与缩放，初始定位到合法落点。PC 保留每组三列的 A–F 候选与分页。旋转不再合法时清除选点；match/turn/phase 变化使局部预览失效；提交 pending 和断线时禁止写操作。

地图支持拖动、双指缩放、缩放/适应按钮和键盘候选位置。PC R、Shift+R、Enter、Esc 仅在非表单且未打开速查时生效。速查用共享 dialog，不卸载地图或清除选择。

玩家身份使用真实 GameAvatar / 平台资料。五人信息条在手机单行横向浏览，名字截长，得分与随从供应保持独立可读。头像不参与身份文字的 flex 扩张，宽高始终相等；22px 头像内的两字回退使用 8px 字号保留内侧空间。短屏省去四块装饰地形，避免章节末尾露出半截图像。颜色配合玩家编号、角色文字和躺放姿态，避免只靠颜色识别农夫。

圆形候选标记在 34px 内径里仅放一个 15px 字母，保留内侧空间；角色名称、分项和长文本均置于圆圈外。SVG 地形由经典 catalog 驱动，农田与城市的高亮来自服务端连通分量，不用原型示例地图假装正式棋盘。

## 素材和代码边界

主视觉 `assets/hero.webp`、探索者 `assets/explorer.webp` 直接来自用户原型源码。SVG 城市、房屋、道路、修道院和随从参考原型 Art 组件，扩展为经典 24 类 catalog。主题局限于 `.carcassonne-root` / `cc-*`；没有导入原型全局 reset 或 Tailwind 构建链。

新游戏样式加入现有 postcss-pxtorem 排除范围，避免几何再次变换。生产 bundle 不含 development-only preview 或本机引擎连接入口。

## 验收矩阵

1440×900、1024×768、2560×1440、390×844、360×800、320×568、767×844 和 768×844 覆盖大厅、五人准备房、排行、指南、个人页、地块阶段、随从阶段、计分和结算。

真实引擎浏览器旅程覆盖 PC/390px/320px：起始地块和 0 分 → 预览并确认地块 → 选择随从 → 真实计分 → AI 合法操作 → 回到真人下一轮。开发 fixture 只用于布局，交互联调使用真实 RoomHost 引擎。

## 当前对局高度预算与回归

共享顶栏 Mobile57px / PC72px；Mobile 顶栏后由 GameMatchViewport 留出常规14px / Compact10px，领域根不再重复添加顶部padding；PC 舞台不超过1000px，内容宽度沿用1700px边界。移动端从可见舞台扣除单行玩家条、回合状态、同级gap和14px底部safe area，再分配地图/行动区域。

- Mobile明确使用单列，两行分别为地图和行动区域，不能保留PC的330px侧栏。
- Tall / Regular地图弹性行至少180px，Compact至少160px；更矮窗口使用110px地图/140px行动的兜底分配。玩家条横向浏览，不以换行占据地图空间。
- 行动区域是固定外框，只有carcassonne-actions正文滚动。确认、旋转、跳过和下一回合位于独立footer，滚动不移动这些操作。
- Mobile删除重复英文步骤/地形说明。Compact（含横屏短窗口）隐藏重复阶段标题，并将旋转按钮与确认排在同一行；点击区仍为44px，旋转角度显示在地块名称旁。
- 地图保留平移、缩放和适应按钮。缩放/适应点击区44px；尺寸短暂小于留白时相机fitScale仍保持正数。棋盘根转发区域标记，供布局检查识别。
- 回归使用真实插件初始/放地块/放随从/计分fixture，检查地图宽高、单列/双列、可见SVG视口、相机比例、固定footer和可滚动正文，不以“document无横向溢出”代替棋盘验收。

矩阵包括320×568、360×800、390×844、767/768×844、1024×768、1440×900、2560×1440、844×390和390×430。正式线上旅程另验证真实起始地块、确认/随从、AI接续、刷新和关闭测试房间。

## 地图直接操作与玩法正文

- 倒计时使用共享顶栏的 deadline 槽位，待抽数量放在回合信息行右侧。
- 放地块阶段的移动操作区常规上限260px，Compact进一步精简，移除重复候选后把空间留给棋盘。
- SVG 候选在按下、松手及预览时保持坐标。公共按压反馈不对 SVG role/button 写 transform 或 transform transition；位置仍由棋盘坐标属性控制。
- 指针松手只选择一次，拖动或双指手势不误选；无指针的辅助技术 click、Enter 和 Space 仍可选点。选点只是本地预览，确认才提交命令。
- 玩法速查复用 GameRulesSummary：序号独立列，标题/正文对齐，正文14px、行高1.75；外层padding与滚动由 ResponsiveDialog 管理，返回行动固定。
- 新增 carcassonne-map-interaction、game-match-spacing 与 svg-board-press 检查。按压检查使用正常动效设置，不能以减少动效模式掩盖位置过渡。

Mobile 的选点/旋转/已预览说明放在当前地块卡内，字体12px、行高1.4；不在受限正文底部重复追加提示，避免短屏提示裁切。
