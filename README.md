# ⛷️ dsh-ski-pet — 雪宝小双板 (Alpine Skiing Desktop Pet for DeepSeek Harness)

![dsh-ski-pet preview](screenshots/preview.png)

A Q-version (chibi) alpine skiing desktop pet plugin (**雪宝小双板**) for **DeepSeek Harness (`dsh`)** & [`PC2005-cloud/dsh-pet`](https://github.com/PC2005-cloud/dsh-pet), featuring **19 full 24-keyframe zero-ghosting VP9-Alpha (`640×360`) transparent animations**, uphill lift rides, aerial tricks, 3-part sleep cycle, and 36 randomized **「滑雪碎碎念」** ski-chatter bubbles.

专为 **DeepSeek Harness (`dsh`)** 与 [`dsh-pet`](https://github.com/PC2005-cloud/dsh-pet) 打造的 Q 版双板滑雪桌宠插件：内置 **19 支零重影 640×360 VP9-Alpha 透明动画**（涵盖犁式/平行/卡宾、急停喷雪刹车、魔毯/吊椅/T型拖牵上山、自由式空中特技与三段式睡觉循环）及 36 条双板滑雪碎碎念气泡。

---

## Install / 安装

> **Prerequisite / 前置依赖**：请先安装桌宠宿主插件 `dsh-pet`（`dsh plugin --profile web add dsh-pet`）。

### Option 1: Install directly from GitHub / 从 GitHub 一键安装

```bash
dsh plugin --profile web add "github:Daoguang-Polimi/dsh-ski-pet#main"
```

### Option 2: Install from npm (after `npm publish`) / 通过 npm 安装

```bash
dsh plugin --profile web add dsh-ski-pet
```

重启 `dsh web` 或 DSH 桌面端后，插件会自动将 `ski-config.jsonc`、`ski-tips.json` 与全部 19 支透明 `.webm` 动画同步到 `$DSH_HOME/dsh-pet/pet/`。在「桌宠设置 → 宠物种类」中选择 **`ski`（雪宝小双板）** 即可启用。

如需手动同步素材，也可运行：

```bash
npm run sync
```

---

## 19 Included VP9-Alpha Animations / 内置 19 支透明动画

| Category / 分类 | Animations / 动画文件 | Count |
| :--- | :--- | :-: |
| **Idle / 待机** | `待机-持杖呼吸`, `待机-原地颠板热身` | 2 |
| **S-Turns / 滑行** | `移动-犁式慢滑`, `移动-平行连续回转`, `移动-卡宾刻滑` | 3 |
| **Turns & Stop / 转向与急停** | `转向-原地碎步换向`, `转向-原地轻跳换向`, `技术-急停喷雪刹车` | 3 |
| **Uphill Lifts / 上山缆车** | `上山-乘坐魔毯`, `上山-坐上吊椅`, `上山-乘坐吊椅索道`, `上山-T型拖牵` | 4 |
| **Aerial Tricks / 空中特技** | `特技-空中抓板`, `特技-空中360转体`, `特技-后空翻` | 3 |
| **Safety / 安全保护** | `保护-侧身安全摔倒` | 1 |
| **Sleep Cycle / 三段式睡觉** | `睡觉-入睡摘镜抱杖`, `睡觉-循环打呼吹泡`, `睡觉-醒来推镜起立` | 3 |

---

## Credits & License

- Compatible with [`PC2005-cloud/dsh-pet`](https://github.com/PC2005-cloud/dsh-pet) (MIT License) Pet Pack format.
- Released under the [MIT License](LICENSE).
