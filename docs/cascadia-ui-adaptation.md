# Cascadia 双端 UI 接入与验收

优先级：用户本次要求 → Gamebus UI 契约与 Acquire 当前几何 → 原型的主题、图标、配图和交互。已阅读仓库入口、主规范、组件契约、验收清单、移动布局和 Acquire `useMobilePlayFit`。已审阅原型 v1.3 深林主题（artifact `6b35e200cd812f023da86959`）的双端页面与源码。保留森林底色、金色行动、动物剪影、原创风景与轻量粒子反馈；原型固定画布及选择后收缩市场未沿用。

## 公共组件映射

| 场景 | 必复用组件/模型 |
| --- | --- |
| 公共壳层与四项导航 | `GameAppShell`、game-core UI registry |
| 大厅/排行/玩法/我的 | `GameLobbyPage / GameRankingsPage / GameGuidePage / GameProfilePage` |
| 房间列表/准备房 | `GameRoomCard`、`StandardGameRoomPage / StandardGameRoomPageDialogs` |
| 局内框架 | `GameMatchViewport`、`GameMatchTopbar.actions` |
| 棋盘与操作区 | `GameBoardActionLayout`、`GameActionPanel`、`GameScrollRegion` |
| 头像/圆形内容/按钮/弹窗 | `GameAvatar`、`ActionButton`、`ResponsiveDialog`；领域动物 Token 的 SVG 占圆片 67%，名称放圈外 |
| 加载/空错态/断线 | `GameLoadingState`、`GameResourceState`、`GameSessionRecovery / GameSessionReconnectState`、权威会话 hooks |
| 终局/回放/分享 | `GameFinalResult`、`GameReplay`、game-core history/result-share |

领域组件仅拥有六角生态地图、四组地块/动物市场、目标计分卡、资源与本地选择预览。市场、旋转、选点和确认使用真实合法行动；前端不抽牌、不计正式分数，不模拟已完成对局。

## Acquire 比例与原型取舍

公共页使用平台 Mobile 14px gutter / 14px gap / 18px surface padding / 8px radius；Compact 使用 10px gap / 14px padding。Hero 默认 Mobile 220–235px / 26px 标题、PC 252px / 34px 标题，顶栏 Mobile 57px / PC 72px。通过真实 Acquire 路由对照测量，不能仅比较源码常数。

不导入原型全局 reset、固定画布尺寸、手机系统栏或 HomeIndicator。圆形动物/自然标记只放图标或短数值，名称和计分解释放在圈外。图标主体位于内侧安全区；不靠过大文字填满圆圈。面板使用统一 gap 与四边 padding，普通说明 14px、必要密集标签至少 12px。

## 高度预算与实测

选用 `board-with-sidebar`，棋盘与操作区由 `GameBoardActionLayout variant="sidebar"` 分配。PC 外框最大 1700px，舞台不超过 1000px，生态地图保留独立局部视口；右侧操作区上限由共享组件管理。Mobile 最小验收视口 320×568，主要触控行动至少 44px。

Mobile 可用舞台 = 可见高度 − 实际局内顶栏 − 必要玩家/阶段状态 − gap − 操作区预算 − safe area。

状态区 48px，操作区 normal 248px / compact 216px，Compact 模块 gap 10px。开发浏览器的同页 DOMRect：

| 视口 | 顶栏 | 棋盘 top / width / height | 操作区 top / height | 主要行动 top / height |
| --- | --- | --- | --- | --- |
| 320×568 | 57 | 125 / 292 / 209 | 342 / 216 | 499 / 44 |
| 390×844 | 57 | 133 / 362 / 441 | 582 / 248 | 767 / 44 |
| 1440×900 | 72 | 148 / 1060 / 738 | 148 / 738 | 见同页证据 |

PC 右侧操作栏宽 340px；外框最大 1700px，舞台高度上限 1000px。大屏居中保持边界。

- Tall（≥761px）：保留当前玩家、剩余手数、本人自然标记、完整市场、地图、必要行动；可显示简洁目标摘要。
- Regular（641–760px）：移除装饰标题与重复说明，目标详情进入固定玩法入口。
- Compact（≤640px）：保留地图和四组市场浏览、旋转/选点/弃置/确认；对手完整盘面、计分卡解释、日志进入 typed capability 弹窗，操作正文在 `cascadia-actions` 内滚动。

