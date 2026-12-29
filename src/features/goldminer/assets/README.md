# 经典版黄金矿工 UI 素材

对应常见的单人 Flash 老版 Gold Miner：白胡子矿工、550×400 画布、顶部 Money / Goal / Time / Level。本包是英文界面，没有把标签改成中文。

## 文件

- `svg/`：从原游戏导出的矢量图。文字使用内嵌字形路径，可保持原版外观；文字本身不能直接编辑。
- `png-2x/`：由同一份 SVG 以 2 倍尺寸渲染，保持透明通道。按图片尺寸的一半显示可接近原版大小。
- `buttons/`：up 正常、over 悬停、down 按下。未包含隐藏的点击判定区域。
- `labels/`：金额、目标、倒计时、关卡、过关提示及按钮文字。
- `ui/`：金色标题、提示框、按钮底板、商店柜台和 HUD 图层。
- `backgrounds/`：金块背景、商店木纹、不同色调的矿区。
- `shop-icons/`、`game-icons/`、`characters/`：道具、金块、钻石、矿工等补充素材。
- `references/`：原 SWF 的静态帧参考。没有执行游戏逻辑，因此关卡与时间等动态字段可能显示模板默认值。
- `manifest.csv` / `manifest.json`：文件名、原始符号 ID 和图片尺寸对应表。

`next-level-base`、`submit-score-base`、`play-again-base` 是原游戏的按钮底板，需要分别配合 labels 中的 `next-level`、`submit-score`、`play-again` 文字使用。部分符号保留原始透明留白和图层边界，未裁剪。矿工与动物仅提供选定静态帧。

## 来源

- Internet Archive 存档：[Flash: Albino Blacksheep (SWF v3–5)](https://archive.org/details/swf3-5_albinoblacksheep)
- 对应文件：[gamerival/goldminer.swf](https://archive.org/download/swf3-5_albinoblacksheep/gamerival/goldminer.swf)
- 原文件 SHA-1：`1b54424d1fb98544869ef107d393c065e58cc756`
- 导出工具：[JPEXS Free Flash Decompiler](https://github.com/jindrapetrik/jpexs-decompiler)，版本 26.6.0；PNG 使用 CairoSVG 渲染。
- 另一个公开素材入口：[The Spriters Resource — Gold Miner](https://www.spriters-resource.com/browser_games/goldminer/)，搜索索引列出 Backgrounds；本包素材不取自该站。

原游戏画面注明 GameRival / eUniverse 2003 版权所有。以上是原游戏素材的整理包，未查到开放或可商用授权。

钩爪 claw-open.svg 从同版原 SWF（SHA-1 1b54424d1fb98544869ef107d393c065e58cc756）的 DefineShape 257 提取灰色填充与描边。原 sprite 292/293 使用该形状构成钩爪；绳索独立绘制，保持玩家身份可辨。

claw-left.svg / claw-right.svg 保留同一原始矢量的两瓣图层，围绕原始铰点连续收拢；接触和回收阶段使用同一素材，不更换钩爪图形。
