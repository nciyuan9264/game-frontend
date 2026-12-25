# Gamebus UI 基线 v1

本基线将已确认的 UI 规范落实为共享组件、可检查的配置和发布门禁。当前完整浏览器矩阵覆盖 Acquire、Azul、Catan、Ticket to Ride、7 Wonders Duel、Yahtzee 和 Carcassonne；所有游戏的新增原生 select 和未登记的新游戏都会受到静态检查约束。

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