同一视口的操作区预算覆盖全部正常手内阶段。选中市场、旋转、落点、取消、pending、等待或玩家切换只替换内部内容，棋盘和操作区外框连续 DOMRect 变化须 ≤1 CSS px。确认位于正文滚动区之外，短正文时操作区仍填满分配空间；弹窗不卸载棋盘或重置用户平移/缩放。

二维地图通过局部拖动/缩放与地图键盘落点保持可用；document/body/整页不承担对局滚动。文字放大和键盘出现使用共享视口重新分配空间，并核对主行动可达性。safe area 由共享 GameMatchViewport 的内容框架负责，不在棋盘布局重复预留。

## 验证证据与边界

- `e2e/cascadia-production.spec.ts`：320/360/390、700/767/768、1024/1440/1920/2560 宽度的 10 组视口；同页选择、重选/旋转、地图拖动/缩放与键盘落点、动物放归、确认/pending、弹窗与正文滚动。棋盘、操作区和确认外框的 top/left/width/height 变化 ≤1 CSS px，无 document/body 溢出，主要行动 ≥44px。
- 公共页在 320×568、390×844、1440×900 与真实 Acquire 路由的 Hero 高度、字号、顶栏、圆角、创建/分享动作完全相同。
- `e2e/game-ui-contract.spec.ts` 的 Cascadia 4 组共享模板检查通过。
- `e2e/cascadia-live.spec.ts`：真实 Gamebus 路由与本机权威引擎，在三个尺寸完成准备开局、真人 20 手与 AI 60 手、终局、地图和历史回放；下一局也进入准备房。
- `e2e/cascadia-production.spec.ts`：生产构建的 10 组同页真实行动、本人/对手盘面、等待、地图缩放、弹窗；另测 32px 底部安全区、必要文字放大与减少动效。与三个完整对局合计 14 项通过。
- `e2e/cascadia-nature.spec.ts`：实际获取两枚自然标记，跨组选择消耗一枚，重抽再消耗一枚；重抽保持手数与棋盘不变，生产构建通过。

前端主题 token 与资源来源在 `src/features/cascadia/assets/provenance.json`。地图图标保留内侧安全区；人物头像使用公共 `GameAvatar`。选中态同时有文字任务、ARIA 和图形；当前行动者提供可访问名称。CSS 使用 `cascadia-` 前缀并排除 px-to-rem，避免与 CantStop 的历史全局 `cs-*` 样式碰撞。

滚动所有者为 `cascadia-actions`、公共列表/玩法模块、共享弹窗正文、共享终局内容和回放；棋盘使用拖动、双指缩放及地图键盘落点。确认独立于正文滚动，用户平移/缩放不会因选点或 pending 重建地图。

本机测试仅 HTTP 身份/房间/历史为固定响应，实际 WS 命令、AI、库存、计分与终局来自插件。后端已部署并完成私密四人房、三 AI、80 手、重连、过期手拒绝及生产 RDS 历史/回放读取；测试房与临时认证已清理。前端上线浏览器验证另记录在本次发布产物中；尚未进行两个真人账号的生产好友联机验收。构建和测试证据位于 `.artifacts/cascadia-small`、`cascadia-matrix`、`cascadia-shared`、`cascadia-live` 和 `cascadia-production`。

生产构建成功，TypeScript、Cascadia ESLint、协议 parser 的 3 项单元检查通过。Compose YAML 与 workflow YAML 可解析，发布脚本专项检查通过；本机没有 Docker Compose；生产服务器的 Compose 展开校验已通过。

上线集成使用当前平台对局间距与 PC gutter；局内根节点声明 data-game-play-content。安全区由框架预留一次，计分卡选择使用共享 GameSelect，终局成绩按当前 rank/value/self 契约接入。

当前发布接口还使用 GameSessionTerminal 统一接管/无效链接场景；已通过六项专项检查。底部 32px 安全区为浏览器模拟，只有外层框架预留一次。最终几何以发布记录和实际浏览器截图为准。

Cascadia 真实引擎、自然标记与布局用例已登记到 `scripts/release-checks.json` 的开发和生产清单；单游戏及共享基线检查均会选中。

