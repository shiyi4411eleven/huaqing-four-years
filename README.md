# 大学模拟器 · 华清四年（Huaqing Four Years）

> **「九月拖着行李跨过梧桐南校门，这一程由你落笔。」**  
> 一款高自由度 **纯 2D 手绘赛璐璐视觉小说 × 校园人生策略模拟游戏**——四学年八学期、五阶段循环、**28 种独立结局**（含唯一隐藏真结局 `NO.00` 三条完整破局路径）、**四轨独立毕业结算**、**EP.04 48 小时连续时间轴调度**、**大一/大四实景证据核验听证**与 **178 张独立原创美术 + 5 首原创场景原声**。

[![Web 在线即玩](https://img.shields.io/badge/在线即玩-GitHub%20Pages-f59e0b?style=for-the-badge)](https://shiyi4411eleven.github.io/huaqing-four-years/)
[![下载安装包](https://img.shields.io/badge/Windows%20%2F%20Android-Releases-38bdf8?style=for-the-badge)](https://github.com/shiyi4411eleven/huaqing-four-years/releases)
[![爱发电支持作者](https://img.shields.io/badge/爱发电-支持作者-946ce6?style=for-the-badge)](https://ifdian.net/a/shiyi4411eleven)
[![开源协议](https://img.shields.io/badge/License-非商业署名开源-10b981?style=for-the-badge)](./LICENSE)

---

## 快速开始：多平台免费游玩与安装

| 平台 | 获取方式 | 特点 |
| :--- | :--- | :--- |
| **网页在线版（手机 / 电脑 / 平板）** | 直接打开 [**在线游戏页**](https://shiyi4411eleven.github.io/huaqing-four-years/) | 点开即玩，支持添加到手机主屏幕（PWA 离线缓存） |
| **Windows 电脑版（安装包 / 绿色便携版）** | 前往 [**GitHub Releases**](https://github.com/shiyi4411eleven/huaqing-four-years/releases) 下载 `Setup.exe` 或 `Portable.exe` | 100% 本地离线运行，自带 9:16 电影视窗与全部高清 WebP 原画及 MP3 配乐 |
| **Android 安卓手机版（`.apk`）** | 前往 [**GitHub Releases**](https://github.com/shiyi4411eleven/huaqing-four-years/releases) 下载 `.apk` 直接安装 | 原生竖屏沉浸体验，全量资源内置离线畅玩 |
| **全故事线交互思维导图** | 打开 [**在线思维导图**](https://shiyi4411eleven.github.io/huaqing-four-years/huaqing_story_mindmap.html) | 112 节点 / 28 结局 / 3 条 `NO.00` 破局路径一键检索（支持离线查看与 PNG 导出） |

---

## 核心特色

- **纯 2D 赛璐璐美术 × 原创架空校园**
  - 原创高校「华清大学」、男生宿舍「梧桐 0 号楼 404（上床下桌）」、现代滨水「星澜剧场」、「南苑剧场」与「红砖银杏老街」；
  - 全量 **178 张独立不重复纯 2D 原画**（60 实景 + 60 锁脸名场面 CG + 28 款典藏结局海报 + 5 款人物海报 + 18 张全透明差分立绘 + 7 张精裁头像）+ **5 首随场景自动切换的原创配乐**，已全量本地打包为轻量 WebP/MP3，零外部图床依赖；
  - 内置「完整电影 / 轻量流畅 / 省电静态」三档画质与动效切换，兼顾高帧演出与低配设备流畅体验。
- **硬核叙事策略 × 真实取舍**
  - **28 种独立结局（`NO.00–NO.27`）**：覆盖隐藏破晓、黑金传世、五位女主专属挚爱、独行巅峰（学术/创业/技术极客）、电竞/网文/斜杠/深造/松弛慢拍等多元人生，明确主张「结局稀有度不代表人生价值」；
  - **四轨独立毕业结算**：人生典藏海报（轨道 A）、独立职业与创业六态（轨道 B）、五女主伴侣/知己/和平分手终态（轨道 C）、暗线跨部门追踪简报（轨道 D）互不吞并；
  - **大一证据配对听证 × 大二 48 小时连续调度 × 大四四轮实景质询**：拒绝剧透提示与数值盲赌，支持时间树任意节点回溯重走支线而不覆盖原结局。
- **高标准自动化工程验证**
  - 内置 **21 项自动化单元测试**（含 **28/28 初始存档确定性通关**、**3/3 `NO.00` 隐藏路线 E2E**、**81/81 创业组合穷举**、**10,000 局蒙特卡洛 0 异常**）与 **9 类真实玩家画像平衡审计器**。

---

## 本地开发与自行构建

环境要求：Node.js 20+（推荐 22）

```bash
# 1. 克隆仓库
git clone https://github.com/shiyi4411eleven/huaqing-four-years.git
cd huaqing-four-years

# 2. 安装依赖（仅跑网页端开发/测试可跳过 Electron 二进制）
ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm install

# 3. 本地开发热更新
npm run dev

# 4. 运行全套 21 项自动化单元测试 & 9 类玩家平衡审计
npm run test
npm run test:balance

# 5. 重建离线故事思维导图 & 隐私合规自检 & 生产构建
npm run build:mindmap
npm run verify:privacy
npm run build
```

### 打包 Windows / Android 安装包

- **自动发布（推荐）**：向仓库推送版本标签（例如 `git tag v27.2.0 && git push origin v27.2.0`），GitHub Actions 将自动并行构建 **Windows 安装包 `.exe`、Windows 便携版 `.exe`、Android `.apk` 与 Web 离线包 `.zip`** 并发布至 Releases。
- **本地构建 Windows 版**：在 Windows 环境执行 `npm install && npm run electron:build:win`，产物输出至 `release/`。
- **本地构建 Android 版**：需本机安装 JDK 17 与 Android SDK，执行 `npm run build && npx cap add android && npx cap sync android`，再于 `android/` 目录运行 `./gradlew assembleRelease`。

---

## 开源许可与署名要求

本项目由 **拾一 (`shiyi4411eleven`)** 原创制作并开源维护，采用 **非商业署名双协议**（详见 [LICENSE](./LICENSE)）：

1. **禁止任何商业盈利**：未经原作者书面授权，不得将代码、剧情、角色、美术或音乐用于任何收费、广告变现、换皮上架或其他商业用途；
2. **改编必须清晰署名**：任何二次创作、改编、翻译或分发，必须明确注明原作品《大学模拟器 · 华清四年》、原作者 **拾一 (`shiyi4411eleven`)** 与本仓库地址，并保持相同非商业共享许可；
3. **代码**：`PolyForm Noncommercial License 1.0.0`；**剧情 / 美术 / 原声**：`CC BY-NC-SA 4.0`。

欢迎通过 [Issues](https://github.com/shiyi4411eleven/huaqing-four-years/issues) 或 Pull Request 一起持续迭代升级！

---

## 支持作者（自愿发电）

本作坚持**永久免费开源**、无内购无广告。如果你喜欢这段华清四年的旅程，欢迎通过 [**爱发电（拾一）**](https://ifdian.net/a/shiyi4411eleven) 请作者喝一罐 404 冰橘子汽水，所有支持将用于后续新剧情、新立绘与配音音效升级（单次自愿赞助，不自动续费）。
