# CASE 052 · Seedance 视频制作包

首版网页已经包含可跳过的程序动画。以下用于之后制作约 36 秒的正式开场；尚未生成任何 Seedance 视频或音频。

## 工作方式

在你使用的 Seedance 网页中，分六次生成镜头，不要求模型生成准确文字、公式或特定牌面编号。统一横屏 16:9、1080p、24 或 30 fps（按平台可用选项），约 6 秒一镜。选用支持的图生视频方式可增强镜头之间的一致性。若平台只支持其他时长，剪辑到目标时长。

将下方「统一风格」与各镜头提示词合并粘贴。生成后保留原始无字幕素材，在剪辑软件中加入旁白、音乐、字幕、公式与案件编号。音乐和配音使用你有权使用的素材；本项目不要求付费服务。

**统一风格：** Cinematic scientific mystery, restrained near-black and deep navy investigation room, mint-cyan light with subtle lavender accents, realistic ivory playing cards, elegant macro photography, precise physical motion, soft volumetric light, high contrast, subtle film grain, 16:9, slow controlled camera movement. No readable text, no logos, no watermarks, no generated equations. Maintain the same deck and table across shots. Keep central safe areas for later titles.

## 六个镜头

### 01 · 00:00–00:06 / 一副普通的牌

**提示词：** A single ordinary deck of ivory playing cards rests on a dark matte investigation table. A narrow mint-white overhead light slowly reveals the deck. Slow macro dolly inward. A few cards gently lift a few centimeters and rotate, plausible thickness and clean shapes, calm suspense, no hands, no readable text. Keep the deck centered and leave lower third clear.

**旁白：**「你刚刚洗完的这副牌，它的排列，可能是人类历史上第一次出现。」

**后期：** 小字 EXHIBIT A / 52 CARDS。低频环境声、轻微纸牌摩擦声。

### 02 · 00:06–00:12 / 排列空间

**提示词：** Continue from the same ivory playing cards. The cards expand into countless parallel rows extending into a dark cosmic space, suggesting an enormous mathematical possibility space. Slow camera flight through the rows. Subtle cyan and lavender trails, distinct card silhouettes, no equations or numbers. Leave central negative space for a formula overlay.

**旁白：**「52 张牌，拥有超过十的六十七次方种不同排列。」

**后期公式：** `52! ≈ 8.0658 × 10⁶⁷`。公式直接使用剪辑软件文字图层，不使用模型画面里的字符。

### 03 · 00:12–00:18 / 普通交错

**提示词：** Top-down close-up on the same dark table. Two uneven packets of playing cards interleave imperfectly, small groups fall from alternating sides, preserving the internal order of each packet. Mechanical overhead visualization without hands, distinct mint and lavender edge markings on the two packets. Slow precise movement, physical card thickness, clean silhouettes. No text or numerals.

**旁白：**「但是，洗牌多少次，才能接近随机？」

**后期：** 字幕「看起来乱了，就足够了吗？」。此镜头仅是氛围示意，准确的 GSR 操作由网页承担。

### 04 · 00:18–00:24 / 完美循环

**提示词：** Two exactly equal packets of ivory playing cards on the same dark investigation table, perfectly interleaving one card from each side with geometric precision. The cards form a graceful circular ribbon of mint light, camera slowly pulls back. Suggest a deterministic repeating cycle, then a neat deck. No generated numbers or text. Leave upper right clear for a cycle counter.

**旁白：**「有一种完美洗牌，连续八次，竟然回到原点。」

**后期：** 叠加 1→8 计数与「Perfect Out-Shuffle」。不要把模型生成的动作当作八次复原的数学证据；可从网页录制真实动画替换这一镜。

### 05 · 00:24–00:30 / 计算机边界

**提示词：** Playing cards dissolve into abstract luminous binary-like particles and enter a dark microchip. A small compact cluster of mint light faces an enormous lavender field stretching into darkness. Smooth camera push, scientific visualization of radically different capacities. No legible digits, no text or formulas. Leave left and right regions clear for labels.

**旁白：**「那么，计算机生成的随机数，真的足够吗？」

**后期：** 分别添加 `32 bit / 2³²` 和 `226 bit / 2²²⁶`，以及小字「容量足够 ≠ 均匀生成」。

### 06 · 00:30–00:36 / 调查启动

**提示词：** Return to the dark investigation table. A minimal unmarked dark case folder slides into the center under a narrow mint spotlight, a single ace silhouette beside it. Slow final dolly toward the blank folder, subtle red status light activates. Calm cinematic ending, composition with generous dark negative space in the center for later title cards. No text, no logo.

**旁白：**「现在，调查开始。」

**后期标题：**

```
随机性调查局
RANDOMNESS INVESTIGATION BUREAU
CASE 052
WHO MANIPULATED THE DECK?
```

## 剪辑与交付

- 镜头间使用短切或约 6～10 帧叠化，避免过多炫光。
- 背景音乐低于旁白；关键纸牌声点到为止。无旁白时也应能通过字幕理解。
- 字幕放在画面下方安全区，避免遮挡牌与公式；校对 52!、指数 67、32、226 和外洗名称。
- 导出 MP4，H.264 视频 + AAC 音频，1080p，建议约 8～12 Mbps；控制仓库单文件体积，避免接近 GitHub 的 100 MiB 限制。
- 将成片命名为 `intro.mp4`，放入 `public/videos/`，然后重新构建部署。
- 测试首次访问、跳过、重播、声音开关和播放结束进入主页。页面会记住已观看状态；再次播放使用首页「观看案件序章」。

六条旁白合计约 130 个汉字，按实际录音调整镜头长度；不需要强行把整段讲解塞进开场。
