# Gamebus 背景音乐

本次选曲遵循用户最新方向：尽量欢快、无歌词，每个游戏独立曲目。作者曲目库的乐器字段排除了 Choir / Voice / Vocal / Singer；所选曲目的情绪标签没有 Dark / Somber / Eerie / Aggressive / Intense。御神乐棋保留柔和东方编制，其余以明亮、跳跃或轻快的音乐为主。

## 接入与产品行为

- `GameAudio` 挂载唯一的全局 `GameMusic`，现有操作音效保留独立播放通道。
- 只加载当前注册游戏的曲目；同款游戏在大厅、玩法、准备房、对局与回放之间连续播放。切换游戏时淡出旧曲、淡入新曲；退出游戏路由停止。
- 默认音乐开启、音量 25%，等待用户首次交互后播放；浏览器拒绝自动播放时保留可点击的播放入口。
- 用户开关和音量保存到浏览器；标签页通过带过期时间的播放所有权避免重叠，后台暂停，返回时恢复。
- 共享品牌顶栏提供“音乐设置”。局内顶栏在空间允许时提供同一入口；窄屏能力槽位较多时，音乐入口放在已有玩法/信息弹窗的标题栏；容量由游戏静态配置决定，不因当前玩家或计时切换。
- 音乐面板使用 `ResponsiveDialog`，提供播放/暂停、音量、曲目和可访问的作者署名与许可证链接。

## 几何与高度预算

音乐图标固定 44×44px，播放、暂停、加载与音量变化只更新图标或面板内容。公共与局内顶栏沿用 Mobile 57px / PC 72px，不增加顶栏行；Compact 保留游戏核心行动，拥挤的音乐入口通过现有信息弹窗访问。音乐面板由共享弹窗处理独立滚动与固定行动，棋盘和主要行动不参与其高度分配。大屏沿用既有 1700×1000px 聚焦边界。

## 曲目

当前发布基线有 24 款注册游戏。方舟动物园的配乐一并准备，待该游戏注册后自动接入；本次不发布新的游戏或后端。

| 游戏 ID | 独立曲目 / 作者页面 | 风格 |
| --- | --- | --- |
| `arknova` | [Carefree](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400037) | 轻盈木琴与尤克里里 |
| `cascadia` | [Morning](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2300003) | 明亮的自然原声 |
| `hunao` | [Meatball Parade](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500014) | 俏皮铜管竞速 |
| `goldminer` | [Bit Quest](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500073) | 轻快 8-bit 冒险 |
| `yahtzee` | [Bossa Antigua](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700069) | 悠闲明亮的巴萨诺瓦 |
| `sevenwonders` | [Royal Coupling](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900054) | 明亮的文明管弦乐 |
| `carcassonne` | [Village Consort](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700007) | 轻快中世纪田园 |
| `catan` | [Island Meet and Greet](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2000004) | 欢快海岛钢鼓 |
| `azul` | [BossaBossa](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600055) | 温暖的吉他爵士 |
| `acquire` | [Backbay Lounge](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700068) | 明亮都市爵士 |
| `davinci` | [Marty Gots a Plan](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500015) | 俏皮推理弦乐 |
| `splendor` | [Master of the Feast](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400019) | 欢快文艺复兴民谣 |
| `yinsh` | [Dreamy Flashback](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100532) | 轻盈拨弦与钟铃 |
| `othello` | [Plucky Daisy](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100110) | 活泼独奏钢琴 |
| `hex` | [Almost New](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1800008) | 明亮钢琴与低音 |
| `quoridor` | [Enchanted Journey](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100799) | 明亮而克制的竖琴 |
| `onitama` | [Ishikari Lore](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100192) | 柔和的筝与长笛 |
| `hive` | [Rainbows](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600063) | 自然、明亮的木琴 |
| `warchest` | [Industrious Ferret](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700067) | 轻快的战术拨弦 |
| `forsale` | [Local Forecast - Slower](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1300011) | 轻松拍卖所爵士 |
| `loveletter` | [Crinoline Dreams](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700073) | 温暖的室内乐 |
| `sixnimmt` | [Olde Timey](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100126) | 俏皮拉格泰姆钢琴 |
| `cantstop` | [Life of Riley](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400054) | 轻松登山原声 |
| `fugitive` | [Covert Affair](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100795) | 轻巧的追逃爵士 |
| `tickettoride` | [On My Way](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600062) | 明亮的旅行编制 |

## 来源与音频处理

全部音乐由 Kevin MacLeod 发布，作者 [曲目库](https://incompetech.com/music/royalty-free/music.html) 与 [曲目元数据](https://incompetech.com/music/royalty-free/pieces.json) 明确提供 CC BY 4.0 许可及原文件 URL。实际文件从这些作者 URL 下载；来源文件与发布文件的 SHA-256、时长、音量处理及具体许可证记录在 `public/game-music/manifest.json`。

音量处理目标为平均 -22 dBFS，编码前峰值上限 -3 dBFS；增加 0.25 秒淡入和 0.75 秒淡出，输出 44.1kHz、双声道、128kbps MP3。该处理采用 RMS/峰值测量，未将其描述为 LUFS 测量。版本化的 `*-v1.mp3` 文件名保留旧资源，后续更换曲目或处理参数时须增加版本。

[CC BY 4.0 官方说明](https://creativecommons.org/licenses/by/4.0/deed.en) 允许商业使用和编辑，要求适当署名、许可证链接及修改说明。播放器面板展示曲目、作者、来源、许可证及处理说明；静态资源目录另有 `SOURCES.md`。

## 验证与发布

验证覆盖注册表全部曲目的真实浏览器解码与控制、同款切页、切换游戏、静音保存、失败重试、多标签页与共享布局。Acquire、Azul、Onitama 在同一页面比较打开音乐面板及暂停前后的棋盘和主要行动 DOMRect，差值要求不超过 1px。既有 Yahtzee / Can’t Stop 音效回归将音乐媒体通道与操作音效通道分别计数。

发布状态与具体验证结果由本次发布回执记录；本文件不替代上线验证。
