# Yahtzee! · 好运骰桌

Gamebus 的经典 1–4 人游戏，支持单人挑战、好友 / AI 同桌、十三项计分、上区奖励、重复五同与 Joker、结算和公开回放。

`api / model / hooks` 适配平台房间和权威会话；`components` 提供准确骰子、计分卡及主题；`pages` 编排公共页面和双端对局。前端不裁决骰子或分数。

开发预览：`/__dev/game?game=yahtzee&scene=lobby&controls=0`。对局 fixture 为 `play`、`roll`、`result`，只读；真实交互需启动相邻后端 `cmd/yahtzee-preview`，仅监听本机 18194 端口。

```bash
pnpm lint
pnpm test
pnpm build
pnpm test:e2e yahtzee-responsive.spec.ts yahtzee-live.spec.ts
```

详见 [双端适配](../../../docs/yahtzee-ui-adaptation.md)。
