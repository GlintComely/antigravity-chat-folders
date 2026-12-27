<div align="center">
  <img src="assets/logo.svg" width="84" height="84" alt="聊天文件夹 Logo" />
  <h1>🗂️ 聊天文件夹 (chat-folders)</h1>
  <p>专为 <strong>Google Antigravity</strong> 打造的极简<strong>纯聊天分类文件夹</strong>插件（官方原生 Sidecar UI + 非侵入右键菜单）。</p>
  <p>
    <img src="https://img.shields.io/badge/Version-1.4.0-0077F0?style=flat-square" alt="Version 1.4.0" />
    <img src="https://img.shields.io/badge/Antigravity-Sidecar%20UI-3B82F6?style=flat-square" alt="Sidecar UI" />
    <img src="https://img.shields.io/badge/Dependencies-0-10B981?style=flat-square" alt="零依赖" />
    <img src="https://img.shields.io/badge/LLM%20Token-0-6366F1?style=flat-square" alt="零 Token 消耗" />
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-slate?style=flat-square" alt="MIT License" /></a>
  </p>
</div>

---

## ✨ 设计原则

- **只管 No Project 对话**：已有 Project 归属的聊天自动跳过，不重复分类、不干扰项目工作区。
- **纯粹分类**：**不含**工作区管理、权限策略、归档或删除对话功能。
- **零侵入、零残留**：**不修改**任何原生对话标题（不加圆点或 emoji 前缀）；不改 `app.asar` 或 `config.json`；卸载插件不会给任何聊天留下痕迹。
- **零 Token 消耗**：不暴露任何 MCP 工具给模型，平时完全不占大模型上下文。
- **纯本地、升级不丢**：所有分类关系保存在 `~/.gemini/antigravity/plugin_data/chat-folders/folders.json`，Antigravity 客户端更新不受影响。

## 🧩 核心功能

- **原生侧边栏 `Conversations` 同步按文件夹分组**（自动适配 `--remote-debugging-port`）：
  - 直接把原生左侧 `Conversations` 列表里的 **No Project** 对话按你的文件夹折叠分组显示（保留原生点击、快捷键与 `AGY-Context` 徽章；原地复用分组标题节点，展开/折叠丝滑稳定；自动适配滚轮滚动）；
  - **文件夹直接拖拽排序，禁用聊天误拖**：可在原生侧边栏与插件面板中直接按住文件夹标题上下拖拽调整顺序，同时自动禁用 No Project 对话的误触拖拽；
  - **右键侧边栏空白处或任意文件夹**：在侧边栏空白处右键即可直接 **新建文件夹** / 全部展开 / 全部折叠（并屏蔽无选中文本时多余的 `Copy` 弹窗）；右键文件夹标题可编辑图标/配色/名称、批量添加对话、展开/折叠、上移/下移、新建或删除文件夹（不删聊天）；
  - **完整适配置顶（Pin）与归档（Archive）**：已置顶对话自动浮在列表顶部，不会被折叠进文件夹（面板内也会显示置顶图标与原属文件夹标签）；已归档对话自动隐藏并保留原分类关系，取消归档后自动回到原文件夹；
  - 右键任意 **No Project** 对话（或点 `⋮`），菜单里出现 **「移动到文件夹 ▸」 / `Move to folder ▸`** 子菜单，支持移入、移出或新建并放入；
  - 所属 Project 的对话保持原样，不出现在分组与右键菜单中；未开启 CDP 调试口时静默降级，面板仍完整可用。
- **插件语言自动跟随 Antigravity 本体**：实时读取宿主 `lang` 与侧边栏语言，自动在 **简体中文** 与 **English** 之间无缝切换。
- **ChatGPT 风格文件夹个性化**：
  - **8 色高辨识度配色**（墨黑、珊瑚红、焦糖橙、琥珀金、森绿、天空蓝、薰衣紫、玫瑰粉，自动适配亮/暗主题）；
  - **30 个线性矢量图标网格（8 列）**，一屏完整展示，零多余搜索框；
  - **圆角胶囊实时预览** + 点击文件夹行上的圆形图标即可原地换图标与配色。
- **三种顺手归类方式**（禁用聊天误拖，支持文件夹拖拽排序）：原生侧边栏右键菜单 / 对话右侧 `⇄` 按钮 / 文件夹标题旁 `+` 批量勾选。
- **实时搜索与一键切换**：按标题实时过滤并自动展开命中文件夹；点击任意对话调用官方 `window.sidecar.ui.toggleConversation` 即刻切过去；右侧栏/左侧栏与原生右键菜单自动实时同步。
- **备份与恢复**：内置 JSON 导出 / 导入（支持「合并」与「覆盖」模式）。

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

> 安装或更新后如界面尚未刷新出入口，重启一次 Antigravity 即可。

## 📍 打开方式

- 原生侧边栏：**右键任意 No Project 对话 → 移动到文件夹 ▸**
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
│   ├── icons.mjs              # 共享 8 色配色与 30 个线性矢量图标
│   ├── cdp-bridge.mjs         # 非侵入原生侧边栏右键菜单 CDP 桥接
│   ├── main.mjs               # Sidecar 服务入口（支持独立回环调试模式）
│   ├── store.mjs              # 原子 JSON 存储、v1→v2 兼容与导入导出
│   ├── ls-client.mjs          # 只读 ConversationService 客户端（仅筛选 No Project）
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

环境要求：Node.js `>= 22`（原生 `WebSocket`，零外部依赖，无需 `npm install`）。

## 📄 开源协议

[MIT](./LICENSE) © 2026 [Glint](https://github.com/GlintComely)
