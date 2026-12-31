# 胡闹运动会 · UI 接入与验收

## 原型表现修复

原型版本 19 提供角色色块、卡片信息、按钮材质、立体骰子、连续移动、能力连锁与粒子依据；共享壳层、确认栏和移动端几何继续按 Gamebus / Acquire。原型的假手机状态栏、固定整页坐标、过小规则字和按钮整体位移不采用。

本次保留 `GameBoardActionLayout` 的 normal 206px / compact 174px 行动预算，PC 侧栏 260–340px，聚焦外框上限 1700×1000px。选手池内部滚动，卡宽和 gap 保持现有规范；卡内新增能力说明，主确认仍在滚动正文外。赛道完整显示 30 格，棋子和骰子在分配好的棋盘内部呈现，不改变棋盘/行动外框。

Tall 展示玩家身份、事件来源、角色材质与能力说明；Regular / Compact 折叠计分头像，把姓名和积分合并为单行，积分保留固定空间，长名字在自己的区域省略；Compact 进一步折叠装饰，保留骰点、当前事件、能力选择和确认。较长任务在操作正文内部浏览，不能缩小全局文字或开启整页滚动。

起点立牌使用赛道栏中的独立区域，服务端位置 0 与 1 号格不共用视觉位置。格号和狂野格效果位于角色之上，起点和同格详情仍显示完整玩家身份。此调整不改变 30 格布局、共享顶栏或行动预算。

逐事件表现只使用服务端 `serial/dice/paths/snapshot`。初次连接、重连、切后台、日志序号缺口或换场直接恢复最新状态；展示可加速和跳过，真实可用的动作不等待装饰播放。验收须覆盖骰子中间帧、不同移动、粒子激活、原型卡片语义、两端截图与同页 DOMRect ≤1px；旧测试数量不作为视觉还原证明。

## 本次修复验收

固定源码的 TypeScript、ESLint、10 项相关单元检查、UI 基线与生产构建通过。首次覆盖首页与游戏的 50 项开发回归；最终游戏 30 项开发、7 项生产包真实引擎回归通过。生产清单另有 23 个仅适用于开发 fixture 的场景，按既有清单跳过。

浏览器采样验证六面骰子的正面点数匹配服务端、事件切换和跳过后无旧骰子节点、移动具有连续中间帧、粒子被激活且减少动效不阻塞实际决策。九档视口下全部 30 格均位于棋盘内、尺寸至少 24px；640/641/760/761px、安全区和放大操作文字的组合通过检查，同页棋盘与行动外框差值 ≤1px。起点队友与 1 号格独立，短屏姓名与分数不互相遮挡。

## 初版接入记录（历史）

以下记录初版接入与当时验收，当前卡片、动效和短屏策略以本页顶部的原型表现修复为准；初版规则与几何检查不代表原型视觉还原。

