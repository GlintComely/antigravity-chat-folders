<div align="center">
  <img src="assets/logo.svg" width="84" height="84" alt="聊天文件夹 Logo" />
  <h1>🗂️ 聊天文件夹 (chat-folders)</h1>
  <p>专为 <strong>Google Antigravity</strong> 打造的极简<strong>纯聊天分类文件夹</strong>插件 —— 原生侧边栏直接分组，不改标题、不侵入客户端、零 Token 消耗。</p>
  <p>
    <img src="https://img.shields.io/badge/Version-1.5.0-0077F0?style=flat-square" alt="Version 1.5.0" />
    <img src="https://img.shields.io/badge/Antigravity-Sidecar%20UI-3B82F6?style=flat-square" alt="Sidecar UI" />
    <img src="https://img.shields.io/badge/Dependencies-0-10B981?style=flat-square" alt="零依赖" />
    <img src="https://img.shields.io/badge/LLM%20Token-0-6366F1?style=flat-square" alt="零 Token 消耗" />
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-slate?style=flat-square" alt="MIT License" /></a>
  </p>
</div>

---

## ✨ 设计原则

- **只管理 No Project 对话**：已有 `Project` 归属的聊天自动跳过，不重复分类、不打扰项目工作区。
- **纯粹分类，零冗余功能**：**不含**工作区管理、权限策略、归档或删除对话功能。
- **零侵入、卸载零残留**：**不修改**任何原生对话标题（不加圆点或 emoji 前缀）；不修改 `app.asar` 或 `config.json`；停用或卸载后自动清理注入的 DOM 与样式，不给聊天留下任何痕迹。
- **零外部依赖、零 Token 消耗**：基于 Node.js 原生能力（零 `npm install`），不向模型暴露任何 MCP 工具，平时完全不占用上下文窗口。
- **纯本地存储、升级不丢**：分类数据原子保存在本地 `~/.gemini/antigravity/plugin_data/chat-folders/folders.json`，Antigravity 客户端更新不受影响。

---

## 🧩 核心功能

### 1. 新建对话时直接选择 / 新建文件夹（仅 `No Project` 模式）
- 在新建对话页面选择 **`No Project`** 时，顶部栏 `No Project ⌄` 旁会自动出现原生风格的 **`选择文件夹 ⌄` / `Folder ⌄`** 按钮；
- 可直接勾选目标文件夹，或原地点击 **新建文件夹…** 创建并自动选中；发出第一条消息后，新对话会自动归入对应文件夹；
- 若切回任意已有 `Project`，该按钮自动隐藏，不打扰项目工作区。

### 2. 原生左侧边栏 `Conversations` 直接分组
- 直接将原生左侧 `Conversations` 列表中的 **No Project** 对话按自定义文件夹折叠展示，保留原生点击、快捷键与 `AGY-Context` 等第三方徽章；
- 原地复用分组标题节点，展开 / 折叠丝滑稳定；自动跟随 `Projects` 展开/收起重新排版，不重叠；
- 自动适配滚轮滚动（兼容顶部注入 `Select` 工具条等场景，消除双层滚动条卡死问题）。

### 3. 文件夹拖拽排序，禁用聊天误拖
- 在**原生左侧边栏**和**插件独立面板**中，按住任意文件夹标题上下拖动即可调整顺序（带蓝色落点指示线），短按仍正常展开/折叠；
- 自动禁用 No Project 对话行的误触拖拽，不再因为手滑把聊天拖进 `Projects` 或拖乱位置。

### 4. 三级原生右键菜单，随手管理
| 右键位置 | 菜单功能 |
| :--- | :--- |
| **侧边栏空白处 / 标题栏** | **新建文件夹…**、全部展开、全部折叠（同时屏蔽未选中文本时多余的 `Copy` 弹窗） |
| **文件夹标题（或未分类）** | **编辑文件夹**（名称 / 配色 / 图标）、**批量添加对话**、展开 / 折叠、上移 / 下移、新建文件夹、删除文件夹（仅删夹，不删聊天） |
| **任意 No Project 对话（或 `⋮`）** | 保留全部原生菜单，追加 **「移动到文件夹 ▸」 / `Move to folder ▸`** 子菜单（支持移入、移出或内联新建并放入） |

### 5. 完整适配置顶（Pin）与归档（Archive）
- **置顶（Pin）**：已置顶对话自动浮在列表顶部，不会被折叠进文件夹；独立面板顶部也会同步展示 `已置顶 / Pinned` 分区并标注原属文件夹。
- **归档（Archive）**：已归档对话自动隐藏、不计入当前文件夹数，但分类关系会安全保留在 `folders.json` 中——取消归档后自动回到原文件夹。

