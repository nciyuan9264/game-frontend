# Ticket to Ride 原型到 Gamebus 的 UI 适配

实现位于 `src/features/tickettoride`。原型来自 [Inspire Ticket to Ride 画布](https://inspire.bytedance.net/prototype/canvas/6af2cd74046d110256e7d63b)，读取保存版本 4、v1.1 PC / Mobile 源码与设计说明。使用经典美国版、2–5 人、AI，与用户确认范围一致。

优先级：本次用户要求 → 当前共享组件与 Acquire 实测 → [移动布局规范](mobile-layout-system.md) → 既有治理记录 → 原型几何。原型只提供视觉、交互和素材依据。

## 主题与素材

保留深铁路绿 `#102d30` / `#173c3d`、黄铜 `#d8b46b`、奶油文字 `#f3e8cd` 与暖纸 `#ecdab3 → #d4bc87`。大厅保留蒸汽列车主视觉，指南使用旅行票夹，地图保留原创 SVG 地形、城市和铁路；支付牌保留颜色、符号、名称三重表达。玩家车厢色与支付牌色分离。

所有样式限定于游戏 root 或 `tr-` 组件。没有复制原型全局 reset、假系统状态栏 / HomeIndicator、浏览器存档和本机游戏裁决。资料、头像、准备房、回放和结果分享均接平台数据。

## 实测几何

| 项目 | 原型 | Gamebus / Acquire 与最终实现 |
| --- | --- | --- |
| Mobile 断点 | 759px | 767px |
| 390×844 Hero | 365px | 227.875px |
| 320×568 Hero | 365px | 220px |
| 390px / 320px 标题 | 29px | 26px / 约 72.8px 两行 |
| Mobile header | 56px，加自绘 62px 系统栏 | 57px，无假状态栏 |
| Mobile gutter / 同级 gap | 多套数值 | 14px，Compact 按 shared token |
| Surface padding / radius | 各处不同 | 18px / 8px，短屏继承共享规则 |
| PC header | 原型自有尺寸 | 72px；常规 padding 32px，中等桌面 22px |
| PC Hero | 330px | 252px；标题 34px |
| PC 内容外框 | 随视口变化 | 最大 1700px，居中 |
| 320×568 对局地图 | 原型自有排布 | 约 188.5px；390×844 约 464.5px |

验收真实对照 Acquire，不只检查有没有横向溢出。过程中发现旧 px-to-rem 转换把 26px 标题变成 16.25px；已经把新 feature 纳入平台既有排除规则，重启验证服务后实测恢复 26px。最终生产构建 CSS 中 PC Hero 为 252px。

## 页面与结构

- `components/AppShell`：标准 `GameAppShell`，大厅 / 排行 / 玩法 / 我的导航。
- `pages/Lobby`：公共移动大厅、真实房间卡、创建 / 查找 / 分享；桌面两列房间与侧栏沿用平台密度。
- `pages/Room`：标准准备房、五席、AI 添加移除、准备、邀请、设置与开始；两人即可开局。
- `model/session` / hooks：typed 消息、信封身份、pending、ACK、重连与接管，复用 `useAuthoritativeSession` / `useGameConnection`。
- `components/Board`：纯展示和只读规划；地图平移缩放、选线与目的地高亮，不计算权威支付或得分。
- `pages/Play`：桌面地图 + 手牌 + 市场 / 票夹侧栏；移动紧凑公开玩家条 + 地图 + 横滑手牌 + 三项行动。
- `pages/Results`：标准分项结果及再来一局 / 回放 / 分享。
- `pages/Replay`：公开物化帧，只读地图，无支付和私密手牌。

初始选票和领取新票使用不可取消的独立弹窗；正文可滚动，确认在 footer，320px 下仍可见。修路保留选择 → 支付预览 → 确认；普通牌色和机车数量可调整，确认前不扣资源。抽第一张后锁定本手行动。地图以外还提供至少 64px 高的可修建线路行，替代手机小路线点击。

公共页面保持单一页面滚动，准备房由共享中间区域滚动；对局地图有独立二维探索区域。手机不缩小整页来塞入地图。名次和历史保持共享无框分区与 sticky heading。圆形牌数徽章留 padding；玩家头像固定宽高且不参与名字的 flex 拉伸；纸质车票强制深绿正文，避免共享按钮继承奶油文字后失去对比。

## 本地验收

开发预览：

```text
/__dev/game?game=tickettoride&scene=lobby&controls=0
/__dev/game?game=tickettoride&scene=room-ready&controls=0
/__dev/game?game=tickettoride&scene=play&controls=0
/__dev/game?game=tickettoride&scene=initial&controls=0
/__dev/game?game=tickettoride&scene=draw&controls=0
/__dev/game?game=tickettoride&scene=tickets&controls=0
/__dev/game?game=tickettoride&scene=result&controls=0
```

Fixture 由真实引擎导出，静态预览拒绝写命令；`engine` 参数可接本机真实引擎。该 harness 每个连接独立，正式恢复和多人行为由生产 RoomHost 提供。

`e2e/tickettoride-responsive.spec.ts` 覆盖 1440×900、1024×768、2560×1440、390×844、360×800、320×568 的公共页、准备房、对局、选票与结算，并断言 Acquire 的 header / hero / 标题 / radius，以及支付与选票确认区可达。

`e2e/tickettoride-live.spec.ts` 在桌面、390px、320px 连接真实 Go 引擎，完成修路扣车厢、两次暗抽、保留新票与 AI 回合。截图和测量保存在工作区 `.artifacts/ticket-to-ride/`。

其他游戏同时开发曾阻断全量构建，因此先使用验证副本；随后共享工作区完整 `pnpm build` 已通过。正式代码与验证副本相同的本游戏模块仍在工作区，未覆盖其他游戏改动。


## 后续发布记录

2026-12-24 已发布并完成生产验收。正式入口：https://board.gamebus.online/game/tickettoride 。详细记录与验证报告位于工作区 `.artifacts/ticket-to-ride/release-complete.md`。


## 共享框架合入约束

对局使用 `GameMatchViewport`、typed `GameMatchTopbar` 与 `GameMatchLayout`，保留已发布的 `PlayerCard`、本人移动席位优先、独立票夹和领取新票入口。票夹浏览不消耗行动；查看中遇到普通同步继续保留，遇到强制选票或终局关闭。定位同一张车票也通过 `focusVersion` 再次触发地图定位，清除牌色筛选。终局地图的操作及返回结算保持可达。支付选择使用 `GameSelect`，不恢复原生 select。

主题、纸面车票、玩家颜色与地图素材取原有来源；共享层只负责视口、导航和区域分配。生产发布必须通过最新 UI 基线、车票入口、回放恢复、头像及结算分项回归。
