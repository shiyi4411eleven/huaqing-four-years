# 参与贡献 / Contributing

欢迎每一位热爱校园视觉小说与策略模拟游戏的玩家和开发者参与《大学模拟器 · 华清四年》的开源共建！

## 欢迎的贡献方向

- **体验与数值反馈**：在 GitHub Issues 提交错别字、剧情分支体验建议、数值平衡反馈或新结局构想；
- **Bug 修复与跨平台优化**：修复 Web / Windows / Android 端的排版、音频、存档或触控交互问题；
- **故事扩展与多语言**：补充日常偶遇事件、无障碍阅读增强、多语言本地化，或协作推进「第二部 · 事业篇」；
- **自动化测试**：为新增分支、道具或规则补充确定性单元测试。

## 本地开发与验证流程

```bash
# 1. 安装依赖（本地仅开发网页端时可跳过 Electron 二进制下载）
ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm install

# 2. 启动本地开发服务器
npm run dev

# 3. 提交 PR 前请务必跑通以下全部检查
npm run typecheck
npm run test
npm run verify:privacy
npm run build
```

## 许可与署名约定

提交 Pull Request 即表示你同意你的代码贡献遵循本仓库 `LICENSE` 中的 **PolyForm Noncommercial 1.0.0** 协议，剧情/美术/音频贡献遵循 **CC BY-NC-SA 4.0** 协议，并保留对原作者 **拾一 (`shiyi4411eleven`)** 及各贡献者的署名。