### 6. ChatGPT 风格文件夹个性化 & 自动语言跟随
- **8 色高辨识度配色**（墨黑、珊瑚红、焦糖橙、琥珀金、森绿、天空蓝、薰衣紫、玫瑰粉，自动适配亮 / 暗主题）；
- **30 个线性矢量图标（8 列一屏展示）**，清爽无多余搜索框，圆角胶囊实时预览；
- **语言自动跟随 Antigravity 本体**：自动在 **简体中文** 与 **English** 之间无缝切换；
- **内置 JSON 导出 / 导入**：支持「合并」与「覆盖」模式，方便跨设备迁移与备份。

---

## 🚀 安装与更新

### 方式一：Git 克隆到全局插件目录（推荐）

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

### 🔄 更新到最新版本

```powershell
# Windows (PowerShell)
git -C "$env:USERPROFILE\.gemini\config\plugins\chat-folders" pull --ff-only
```

```bash
# macOS / Linux
git -C ~/.gemini/config/plugins/chat-folders pull --ff-only
```

> 更新或首次安装后，在 Antigravity 的 **Plugins** 页面将「聊天文件夹」**关闭再重新开启**（或重启一次客户端）即可加载最新代码。

---

## 📍 常用操作速查

- **新建文件夹**：侧边栏空白处右键 → **新建文件夹…**，或打开左侧「聊天文件夹」面板点右上角新建按钮
- **把对话放入文件夹**：
  1. **新建对话时**：在 `No Project ⌄` 旁点 **选择文件夹 ⌄**（支持原地新建），发消息即自动归类
  2. **原生侧边栏**：右键任意 No Project 对话 → **移动到文件夹 ▸**
  3. **批量添加**：右键任意文件夹标题 → **添加对话…**（支持搜索与批量勾选）
  4. **独立面板**：点击对话右侧 `⇄` 按钮或文件夹旁 `+` 按钮
- **调整文件夹顺序**：直接按住文件夹标题上下拖拽，或右键文件夹选择上移 / 下移
- **原地换图标与配色**：右键侧边栏文件夹 → **编辑文件夹…**，或在面板中直接点击文件夹圆形图标
- **实时搜索与一键切换**：打开左侧导航栏或右侧辅助栏 `+` 中的 **聊天文件夹**，搜索标题自动展开命中夹，点击即刻切回对应对话

---

## 💾 数据存储与卸载

- **本地数据文件**：`~/.gemini/antigravity/plugin_data/chat-folders/folders.json`（仅记录文件夹元数据、归类映射与离线缓存，不改动 Antigravity 自身数据库）。
- **彻底卸载**：在 Plugins 页面停用并删除插件目录即可，不会在任何对话标题或客户端文件中留下残留。

---

## ❓ 常见问题

<details>
<summary><strong>Q: 如果 Antigravity 没有开启 CDP 调试端口怎么办？</strong></summary>

原生侧边栏分组与右键菜单通过本机 `DevToolsActivePort` 非侵入桥接实现；如果当前环境未开启调试端口，桥接模块会自动静默降级，**左侧导航栏与右侧辅助栏中的「聊天文件夹」独立面板仍可 100% 正常使用**。
</details>

<details>
<summary><strong>Q: 删除文件夹会删掉里面的聊天记录吗？</strong></summary>

**绝对不会。** 删除文件夹只移除分类标签，里面的对话全部完好无损并自动回到「未分类 / Unclassified」。
</details>

<details>
<summary><strong>Q: 为什么看不到某些已属于 Project 的对话？</strong></summary>

这是刻意设计：本插件专门管理没有归属项目的 **No Project** 对话，已有 `Project` 归属的聊天由 Antigravity 原生 `Projects` 分组管理，避免重复分类。
</details>

---

## 📁 目录结构

```text
chat-folders/
├── plugin.json                # 插件清单（v1.5.0）
├── assets/logo.svg            # 自定义矢量图标（亮暗通用）
├── sidecars/folders/
│   ├── package.json
│   ├── sidecar.json           # SIDEBAR + AUX_PANE 入口注册
│   ├── icons.mjs              # 共享 8 色配色与 30 个中英双语线性矢量图标
│   ├── cdp-bridge.mjs         # 非侵入原生侧边栏分组、拖拽排序与右键菜单桥接
│   ├── main.mjs               # Sidecar 服务入口（支持独立回环调试与优雅退出）
│   ├── store.mjs              # 原子 JSON 存储（含 Windows 写入容错与导入导出）
│   ├── ls-client.mjs          # 只读 ConversationService 客户端（仅筛选未归档 No Project）
│   └── web/
│       ├── index.html
│       ├── styles.css
│       └── app.js
├── LICENSE
└── README.md
```

---

## 🛠️ 本地调试（可选）

```bash
node sidecars/folders/main.mjs --standalone --port 3199
```

环境要求：Node.js `>= 22`（原生 `WebSocket` 与 `fetch`，零外部依赖，无需 `npm install`）。

---

## 📄 开源协议

[MIT](./LICENSE) © 2026 [Glint](https://github.com/GlintComely)