恢复连接使用共享 GameSessionRecovery，不参与准备房、棋盘与行动区高度分配；自动重试耗尽后提供至少 44px 的重连动作。没有缓存的首次连接失败使用独立 GameSessionReconnectState。局内任务不重复显示断线段落，地图相机与本地预览保留，写命令仍由真实连接状态禁用。e2e/game-session-recovery.spec.ts 覆盖准备房与对局的 320×568、390×844、1440×900、2560×1440，以及三档终局恢复与首次失败；同页外框差值不超过 1px。


## 2027-01 地图与原型交互修复

重新读取原画布会话和当前发布资产，最新发布稿为 v1.3 深林主题（artifact 6b35e200cd812f023da86959），源码摘要与已取得的源档一致。按用户最新要求删除底部候选坐标列表和分页；地图承担地块落点与动物安置。修复 SVG 格子按下时 transform 被清除的问题，保留拖动、双指缩放与键盘操作。

移动端底部供给在选择后变为纸面摘要，配合明确的规划/安置切换、落点后的 60° 旋转及撤回；PC 侧栏保留供给卡选中状态。提示与“确认回合 / 完成旅程”同排，确认在滚动正文外。仍使用共享 GameBoardActionLayout 和 GameActionPanel，normal 248px / compact 216px 预算覆盖所有手内阶段；header、footer、gutter 与大屏边界遵守 Gamebus 规范。所有完整对局与自然标记检查改为直接点地图，并增加按下坐标不变、拖动/缩放后点击、触屏和键盘验证。

真实线上回放截图补验发现 SVG 相机以内容边界为变换基准，地图增长后出现偏移；相机明确使用 view-box 原点，适应地图后地图中心与视口中心一致。回放接入 GameReplayFrame 的 map 变体及 data-game-replay-stage，棋盘保持在可见正文内并受 65dvh / 700px 上限约束。三尺寸完整对局回归同时检查最终 23 块栖地、镜头居中和棋盘不遮挡回放控制。

地块自身的地形旋转使用 fill-box 的 50% / 50% 中心，兼容地图和负坐标 viewBox 的供给预览。之前 0px / 0px 指向图案左上角，390px 浏览器中旋转一次实测偏移约 60px，造成地形裁切。新增三个尺寸的实际 SVG 检查：六个朝向及 5→0 回绕都围绕原中心，六条边实际绘制的地形与后端朝向约定一致，确认后权威地块保留朝向，操作区外框稳定。

地图内部的 SVG 焦点统一关闭浏览器矩形 outline，去除触控选中时内部可聚焦 g 产生的白色外框（实测为 rgb(238,238,238) auto 5px）。保留地块金色高亮和已有六边形键盘焦点环，公共按钮与其他场景的焦点反馈遵循共享组件规范。


## 动画性能与缓存

地块和合法空位拆成 memo 组件；地块按实际字段判断变化，静态森林、TerrainDefs 和供给预览也复用渲染。地块投影/索引使用 useMemo；稳定点击回调通过提交后的最新状态引用读取 pending、模式和只读状态，键盘选择不会被之前的拖动标记阻止。供给预览按物理地块 ID 重置局部旋转状态。

SVG 视口边界在 ResizeObserver、视口 resize/scroll、字体准备和展开变化时更新，双指 pointermove 只读取缓存；平移和缩放不触发地块纹理重渲染。粒子以 Canvas 已知尺寸直接计算地图中心，使用中的 burst 不在点击处理内读取 DOMRect。其他元素的动画锚点在下一帧统一测量；尺寸变化、隐藏和不可见状态清理过时短时特效。

首屏提前准备并共享发光/波纹贴图，波纹绘制不再创建径向渐变。背景保留 52 个氛围粒子，只按约 30fps 绘制；操作效果继续按活动 RAF 的节奏播放，重叠效果沿用同一循环，空闲操作层不绘制。隐藏/不可见期间不加入新特效，返回只恢复背景；减少动效和离开对局会停止工作并清理 Observer、事件和帧请求。

Board.test.tsx 验证未变权威地块跳过绘制、变化地块重绘、缓存空位/动物回调读取最新状态及锁定后禁止行动。cascadia-production.spec.ts 的三尺寸性能场景覆盖同步事件内零几何读取、无逐帧渐变创建、背景绘制频率、隐藏/减少动效与真实提交；连同已有地块旋转、原生输入、完整 AI 对局、自然标记及回放，用例纳入开发和生产门禁。布局仍使用既有 248 / 216px 行动预算与共享框架。
