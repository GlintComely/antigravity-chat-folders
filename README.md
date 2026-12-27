<div align="center">
  <img src="assets/logo.svg" width="84" height="84" alt="聊天文件夹 Logo" />
  <h1>🗂️ 聊天文件夹 (chat-folders)</h1>
  <p>专为 <strong>Google Antigravity</strong> 打造的极简<strong>纯聊天分类文件夹</strong>侧边栏插件（官方原生 Sidecar UI）。</p>
  <p>
    <img src="https://img.shields.io/badge/Antigravity-Sidecar%20UI-3B82F6?style=flat-square" alt="Sidecar UI" />
    <img src="https://img.shields.io/badge/Dependencies-0-10B981?style=flat-square" alt="零依赖" />
    <img src="https://img.shields.io/badge/LLM%20Token-0-6366F1?style=flat-square" alt="零 Token 消耗" />
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-slate?style=flat-square" alt="MIT License" /></a>
  </p>
</div>

---

## ✨ 设计原则

- **纯粹分类**：只提供自定义文件夹给聊天分组，**不含**工作区管理、权限策略、归档或删除对话功能。
- **零侵入、零残留**：**不修改**任何原生对话标题（不加圆点或 emoji 前缀）；不碰 `app.asar` 或 `config.json`；卸载插件不会给任何聊天留下痕迹。
- **零 Token 消耗**：不暴露任何 MCP 工具给模型，平时完全不占大模型上下文。
- **纯本地、升级不丢**：所有分类关系保存在 `~/.gemini/antigravity/plugin_data/chat-folders/folders.json`，Antigravity 客户端更新不受影响。

## 🧩 核心功能

- **自定义文件夹**：新建、重命名、8 色圆点色标（仅在面板内展示）、上移/下移排序、折叠状态记忆、删除文件夹（仅解绑，里面对话自动回到「未分类」，绝不删除对话）。
- **三种顺手归类方式**：
  1. 直接把任意对话**拖拽**到目标文件夹或「未分类」区；
  2. 点击对话右侧的 **`⇄` 移动按钮**，菜单一键选择目标文件夹；
  3. 点击文件夹标题旁的 **`+` 按钮**，勾选多条对话批量加入。
- **实时搜索与一键切换**：按标题实时过滤并自动展开命中文件夹；点击任意对话调用官方 `window.sidecar.ui.toggleConversation` 即刻切过去。
- **备份与恢复**：内置 JSON 导出 / 导入（支持「合并」与「覆盖」两种模式）。
- **自适应主题**：零外部依赖、纯原生 DOM 构建，自动跟随 Antigravity 亮色 / 深色主题。

## 🚀 快速安装

### 方式一：Git 克隆到全局插件目录

**Windows (PowerShell)：**
```powershell
git clone https://github.com/GlintComely/antigravity-chat-folders.git "$env:USERPROFILE\.gemini\config\plugins\chat-folders"
```

**macOS / Linux：**
```bash
git clone https://github.com/GlintComely/antigravity-chat-folders.git ~/.gemini/config/plugins/chat-folders
```

### 方式二：通过 Antigravity CLI

```bash
agy plugin install https://github.com/GlintComely/antigravity-chat-folders
```

> 安装后如界面尚未刷新出入口，重启一次 Antigravity 即可。

## 📍 打开方式

- 左侧导航栏：**聊天文件夹**
- 右侧辅助栏 **`+`** 菜单：**聊天文件夹**

## 📁 目录结构

```text
chat-folders/
├── plugin.json                # 插件清单
├── assets/logo.svg            # 自定义矢量图标（亮暗通用）
├── sidecars/folders/
│   ├── package.json
│   ├── sidecar.json           # SIDEBAR + AUX_PANE 入口注册
│   ├── main.mjs               # Sidecar 服务入口（支持独立回环调试模式）
│   ├── store.mjs              # 原子 JSON 存储与导入导出
│   ├── ls-client.mjs          # 只读 ConversationService 客户端
│   └── web/
│       ├── index.html
│       ├── styles.css
│       └── app.js
├── LICENSE
└── README.md
```

## 🛠️ 本地调试（可选）

```bash
node sidecars/folders/main.mjs --standalone --port 3199
```

环境要求：Node.js `>= 20`（零外部依赖，无需 `npm install`）。

## 📄 开源协议

[MIT](./LICENSE) © 2026 [Glint](https://github.com/GlintComely)
