# 游戏 UI 建设完成记录

本记录取代前两阶段的“剩余任务”清单。当前建设范围是共享组件、现有游戏 UI 和可重复验证；游戏规则、服务器权威状态及原始主题资产保留。

## 用户补充约束

- 游戏配色、背景材质、品牌、字体和配图继续来自原游戏主题；不再使用首页目录的宣传色作为游戏 UI 配色。
- 共享房间卡以改动前 Acquire 为标准：断点字号、padding、渐变、状态、容量、按钮与原版实测值一致。其余游戏只替换本游戏颜色与内容。
- Acquire 的 PC 准备房保留原 `Seats`、环形位置、165px 卡片、轨道与桌面插画，作为明确的 `acquire-classic` 领域 stage slot。移动席位沿用既有样式。

主题来源及 SHA256 记录在 `game-theme-sources.json`；现有主题文件未被修改，图片/字体资产未被替换。原始 Acquire 实测基准保存在 `e2e/fixtures/acquire-ui-baseline.json`。

## 当前公共实现

| 能力 | 完成实现 |
| --- | --- |
| 大厅/排行/玩法/我的 | 21 款使用 GamePublicPages 双端模板 |
| 房间列表卡 | 21 款使用原 Acquire 几何与材质结构的 GameRoomCard |
| 准备房 | 21 款使用 GameRoomPage；Acquire 独有 stage 保留 |
| 局内顶栏 | 21 款 typed actions；实时投票使用显式 businessActions |
| 领域模块布局 | 21 款接入 GameMatchLayout；区域携带 board/actions/secondary 与优先级，复杂地图及 Acquire 比例使用受控 preserve 变体 |
| 可视高度与键盘 | GameViewport 统一 VisualViewport/window，高度随键盘调整，正常缩放之外不干预用户 pinch zoom |
| 轮末/终局 | 使用 GameFinalResult；Love Letter 与 6 nimmt 的轮末也接入公共结算框架 |
| 回放 | 19 款已有独立回放统一 GameReplayFrame/Controls，保留真实快照选择、首末边界、折叠、加载重试及领域内容 |
| 历史详情 | DaVinci/Fugitive 保留原有详情入口，不新增虚假回放路由 |
| 圆形内容 | GameCircleContent 只允许短值/图标，长值与标签置外；头像等宽高、不被 flex 拉伸；Catan 概率点移到数字圆片外 |
| 主题资源状态 | 既有 loading/资源状态使用本游戏主题与标识；历史和回放加载/错误有真实重试 |
| 静态呈现配置 | 原主题与 Hero 外观注册；21 款房间/个人/玩法元数据及 93 个章节注册，纯字符串章节从中央配置复用 |
| 清理 | 删除 15 个无引用 loading 样式/旧 PC 房间 wrapper；图片、字体、主题 CSS 保留，删除记录在 game-ui-cleanup.json |

`GameMatchLayout.preserve` 是受控领域布局策略，不意味着任意整页滚动。布局仍须使用具名模块、满足窗口边界并保证行动可达。高度预算和各游戏处理见 [game-layout-budgets.md](game-layout-budgets.md)。

## 真实阶段与回放数据

后端 `cmd/game-ui-fixtures -all-states` 直接使用正式插件、合法命令和自动化，采集 21 款 / 86 个阶段视图。覆盖起始放置、选秀、合并选择/结算、弃牌/强盗/免费道路、轮末、取行/取环和终局。长名字仅变更展示元数据，不修改骰子、规则或计分。

回放布局使用同一插件的 BuildReplaySnapshot / ProjectHistory 输出；预览为阶段抽样，不宣称是完整生产命令历史。War Chest 使用其全知 HistoryProjection。空数组规范化修复 nil slices 造成的回放崩溃。

```bash
# 在 game-platform 中生成阶段视图
env -u GOROOT go run ./cmd/game-ui-fixtures -all-states -out /tmp/game-ui-states.json

# 在 game-frontend 中运行检查
pnpm lint
pnpm test
pnpm build
pnpm test:e2e e2e/game-all-states.spec.ts
pnpm test:e2e e2e/game-replay-contract.spec.ts
pnpm test:e2e e2e/game-viewport-resilience.spec.ts
pnpm test:e2e e2e/game-theme-contract.spec.ts
```

## 检查范围

- 149 个测试文件 / 593 项单元与领域测试。
- 公共页及准备房 51 项双端/断点/大屏检查。
- 21 款 / 86 个真实视图在 320×568 和 1440×900 的逐阶段窗口与关键行动检查。
- 19 款独立回放的 38 项双端首末、前后跳转、固定控制条与滚动检查。
- 21 款文字放大/键盘 63 项，长名字/房间身份 21 项。键盘通过真实 VisualViewport API 事件模拟，不冒充实体设备 OS 测试。
- 24 项原主题、Acquire 卡片和独有座位检查；loading、圆形、头像、滚动与原生弹窗专项 3 项。
- TypeScript/Vite/PWA 构建、生产像素、文档链接和 diff 格式检查。

原始日志、结果与手机/PC 对照截图在工作区 `.artifacts/game-ui-final/`。本轮完成的是上述明确检查范围；生产环境旅程和实体设备 OS 测试不在本次本地 UI 治理中。
