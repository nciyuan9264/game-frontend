# Cascadia · 卡塞卡地亚之旅

经典基础版 1–4 人，支持好友、AI、单人漫游和五种动物的 A–D 计分卡。平台标识 `cascadia`，页面入口 `/game/cascadia`，协议由 pam-idl 生成。

## 代码结构

- `api/room.ts`：共享 Gamebus 房间 API 的领域适配。
- `model/`：生成协议、公开盘面 parser、目标卡说明；不计算正式分数或抽牌。
- `hooks/useCascadiaSession.ts`：复用权威会话、连接、pending 和下一局同步；Session 页接入共享恢复浮层与首次失败重连入口。
- `components/`：六角地图、栖地/动物图形与主题效果；地图相机保留于同页操作。
- `pages/`：共享公共页、准备房、对局、留白结算、历史回放。
- `styles/` / `assets/`：v1.3 深林主题和来源记录，不覆盖公共模板几何。

每手提交一个完整 `game_commit_turn`，附 `turnNumber`；重抽用 `game_refresh_wildlife`，准备房计分卡用 `game_configure`。自然标记、合法落点、库存、AI 与评分由后端 `internal/plugins/cascadia` 决定。选点和旋转只改变本地预览，收到新的市场或轮次后清除过期选择。

## 本机验证

后端 `cmd/cascadia-preview` 仅监听 localhost:18204。前端开发预览：

`/__dev/game?game=cascadia&scene=ui-play&controls=0&engine=ws://127.0.0.1:18204/ws`

正式路由的测试通过 `e2e/helpers/cascadia.ts` 提供 HTTP 固定响应并连接真实 WS 引擎。`cascadia-live.spec.ts` 完成 80 手/终局/下一局/回放，`cascadia-production.spec.ts` 验证生产产物的稳定几何与短屏条件，`cascadia-nature.spec.ts` 验证真实自然标记获取、跨组选择和重抽。不能将此结果描述为生产 HTTP/RDS 已验收。

布局预算、Acquire 对照和素材取舍见 [UI 适配](../../../docs/cascadia-ui-adaptation.md)。
