# Yahtzee! · 好运骰桌

Gamebus 的经典 1–4 人游戏，支持单人挑战、好友 / AI 同桌、十三项计分、上区奖励、重复五同与 Joker、结算和公开回放。

`api / model / hooks` 适配平台房间和权威会话；`components` 提供准确骰子、计分卡及主题；`pages` 编排公共页面和双端对局。前端不裁决骰子或分数。

当前 UI 使用用户指定的 **方案 B · 轻快卡片**：暖白背景、紫色玩家/选分界面与珊瑚确认按钮。`PlayerRail` 负责人数布局、横滑和当前行动者定位，`ScoreOptions` 是唯一选分滚动容器，`MatchActions` 提供固定的预览/掷骰/确认区域。公共页面、准备房、loading、弹窗、结算和回放仍复用平台框架；当前主题来源及短屏预算见适配文档。

开发预览：`/__dev/game?game=yahtzee&scene=lobby&controls=0`。对局 fixture 为 `play`、`roll`、`result`，只读；真实交互需启动相邻后端 `cmd/yahtzee-preview`，仅监听本机 18194 端口。

```bash
pnpm lint
pnpm test
pnpm build
pnpm test:e2e yahtzee-responsive.spec.ts yahtzee-live.spec.ts
REGRESSION_FRONTEND_URL=http://127.0.0.1:4293 PLAYWRIGHT_PRODUCTION=1 pnpm test:e2e yahtzee-scheme-b.spec.ts
```

详见 [双端适配](../../../docs/yahtzee-ui-adaptation.md)。