已接入 Gamebus，标识 `hunao`；支持 3–6 人、36 名基础选手、蛇形招募/随机组队和四场比赛。参考[用户确认画布](https://inspire.bytedance.net/prototype/canvas/6b34f71a4b15cf0213abc422?from_source=copy-canvas-link)保存版本 19、PC/Mobile v2.0。原型提供主题、插画、角色与交互参考；公共页面及对局外框使用 Gamebus 规范。

纸面背景 `#f7f6ef`、卡片 `#fffef8`、正文 `#25332d`、浅绿主操作 `#dce875`、强调文字 `#596c2a`。人物图使用 contain，公共头像使用 GameAvatar；位置、骰子和积分由文字与真实状态表达。原型的大字、留白及独立 header/footer 没有直接照搬。

第四场 6/4 分及模仿猫独自领先时保留最近复制能力写入玩法页，标为平台约定。狂野格核对英文印刷棋盘；移动折返只改变展示，飞艇第二拐角仍为逻辑 15 格。

## 共享结构

PC/Mobile 使用一套 DOM，通过响应式样式排列。公共几何由共享模板负责。

| 场景 | 实际复用 |
| --- | --- |
| 公共页 | GameAppShell、GameLobbyPage、GameRankingsPage、GameGuidePage、GameProfilePage |
| 房间 | GameRoomCard、共享筛选/加入卡、StandardGameRoomPage、StandardGameRoomPageDialogs |
| 对局 | GameMatchViewport、GameMatchTopbar、GameBoardActionLayout、GameActionPanel、GameScrollRegion |
| 终局/分享 | GameFinalResult、GameFinalResultStandings、GameFinalResultActions、ResultShareAction |
| 其他 | 共享回放、ResponsiveDialog、GameAvatar、ActionButton |

`model` 负责图鉴与生成协议校验，`hooks/useHunaoSession` 适配共享权威会话，`api/room` 适配共享房间 API，`components` 拥有选手图和赛道，`pages` 编排公共模板及领域内容。前端不实现另一套骰子、能力或积分裁判。

已接首页目录/画廊、图标、路由、UI registry、语义/分享主题、房间/实时/历史 API、测试发现及 px-to-rem 排除。赛道编号、能力选项、同格选手有可访问文字。

## Acquire 比例与布局预算

移动断点 767px；header 57px、gutter/gap 14px、surface padding 18px、radius 8px，Hero `clamp(220px,27dvh,235px)`、标题 26px，创建/分享按钮 44px。PC header 72px、Hero 252px、标题 34px、壳层最大宽 1700px。

真实 Acquire 与新游戏大厅在 320、390、700、767、768、1440、2560px 宽度对照，Hero 高度/圆角/header/标题字号一致。浅色纸面标题调整为深色正文，输入与按钮使用本游戏语义 token；游戏样式不覆盖共享搜索框几何。

对局使用 `board-with-sidebar`，PC 棋盘与固定 340px 操作栏并排，舞台高度不超过 1000px，赛道最大宽 860px。Mobile 棋盘在上、固定操作区在下：常规 206px，Compact 174px。确认 44px，在操作正文滚动区外。

`棋盘外框高度 = 可见高度 − 实际 topbar − 必要状态 − 固定操作预算 − gap/padding − safe area`。Mobile 6×5 折返、PC 9×8 环形，共用格子 DOM；起点独立。同格显示一张人物加真实人数，点击查看完整详情，避免立牌撑破短屏格子。

| 高度档 | 信息优先级 |
| --- | --- |
| Tall ≥761px | 本人位置、行动者、全局分数、完整赛道、能力任务和确认；保留能力摘要 |
| Regular 641–760px | 同一行动预算，减少媒体留白；完整规则/记录进入固定入口 |
| Compact ≤640px | 固定 174px 行动区；隐藏头像与能力摘要等装饰、精简计分行；全部选项在正文内可达 |

body/document/对局根不滚动。选秀牌池、操作正文、日志/图鉴、弹窗、回放内容各自具名滚动；确认在正文外。短内容不返还棋盘空间，选中/取消、pending、能力及当前玩家变化只替换操作区内容。

## 验证证据

真实插件生成 12 个阶段视图及 319 个合法命令，合入统一 fixture 并保留其他游戏数据。覆盖招募、选人、常规回合、修正、重掷、开始能力、跟随、赛前、复制、单场结果、终局；开发 fixture 不作为生产状态来源。

| 检查 | 结果 |
| --- | --- |
| 类型/构建/静态 | TypeScript、Vite 生产构建、相关 ESLint 通过 |
| 单元 | 共享真实 fixture 与新协议解析共 26 项通过 |
| 双端专项 | 23 项：4 个真实操作旅程、7 个 Acquire 对照、11 个短屏阶段、1 个高度档/safe area/文字放大 |
| 共享几何 | 320×568、390×844、1440×900、2560×1440 共 4 项通过 |
| 回放 | 320×568、1440×900 共 2 项，控制稳定且正文独立滚动 |
| 生产包真实操作 | 320×568、390×844、1024×768、1440×900 共 4 项通过 |

同页连续选择、取消、锁定、等待 COMMAND_RESULT、多个回合/能力及查看详情，棋盘/操作/确认的 top、width、height 变化均 ≤1px，document 无溢出。640/641/760/761px 边界、24px 模拟安全区及放大的操作文字下，末尾选项与确认可达。动画尊重 reduced-motion。

另在 390×844 下用真实本机引擎完成一名真人加三名 AI 的完整四场赛事，前端提交 92 次合法操作，经历移动修正、绊倒恢复及重掷等能力并进入四人的最终排名；无页面错误。证据为 `.artifacts/hunao/live-four-races.json` 和 `live-four-races.png`。

生产 CSS 的 `.hn-play-content` 精确尺寸保持 px，产物不包含 `PREVIEW-HUNAO` 或开发 fixture 标识。生产旅程使用真实 WebSocket 引擎，仅账号/房间 API 在测试内替代，不代表线上数据库验收。

| 实测对局外框 | 320×568 | 390×844 | 1440×900 | 2560×1440 |
| --- | ---: | ---: | ---: | ---: |
| 棋盘宽×高 | 292×269 | 362×509 | 1044×748 | 1304×848 |
| 操作宽×高 | 292×174 | 362×206 | 340×748 | 340×848 |
| 确认高度 | 44 | 44 | 44 | 44 |
| 赛道宽 | 292 | 362 | 860 | 860 |

本机截图、几何 JSON、测试输出位于 `.artifacts/hunao/`；Acquire 初始比例证据在 `.artifacts/hunao-preparation/`。这些为验收产物，不是运行时资源。

## 使用与边界

启动命令和体验入口见 [feature README](../src/features/hunao/README.md)，规则架构见[后端记录](../../game-platform/docs/hunao-integration-plan.md)。已正式上线：[胡闹运动会](https://board.gamebus.online/game/hunao)。本机工具每连接独立启动一名真人加三名 AI；生产使用共享服务，已完成真实账号的四场赛事、RDS 结算/历史/回放及双端浏览器验证。

素材来源与授权边界见[素材记录](../src/features/hunao/assets/README.md)。原版角色图未被声明为 Gamebus 原创或已获商业授权。

## 正式发布验收

前端源码 `77c906cc161f10725f578d3b1e6affeed9f8dd04`，[自动构建与 OSS/CDN 发布](https://github.com/nciyuan9264/game-frontend/actions/runs/52938036060) 成功。发布前完整门禁覆盖 lint、TypeScript、924 项单元测试、UI 静态基线、生产构建及完整开发/生产浏览器范围；测试范围与断言保持原要求。无效对局入口复用独立 GameSessionTerminal；安全区测试直接注入实际 owner 的 24px 留白，保持原可达性和 1px 稳定断言。

后端 `hunao-v1`、回放 schema 1、Hunao A ready，游戏 catalog revision 1 已启用新房间。仅更新平台 RPC、游戏网关并新增 Hunao 节点，41 个其他运行容器保留原版本。PAM 的 GamePlatformService 已晋级至新协议。

线上后台四场赛事完成 84 次操作，过期指令拒绝与断线重连通过；RDS 历史 2264、四人结算和 361 个回放快照、统计与平均名次排行读取通过。生产前端随后以真实账号完成四场赛事（80 次操作），在 390×844 和 1440×900 下核对公共比例、稳定操作外框及最终回放，历史编号 `2270`。测试房间与会话已清理。

上方开发阶段的单项数字与截图记录保留为历史证据；本次发布以完整门禁及生产实站结果为准。最终实站截图和 DOMRect 保存于工作区 `.artifacts/hunao-release/online/`。

移动准备房补齐了本游戏的 header/footer、席位和成功状态主题变量，保留公共几何。实测昵称、准备状态、表头的文字对比分别约13:1、6.4:1、4.63:1；修正按单游戏门禁通过23项开发和4项生产真实操作检查，最终实站席位使用浅色纸面背景。
