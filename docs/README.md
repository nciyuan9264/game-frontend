# Gamebus UI 规范入口

这套文档用于 AI 和开发者新增、维护游戏。主规范定义目标规则；组件清单明确现有底座和待补齐能力；验收清单定义完成证据。现有游戏需要按清单逐步迁移，文档存在不代表所有页面已经合规。

| 文档 | 职责 |
| --- | --- |
| [仓库 AGENTS.md](../AGENTS.md) | AI 开工入口与不可绕过的工作规则 |
| [游戏 UI 主规范](game-ui-contract.md) | 页面结构、PC/Mobile 几何、对局视口、文案、视觉、交互和无障碍 |
| [组件复用与配置契约](game-ui-components.md) | 哪些必须复用、哪些需要抽取、配置与业务边界、迁移状态 |
| [开发验收清单](game-ui-checklist.md) | 高度预算、测量、状态覆盖、真实交互与生产构建检查 |
| [公共 UI 建设记录](game-ui-construction.md) | 已实现 API、21 款接入范围、回归证据与剩余迁移项 |
| [双端页面模板建设](game-ui-stage2.md) | 第二阶段公共页、房间卡、准备房和类型化动作的实际入口与验证 |
| [当前完成记录](game-ui-complete.md) | 最终实现、原主题/Acquire 保留约束、完整检查范围 |
| [高度预算](game-layout-budgets.md) | 21 款领域布局、三档高度与滚动归属 |
| [移动布局参考](mobile-layout-system.md) | 当前移动 token、公共页滚动归属与开发预览入口 |

## 优先级

用户最新要求 → 游戏 UI 主规范 → 组件契约与验收清单 → 移动布局参考 → 游戏适配说明 → 历史治理计划。

历史 `.trae/documents/` 中的“现状”“拟修改”以及 8px/18px 旧结算间距不能自动作为新实现要求。新规范与当前代码的差距在组件清单和验收清单登记，实施时逐项补齐。

## 游戏适配说明

- [Catan](catan-ui-adaptation.md)
- [Carcassonne](carcassonne-ui-adaptation.md)
- [7 Wonders Duel](sevenwonders-ui-adaptation.md)
- [Ticket to Ride](tickettoride-ui-adaptation.md)
- [Yahtzee](yahtzee-ui-adaptation.md)

游戏适配文件记录专属主题、棋盘、布局预算与原型取舍。共享规则只维护在主规范中，避免每份适配说明生成一套不同尺寸。

工作区根目录的 `AGENTS.md` 提供跨仓库入口；`src/components/GameUI/AGENTS.md` 和 `src/features/AGENTS.md` 分别约束共享组件与游戏 feature 的职责。
