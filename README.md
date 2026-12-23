# ⛷️ dsh-ski-pet — 雪宝小双板 (Standalone Alpine Skiing Desktop Pet for DeepSeek Harness)

![dsh-ski-pet preview](screenshots/preview.png)

A **100% standalone**, zero-dependency Q-version alpine skiing desktop pet plugin (**雪宝小双板**) for **DeepSeek Harness (`dsh`)**. No other pet plugin is required — install it directly and get **19 full 24-keyframe zero-ghosting VP9-Alpha (`640×360`) transparent animations**, uphill lift rides, aerial tricks, a 3-part sleep cycle, and 36 randomized **「滑雪碎碎念」** ski-chatter bubbles.

一款**完全独立、零前置依赖**的 DeepSeek Harness (`dsh`) Q 版双板滑雪桌宠插件：**无需安装其他桌宠插件**，直接安装即可在页面上常驻「雪宝小双板」，内置 **19 支零重影 640×360 VP9-Alpha 透明动画**（犁式/平行/卡宾、急停喷雪刹车、魔毯/吊椅/T型拖牵上山、自由式空中特技、三段式睡觉循环）与 36 条双板滑雪碎碎念气泡，与其他桌宠插件互不冲突。

---

## Install / 安装

### Option 1: In DSH Plugin Market (`dsh-market`) / 插件市场一键安装（上架后推荐）

Open **Plugins → Plugin Market** in DeepSeek Harness, search **`dsh-ski-pet`**, and click **Install**.

### Option 2: Command Line (GitHub) / 命令行直接安装

```bash
dsh plugin --profile web add "github:Daoguang-Polimi/dsh-ski-pet#main"
```

### Option 3: Command Line (npm, after publish) / 通过 npm 安装

```bash
dsh plugin --profile web add dsh-ski-pet
```

重启 `dsh web` 或 DSH 桌面端即可生效：
- **左键点击**：随机触发互动动作与滑雪碎碎念气泡（睡觉状态下点击会唤醒起立）
- **左键拖拽**：自由移动桌宠位置（自动记忆）
- **右键点击**：打开悬浮菜单，自由切换 19 支动作、开关碎碎念、缩放大小（75%–150%）或隐藏/召唤

---

## 19 Included VP9-Alpha Animations / 内置 19 支透明动画

| Category / 分类 | Animations / 动画 | Count |
| :--- | :--- | :-: |
| **Idle / 待机** | `待机-持杖呼吸`, `待机-原地颠板热身` | 2 |
| **S-Turns / 滑行** | `移动-犁式慢滑`, `移动-平行连续回转`, `移动-卡宾刻滑` | 3 |
| **Turns & Stop / 转向与急停** | `转向-原地碎步换向`, `转向-原地轻跳换向`, `技术-急停喷雪刹车` | 3 |
| **Uphill Lifts / 上山缆车** | `上山-乘坐魔毯`, `上山-坐上吊椅`（自动衔接吊椅索道）, `上山-乘坐吊椅索道`, `上山-T型拖牵` | 4 |
| **Aerial Tricks / 空中特技** | `特技-空中抓板`, `特技-空中360转体`, `特技-后空翻` | 3 |
| **Safety / 安全保护** | `保护-侧身安全摔倒` | 1 |
| **Sleep Cycle / 三段式睡觉** | `睡觉-入睡摘镜抱杖`, `睡觉-循环打呼吹泡`, `睡觉-醒来推镜起立` | 3 |

---

## Architecture / 插件架构

- **Host (`src/index.js`)**: Registers its own isolated HTTP route prefix `/dsh-ski-pet` on `ctx.webServer` to serve `manifest.json` and the 19 VP9-Alpha `.webm` animations with immutable caching.
- **Client (`lib/client.js`)**: Pure browser DOM floating overlay registered via `window.__ModuleLoader__.load({ id: "dsh-ski-pet", ... })`, using isolated DOM IDs (`#dsh-ski-pet-root`) and `localStorage` keys (`dsh-ski-pet:state:v1`), with zero dependency on `dsh-pet` or external runtime packages.

## License

Released under the [MIT License](LICENSE).
