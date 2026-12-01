# 随机性调查局 · CASE 052

首页是一部以人物立绘和分支对话推进的扑克牌海龟汤《未拆封的预言》。开封核对 52 张牌，向 R-52 查证，操作现场副机并提交解释。可随时申请结案，对自己选择的操作作出预测。问答支持本地案情范围内的提问，含糊的问题可通过确认选项澄清。进度与笔记保存在本机的 `rib-sealed-prediction-v1`。

原三个数学实验可从「数学实验档案」（`#/archive`）进入，使用独立的旧版存档。下方的实验流程、视频与长报告说明适用于该档案。

React + TypeScript + Vite 静态应用。所有实验、R-52 规则助手和报告在浏览器本地运行，不使用账号、后端、API Key 或付费模型。

## 本地运行

需要 Node.js 22.12+（推荐 24）及 npm。

```bash
npm ci
npm run dev
```

打开终端显示的 `http://127.0.0.1:5173/Probability_theory/`。

```bash
npm test                 # 数学、状态恢复、助手与报告测试
npm run build            # TypeScript 检查与生产构建
npx playwright install chromium
npm run test:e2e          # 完整调查、取消实验、移动布局等浏览器测试
npm run preview          # 本机预览 dist 构建产物
```

依赖和页面素材均打包在本机；安装依赖后，可断网运行本地服务。不要直接双击 dist/index.html：模块和 Worker 需要 HTTP 服务。GitHub Pages 是静态资源托管，不参与实验计算。第一版不包含离线缓存 Service Worker，远程网页首次加载需要网络。

## 三个实验

- **CASE 001 / GSR**：二项分布切牌，按剩余牌数比例交错；单次和自动演示 0～12 次。Worker 批量运行 1,000 / 10,000 / 50,000 条独立轨迹，并用相同数量的 Fisher–Yates 样本作基准。图表比较平均顺序链、链数分布和原始有向相邻牌对保留率。
- **CASE 002 / Perfect Out-Shuffle**：严格 26 + 26 分堆，左堆先出。每八次完整复原；支持单牌位置追踪和操作牌序记录。
- **CASE 003 / 状态空间**：BigInt 计算 52!、2^b 和最低 226 bit 门槛。Mulberry32 + Fisher–Yates 演示种子确定性。上方 bit 选择不改变下方固定的 32 位种子演示。

### 数学定义

牌用固定原始编号 0～51 表示，界面展示 1～52；花色依次为黑桃、红桃、梅花、方块，每组 A～K。顺序链按原始编号定义，不按牌面点数定义。

对**正向 GSR**，令 pos[v] 为原始编号 v 的当前位置：

`R = 1 + #{v: pos[v+1] < pos[v]}`

这与屏幕上连续升序段不同。同色链可以被其他链隔开。例如 `1,5,2,6,3,7,4,8` 有两条顺序链；原规划例子 `1,3,5,2,4,6,7,8` 按这里的定义有三条。k 次 GSR 的链数不超过 min(52, 2^k)。

相邻保留率：原始有向相邻牌对 `(v,v+1)` 在当前牌序中仍紧邻的数量 / 51。不计反向相邻，不计首尾环接。理想均匀排列的平均链数为 26.5，平均相邻保留率为 1/52。

浏览器实验使用 `crypto.getRandomValues` 和整数拒绝采样，避免取模偏差。Fisher–Yates 在每步抽样满足独立均匀条件下均匀；有限种子演示仍受状态空间限制。批量统计接近基准不是对严格均匀性的证明。七次结论仅适用于相应 GSR 模型。

参考：[Bayer & Diaconis, 1992](https://www2.stat.duke.edu/~scs/Courses/Stat376/Papers/ConvergeRates/Shuffling/BayerDiaconis1992.pdf)。

## 证据与报告

三个案件自由进入，完成后点击「收录证据」：

1. 案件一完成一次批量实验。
2. 案件二实际完成八次外洗，验证完整复原。
3. 案件三查看 32 与 226 bit，并完成一次相同种子重放。

报告使用收录时的深拷贝快照；后续实验不改动已收录内容，点击「更新证据」才覆盖。三个案件均收录后，在最终裁决生成报告，可复制或打印保存 PDF。生成后的报告本身也被冻结，更新证据后需重新生成。

本机 LocalStorage 键：`rib-case052-v1`。不跨设备同步；无痕模式、清除站点数据会丢失进度。存储损坏会回到默认状态；存储不可用仍支持当前会话。

## GitHub Pages 发布

仓库：<https://github.com/Rnaww/Probability_theory>

1. 将代码推送到 `main`。
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 工作流运行类型检查、单元测试、构建及 Chromium 浏览器测试，通过后部署。
4. 预期地址：<https://rnaww.github.io/Probability_theory/>，以 Actions 返回的部署地址为准。

Vite `base` 为 `/Probability_theory/`，使用 Hash 路由，支持刷新案件页。仓库更名或改为其他托管路径时，调整 vite.config.ts 中的 base。PR 只运行检查，不部署。

## 视频替换

默认提供六幕程序动画，无需视频文件。首次播放可跳过；之后可在首页重播。

见 [Seedance 制作包](docs/seedance-production.md)。将剪辑好的 MP4 放到 `public/videos/intro.mp4`，重新启动开发服务或重新构建，应用将自动使用视频。视频加载失败时回退程序动画。视频默认静音，可点击开启声音；浏览器自动播放被禁用时仍可跳过。

## 代码组织

- `src/algorithms`：GSR、外洗、Fisher–Yates、随机源。
- `src/analysis`：顺序链、批量汇总、排列空间、报告文本。
- `src/workers`：批量计算，取消时终止 Worker，不收录部分结果。
- `src/state`：版本化本机状态、恢复校验、证据快照。
- `src/assistant`：JSON 知识库、问题匹配、实时解释及推荐。
- `src/components` / `src/pages`：界面、图表、动画与页面。

故事中的发牌设备与调查局均为虚构，没有真实赌场事件或随机性认证含义。
