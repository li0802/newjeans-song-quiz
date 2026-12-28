# ![NewJeans 听歌猜歌](docs/readme/banner.png)

<p align="center">
  <strong>只听 2 秒，你能分清《Ditto》和《OMG》吗？</strong><br>
  <a href="https://github.com/li0802/newjeans-song-quiz/raw/refs/heads/main/NewJeans-21Songs.zip">💿 下载抖音小站游戏包</a>　·　<a href="release/NewJeans-cover.png">🩷 查看竖版封面</a>
</p>

**NewJeans 听歌猜歌**是一款为抖音小站制作的竖屏四选一小游戏。点一下粉色播放键，听一段旋律，再从四个歌名里选出答案。

![第 3 题播放 6 秒，选中 Cool With You 后揭晓 Get Up 专辑封面并获得 100 分。第 4 题恢复五人图，片段缩短到 4 秒。](docs/readme/steps.png)

猜歌时，唱片套上只有五人图。选完答案，无论对错，都会显示**当前版本的专辑封面**，下方标着年份和版本。下一首响起，五人图就回来了。

## 💿 一局 10 题，越听越短

| 第 1～3 题 | 第 4～7 题 | 第 8～10 题 |
| :---: | :---: | :---: |
| 🩵 **6 秒** | 💜 **4 秒** | 🩷 **2 秒** |

- **没听清？** 点唱片或波形就能暂停、继续或重听。重听不扣分。
- **想拿满分？** 答对得 100 分，连续答对时，每题比上一题多 10 分，单题最高 150 分。答错会中断连击，十题全对能拿 **1,350 分**。
- **刚才那首叫什么？** 在全屏结算页用左右箭头切换歌曲，点中间的歌名回听。在推荐流里，先点「回听本局歌单」就能进入全屏。

在抖音推荐流里就能开始答题。中途点「全屏猜歌」，题目、分数和连击都会保留。结算后点「再来一局」，挑战自己的最高分。

## 🎧 这张歌单有 21 首

这里有 **39 个录音版本、159 个试听片段和 13 张封面**。连续玩两局，20 道题的答案不重样。熟悉的旋律再出现时，你会听到另一个片段，也可能遇到混音或伴奏。

<details>
<summary><strong>🩵 展开完整歌单</strong></summary>

| 分组 | 歌名 |
| --- | --- |
| New Jeans | Attention · Hype Boy · Cookie · Hurt |
| OMG | Ditto · OMG |
| Get Up | New Jeans · Super Shy · ETA · Cool With You · Get Up · ASAP |
| How Sweet | How Sweet · Bubble Gum |
| Supernatural | Supernatural · Right Now |
| 单曲与合作 | Zero · Be Who You Are (Real Magic) · GODS |
| 影视原声 | Beautiful Restriction · Our Night is more beautiful than your Day |

混音和伴奏也按原歌名答题。比如听到《Zero》的 J.I.D 混音版，选 **Zero** 就对了。遇到 **Our Night**，它是《Our Night is more beautiful than your Day》的简写。

</details>

## 🛠️ 本地试玩与打包

<details>
<summary><strong>展开完整工程的运行步骤</strong></summary>

仓库已包含试听片段、字体和封面。直接试玩时无需准备完整歌曲。手动上传到抖音小站时，使用页面顶部的 **NewJeans-21Songs.zip** 游戏包。

开发环境为 Node.js 24、npm 11 和抖音小站 CLI 1.3.1。

**克隆仓库、安装依赖并运行测试**

```sh
git clone https://github.com/li0802/newjeans-song-quiz.git
cd newjeans-song-quiz
npm ci
npm test
```

**检查工程，打开本地模拟器**

```sh
douyin-interact-bridge-cli check ./mobile
douyin-interact-bridge-cli preview ./mobile
```

**生成抖音小站互动内容包**

```sh
douyin-interact-bridge-cli pack ./mobile --out ./NewJeans-quiz.zip
```

如果想改出题顺序或计分规则，可以从 `mobile/quiz.js` 开始。唱片、封面和答题反馈在 `mobile/board.js`，推荐流和全屏详情页分别在 `mobile/scenes/feed.js` 与 `mobile/scenes/detail.js`。

如需重新制作音频片段，将环境变量 `NJ_MUSIC_DIR` 指向本地专辑目录，再执行 `npm run audio`。此步骤需要 Python、FFmpeg 和与 `tools/prepare_audio.py` 曲目表匹配的 FLAC 源文件。仓库不含完整歌曲。

当前版本通过了 34 项自动测试，其中包括连续 5,000 局的去重测试。模拟器还跑通了 192 步触控操作。真机音频、振动和跨设备云存档尚未实测。

</details>

---

<p align="center"><strong>🩷 10 / 10　「全对！满分耳朵」</strong></p>

本项目为非官方粉丝作品。公开分发游戏或复用音乐、专辑封面和角色图前，请确认相应素材的使用授权。
