import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const BINDING_NAME = '__chatFoldersBridgeCall';
const SCAN_INTERVAL_MS = 5000;
const MAIN_PAGE_RE = /^https?:\/\/(127\.0\.0\.1|localhost):\d+\//;

function getDevToolsPortPaths() {
  const paths = [];
  if (process.platform === 'win32') {
    if (process.env.APPDATA) paths.push(join(process.env.APPDATA, 'Antigravity', 'DevToolsActivePort'));
    paths.push(join(homedir(), 'AppData', 'Roaming', 'Antigravity', 'DevToolsActivePort'));
  } else if (process.platform === 'darwin') {
    paths.push(join(homedir(), 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort'));
  } else {
    const xdg = process.env.XDG_CONFIG_HOME || join(homedir(), '.config');
    paths.push(join(xdg, 'Antigravity', 'DevToolsActivePort'));
  }
  return Array.from(new Set(paths));
}

function readCdpPort() {
  for (const p of getDevToolsPortPaths()) {
    try {
      if (!existsSync(p)) continue;
      const firstLine = readFileSync(p, 'utf8').trim().split(/\r?\n/)[0].trim();
      const port = Number(firstLine);
      if (Number.isInteger(port) && port > 0 && port < 65536) {
        return port;
      }
    } catch { }
  }
  return null;
}

export function buildInjectedClientScript(initialSnapshot) {
  const snapJson = JSON.stringify(initialSnapshot || {});
  return `(() => {
  const PREV = window.__CHAT_FOLDERS_MENU_BRIDGE__;
  if (PREV && typeof PREV.dispose === 'function') {
    try { PREV.dispose(); } catch {}
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const BINDING = ${JSON.stringify(BINDING_NAME)};
  const MARKER_SELECTOR = [
    '[data-testid="conversation-rename-menu-item"]',
    '[data-testid="conversation-pin-menu-item"]',
    '[data-testid="conversation-mark-read-menu-item"]',
    '[data-testid="conversation-delete-menu-item"]',
    '[data-testid="conversation-restore-menu-item"]',
    '[data-testid="conversation-archive-menu-item"]',
  ].join(',');

  const STRINGS = {
    'zh-CN': {
      moveToFolder: '移动到文件夹',
      unclassified: '未分类',
      noFolders: '还没有文件夹',
      removeFromFolder: '移出到「未分类」',
      newAndAssign: '＋ 新建文件夹并放入…',
      newFolder: '新建文件夹…',
      editFolder: '编辑文件夹…',
      addChats: '添加对话…',
      moveUp: '上移',
      moveDown: '下移',
      expand: '展开',
      collapse: '折叠',
      expandAll: '全部展开',
      collapseAll: '全部折叠',
      deleteFolder: '删除文件夹',
      editTitle: '编辑文件夹',
      newTitle: '新建文件夹',
      namePlaceholder: '输入文件夹名称…',
      back: '返回',
      cancel: '取消',
      save: '保存',
      create: '创建',
      addBtn: '加入文件夹',
      addBtnCount: (cnt) => '加入 (' + cnt + ')',
      addChatsTitle: (n) => '添加对话到「' + n + '」',
      searchPlaceholder: '搜索 No Project 对话…',
      noMoreChats: '没有更多可添加对话',
      deleteTitle: (n) => '删除「' + n + '」？',
      deleteDesc: (cnt) => cnt > 0
        ? '仅删除这个分类夹，里面的 ' + cnt + ' 条对话不会被删除或归档，会自动回到「未分类」。'
        : '这个文件夹目前是空的，删除后不会影响任何对话。',
      inlineTitle: '新建文件夹并移入此对话',
      pickFolder: '选择文件夹',
      noFolderOption: '不归类（未分类）',
      pickFolderTitle: '新对话自动放入此文件夹',
    },
    en: {
      moveToFolder: 'Move to folder',
      unclassified: 'Unclassified',
      noFolders: 'No folders yet',
      removeFromFolder: 'Remove from folder',
      newAndAssign: '+ New folder & move…',
      newFolder: 'New folder…',
      editFolder: 'Edit folder…',
      addChats: 'Add chats…',
      moveUp: 'Move up',
      moveDown: 'Move down',
      expand: 'Expand',
      collapse: 'Collapse',
      expandAll: 'Expand all',
      collapseAll: 'Collapse all',
      deleteFolder: 'Delete folder',
      editTitle: 'Edit folder',
      newTitle: 'New folder',
      namePlaceholder: 'Folder name…',
      back: 'Back',
      cancel: 'Cancel',
      save: 'Save',
      create: 'Create',
      addBtn: 'Add to folder',
      addBtnCount: (cnt) => 'Add (' + cnt + ')',
      addChatsTitle: (n) => 'Add chats to "' + n + '"',
      searchPlaceholder: 'Search No Project chats…',
      noMoreChats: 'No more matching chats',
      deleteTitle: (n) => 'Delete "' + n + '"?',
      deleteDesc: (cnt) => cnt > 0
        ? 'This only removes the folder. Its ' + cnt + ' chat' + (cnt === 1 ? '' : 's') + ' will stay intact and move back to Unclassified.'
        : 'This folder is empty. Deleting it will not affect any chats.',
      inlineTitle: 'New folder & move chat',
      pickFolder: 'Folder',
      noFolderOption: 'No folder (Unclassified)',
      pickFolderTitle: 'Auto-file this new chat into a folder',
    },
  };

  let snapshot = ${snapJson};
  let targetChatId = '';
  let targetIsStandalone = false;
  let targetTs = 0;
  let lastReportedLocale = '';
  let lastSeenRowCount = -1;
  let refreshTimer = null;
  let disposed = false;
  let submenuEl = null;
  let submenuTimer = null;
  let pendingAnchor = null;
  let creatingInline = false;
  let folderMenuEl = null;
  let modalEl = null;
  let menuRaf = 0;
  let sidebarRaf = 0;
  let newChatRaf = 0;
  let applyingSidebar = false;
  let folderDrag = null;
  let suppressHeaderClickUntil = 0;
  let pendingNewChatFolderId = '';
  let newChatMenuEl = null;
  let newChatPickerWasVisible = false;
  let lastNewChatKnownIds = new Set();
  let armedNewChat = null;
  let armedCheckTimer = null;
  let awaitingNewChatFolderTs = 0;

  function detectHostLocale() {
    const htmlLang = String(document.documentElement.lang || '').trim().toLowerCase();
    if (htmlLang.startsWith('zh')) return 'zh-CN';
    const sidebar = document.querySelector('[aria-label="Sidebar"]');
    const txt = sidebar ? (sidebar.innerText || '') : '';
    if (/(新对话|新建对话|自动化|对话列表)/.test(txt) && !/New Conversation/.test(txt)) {
      return 'zh-CN';
    }
    return 'en';
  }

  function t(key, ...args) {
    const loc = detectHostLocale();
    const val = (STRINGS[loc] || STRINGS.en)[key] ?? STRINGS.en[key] ?? key;
    return typeof val === 'function' ? val(...args) : val;
  }

  function reportLocaleIfChanged() {
    const loc = detectHostLocale();
    if (loc !== lastReportedLocale) {
      lastReportedLocale = loc;
      callHost('setLocale', { locale: loc });
    }
  }

  function detectDark() {
    try {
      const bg = getComputedStyle(document.body).backgroundColor || '';
      const m = bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/i);
      if (m) {
        const lum = (0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3])) / 255;
        return lum < 0.5;
      }
    } catch {}
    return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function hexToRgba(hex, alpha) {
    if (!hex || typeof hex !== 'string') return 'rgba(0,119,240,' + alpha + ')';
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return 'rgba(0,119,240,' + alpha + ')';
    return 'rgba(' + parseInt(clean.slice(0, 2), 16) + ',' + parseInt(clean.slice(2, 4), 16) + ',' + parseInt(clean.slice(4, 6), 16) + ',' + alpha + ')';
  }

  function displayColor(hex) {
    const dark = detectDark();
    if (dark && hex && hex.toLowerCase() === '#1f2937') return '#e5e7eb';
    return hex || '#0077f0';
  }

  function makeIconSvg(iconId, color, size, strokeWidth) {
    const icons = snapshot.icons || [];
    const hit = icons.find((i) => i.id === iconId) || icons[0] || { paths: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z'] };
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size || 14));
    svg.setAttribute('height', String(size || 14));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', color || 'currentColor');
    svg.setAttribute('stroke-width', String(strokeWidth || 1.9));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.style.flexShrink = '0';
    for (const d of hit.paths) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    }
    return svg;
  }

  function makeUiSvg(paths, size) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size || 13));
    svg.setAttribute('height', String(size || 13));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.style.flexShrink = '0';
    for (const d of paths) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    }
    return svg;
  }

  function makeBadge(iconId, color, size) {
    const c = displayColor(color);
    const badge = document.createElement('span');
    badge.className = 'cf-nm-badge';
    if (size) {
      badge.style.width = size + 'px';
      badge.style.height = size + 'px';
    }
    badge.style.background = hexToRgba(c, detectDark() ? 0.22 : 0.13);
    badge.appendChild(makeIconSvg(iconId, c, size ? Math.max(11, size - 7) : 13, 1.9));
    return badge;
  }

  function applyThemeVars(el) {
    const dark = detectDark();
    el.style.setProperty('--cf-bg', dark ? '#1f2229' : '#ffffff');
    el.style.setProperty('--cf-input-bg', dark ? '#14161a' : '#f8f9fb');
    el.style.setProperty('--cf-text', dark ? '#e5e7eb' : '#18181b');
    el.style.setProperty('--cf-muted', dark ? '#9ca3af' : '#71717a');
    el.style.setProperty('--cf-hover', dark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.055)');
    el.style.setProperty('--cf-border', dark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)');
    el.style.setProperty('--cf-border-strong', dark ? 'rgba(255,255,255,0.20)' : 'rgba(15,23,42,0.18)');
    el.style.setProperty('--cf-danger', dark ? '#f87171' : '#ef4444');
    el.style.setProperty('--cf-danger-bg', dark ? 'rgba(248,113,113,0.14)' : 'rgba(239,68,68,0.10)');
    el.style.setProperty('--cf-shadow', dark ? '0 12px 32px rgba(0,0,0,0.5), 0 2px 6px rgba(0,0,0,0.35)' : '0 10px 28px rgba(15,23,42,0.14), 0 2px 6px rgba(15,23,42,0.08)');
  }

  function injectStyles() {
    let style = document.getElementById('cf-native-menu-styles');
    if (style) style.remove();
    style = document.createElement('style');
    style.id = 'cf-native-menu-styles';
    style.textContent = [
      '.cf-nm-sep { height: 1px; margin: 4px 6px; background: var(--cf-border); }',
      '.cf-nm-item { display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box; padding: 6px 10px; border: none; border-radius: 6px; background: transparent; color: var(--cf-text); font: 400 13px/1.35 system-ui, -apple-system, "Segoe UI", "Microsoft YaHei UI", sans-serif; cursor: pointer; text-align: left; }',
      '.cf-nm-item:hover, .cf-nm-item.is-open { background: var(--cf-hover); }',
      '.cf-nm-item:disabled { opacity: 0.4; cursor: not-allowed; }',
      '.cf-nm-item.is-danger { color: var(--cf-danger); }',
      '.cf-nm-item.is-danger:hover { background: var(--cf-danger-bg); }',
      '.cf-nm-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.cf-nm-meta { font-size: 11px; color: var(--cf-muted); max-width: 78px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.cf-nm-submenu { position: fixed; z-index: 2147483000; min-width: 196px; max-width: 248px; max-height: 340px; overflow-y: auto; padding: 5px; border-radius: 10px; background: var(--cf-bg); border: 1px solid var(--cf-border); box-shadow: var(--cf-shadow); font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei UI", sans-serif; }',
      '.cf-nm-badge { width: 20px; height: 20px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }',
      '.cf-nm-head { font-size: 11px; color: var(--cf-muted); padding: 4px 8px 3px; }',
      '.cf-nm-empty { font-size: 11.5px; color: var(--cf-muted); padding: 6px 8px; }',
      '.cf-nm-inline { padding: 6px; display: flex; flex-direction: column; gap: 7px; }',
      '.cf-nm-input { width: 100%; box-sizing: border-box; height: 28px; padding: 0 8px; border-radius: 6px; border: 1px solid var(--cf-border-strong); background: var(--cf-input-bg); color: var(--cf-text); font-size: 12px; outline: none; }',
      '.cf-nm-input:focus { border-color: #0077f0; }',
      '.cf-nm-swatches { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }',
      '.cf-nm-swatch { width: 16px; height: 16px; border-radius: 999px; border: none; padding: 0; cursor: pointer; }',
      '.cf-nm-swatch.is-selected { box-shadow: 0 0 0 2px var(--cf-bg), 0 0 0 3.5px var(--cf-text); }',
      '.cf-nm-btns { display: flex; justify-content: flex-end; gap: 6px; }',
      '.cf-nm-btn { border: 1px solid var(--cf-border-strong); background: transparent; color: var(--cf-text); font-size: 12px; padding: 5px 11px; border-radius: 7px; cursor: pointer; }',
      '.cf-nm-btn:hover { background: var(--cf-hover); }',
      '.cf-nm-btn.primary { background: #0077f0; border-color: #0077f0; color: #fff; }',
      '.cf-nm-btn.danger { background: #ef4444; border-color: #ef4444; color: #fff; }',
      /* Native sidebar folder headers */
      '.cf-sb-header { position: absolute; top: 0; left: 0; width: 100%; height: 28px; box-sizing: border-box; display: flex; align-items: center; gap: 6px; padding: 0 8px 0 6px; border-radius: 8px; cursor: pointer; user-select: none; z-index: 15; font: 500 12.5px/1 system-ui, -apple-system, "Segoe UI", "Microsoft YaHei UI", sans-serif; color: var(--cf-text); transition: background 100ms ease, opacity 100ms ease; }',
      '.cf-sb-header:hover { background: var(--cf-hover); }',
      '.cf-sb-header.is-dragging-folder { opacity: 0.45; background: var(--cf-hover); }',
      '.cf-sb-header.is-unclassified { height: 26px; color: var(--cf-muted); font-size: 11.5px; }',
      '.cf-sb-chev { display: inline-flex; width: 12px; height: 12px; flex-shrink: 0; transition: transform 120ms ease; transform: rotate(90deg); }',
      '.cf-sb-header.is-collapsed .cf-sb-chev { transform: rotate(0deg); }',
      '.cf-sb-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.cf-sb-count { font-size: 11px; color: var(--cf-muted); flex-shrink: 0; padding-right: 2px; }',
      '.cf-sb-drop-line { position: absolute; top: 0; left: 6px; right: 6px; height: 2px; background: #0077f0; border-radius: 2px; pointer-events: none; z-index: 30; }',
      '.cf-sb-drop-line::before { content: ""; position: absolute; left: -3px; top: -2.5px; width: 7px; height: 7px; border-radius: 999px; background: #0077f0; }',
      'body.cf-folder-dragging, body.cf-folder-dragging * { cursor: grabbing !important; user-select: none !important; }',
      /* Fix mouse wheel scroll trap when sibling bar pushes conversation list past viewport */
      ':has(> [data-testid="conversation-list-sidebar"]) { display: flex !important; flex-direction: column !important; }',
      ':has(> [data-testid="conversation-list-sidebar"]) > :not([data-testid="conversation-list-sidebar"]) { flex-shrink: 0 !important; }',
      '[data-testid="conversation-list-sidebar"] { flex: 1 1 0% !important; min-height: 0 !important; height: auto !important; overscroll-behavior: auto !important; }',
      /* Synchronously override virtualizer inline height/transform so scrolling NEVER clamps or bounces */
      '[data-cf-container="1"] { height: var(--cf-height) !important; min-height: var(--cf-height) !important; }',
      '[data-cf-modified="1"] { transform: var(--cf-transform) !important; padding-left: var(--cf-pad, 0px) !important; box-sizing: border-box !important; }',
      '[data-cf-hidden="1"] { display: none !important; }',
      /* New Conversation No-Project folder picker */
      '.cf-nc-trigger { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 8px 0 7px; margin-left: 2px; border: none; border-radius: 999px; background: transparent; color: var(--cf-muted); font: 400 13.5px/1 system-ui, -apple-system, "Segoe UI", "Microsoft YaHei UI", sans-serif; cursor: pointer; user-select: none; max-width: 196px; flex-shrink: 0; transition: background 100ms ease, color 100ms ease; }',
      '.cf-nc-trigger:hover, .cf-nc-trigger.is-open { background: var(--cf-hover); color: var(--cf-text); }',
      '.cf-nc-trigger.is-selected { color: var(--cf-text); }',
      '.cf-nc-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }',
      '.cf-nc-chev { display: inline-flex; flex-shrink: 0; opacity: 0.7; margin-left: -1px; }',
      /* Floating editor modal in main window */
      '.cf-fm-backdrop { position: fixed; inset: 0; z-index: 2147483100; background: rgba(0,0,0,0.34); display: flex; align-items: center; justify-content: center; padding: 16px; font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei UI", sans-serif; }',
      '.cf-fm-card { width: 100%; max-width: 332px; background: var(--cf-bg); color: var(--cf-text); border: 1px solid var(--cf-border); border-radius: 18px; box-shadow: var(--cf-shadow); padding: 15px; display: flex; flex-direction: column; gap: 12px; }',
      '.cf-fm-title { margin: 0; font-size: 14px; font-weight: 600; }',
      '.cf-fm-desc { margin: 0; font-size: 12px; color: var(--cf-muted); line-height: 1.5; }',
      '.cf-fm-pill { display: flex; align-items: center; gap: 10px; padding: 5px 10px 5px 5px; border: 1px solid var(--cf-border); border-radius: 999px; background: var(--cf-input-bg); }',
      '.cf-fm-pill-input { flex: 1; min-width: 0; border: none; background: transparent; color: var(--cf-text); font-size: 13.5px; font-weight: 500; outline: none; padding: 4px 2px; }',
      '.cf-fm-swatch-grid { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px; justify-items: center; }',
      '.cf-fm-swatch { width: 24px; height: 24px; border-radius: 999px; border: none; padding: 0; cursor: pointer; }',
      '.cf-fm-swatch.is-selected { box-shadow: 0 0 0 3px var(--cf-bg), 0 0 0 5.5px var(--cf-hover); outline: 2px solid var(--cf-border-strong); outline-offset: 2px; }',
      '.cf-fm-icon-grid { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 3px; }',
      '.cf-fm-icon-cell { border: none; background: transparent; aspect-ratio: 1 / 1; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }',
      '.cf-fm-icon-cell:hover, .cf-fm-icon-cell.is-selected { background: var(--cf-hover); }',
      '.cf-fm-picker-list { max-height: 240px; overflow-y: auto; border: 1px solid var(--cf-border); border-radius: 8px; padding: 4px; display: flex; flex-direction: column; gap: 2px; }',
      '.cf-fm-picker-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 6px; cursor: pointer; font-size: 12px; }',
      '.cf-fm-picker-item:hover { background: var(--cf-hover); }',
      '.cf-fm-picker-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.cf-fm-picker-tag { font-size: 10.5px; color: var(--cf-muted); background: var(--cf-hover); padding: 1px 5px; border-radius: 4px; max-width: 78px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    ].join('\\n');
    document.head.appendChild(style);
  }

  function callHost(action, payload) {
    try {
      const fn = window[BINDING];
      if (typeof fn === 'function') {
        fn(JSON.stringify({ action, payload }));
      }
    } catch {}
  }

  function scheduleHostRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      callHost('refresh', {});
    }, 350);
  }

  // ---- Floating Folder Modals (for right-clicking a sidebar folder) ----
  function closeFolderModal() {
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
    }
  }

  function closeFolderMenu() {
    if (folderMenuEl) {
      folderMenuEl.remove();
      folderMenuEl = null;
    }
  }

  function openFolderEditorModal(existing, opts = {}) {
    closeFolderMenu();
    closeNewChatMenu();
    closeFolderModal();
    const colors = snapshot.colors || ['#1f2937', '#ef4444', '#c2410c', '#9a6b00', '#0f7b3a', '#0077f0', '#7c3aed', '#c44d82'];
    const icons = snapshot.icons || [];
    let pickedColor = existing ? existing.color : colors[((snapshot.folders || []).length + 5) % colors.length];
    let pickedIcon = existing ? (existing.icon || 'folder') : 'folder';

    const backdrop = document.createElement('div');
    backdrop.className = 'cf-fm-backdrop';
    applyThemeVars(backdrop);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeFolderModal();
    });

    const card = document.createElement('div');
    card.className = 'cf-fm-card';
    card.addEventListener('click', (e) => e.stopPropagation());
    card.addEventListener('pointerdown', (e) => e.stopPropagation());

    const title = document.createElement('h3');
    title.className = 'cf-fm-title';
    title.textContent = existing ? t('editTitle') : t('newTitle');
    card.appendChild(title);

    const pill = document.createElement('div');
    pill.className = 'cf-fm-pill';
    const previewWrap = document.createElement('span');
    const drawPreview = () => {
      previewWrap.textContent = '';
      previewWrap.appendChild(makeBadge(pickedIcon, pickedColor, 36));
    };
    drawPreview();
    pill.appendChild(previewWrap);

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'cf-fm-pill-input';
    input.maxLength = 48;
    input.placeholder = t('namePlaceholder');
    input.value = existing ? existing.name : '';
    pill.appendChild(input);
    card.appendChild(pill);

    const swGrid = document.createElement('div');
    swGrid.className = 'cf-fm-swatch-grid';
    const icGrid = document.createElement('div');
    icGrid.className = 'cf-fm-icon-grid';

    const drawSwatches = () => {
      swGrid.textContent = '';
      for (const hex of colors) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cf-fm-swatch' + (hex.toLowerCase() === pickedColor.toLowerCase() ? ' is-selected' : '');
        b.style.backgroundColor = displayColor(hex);
        b.addEventListener('click', () => {
          pickedColor = hex;
          drawPreview();
          drawSwatches();
          drawIcons();
        });
        swGrid.appendChild(b);
      }
    };

    const drawIcons = () => {
      icGrid.textContent = '';
      const c = displayColor(pickedColor);
      for (const ic of icons) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cf-fm-icon-cell' + (ic.id === pickedIcon ? ' is-selected' : '');
        b.title = detectHostLocale() === 'zh-CN' ? (ic.label || ic.id) : (ic.labelEn || ic.label || ic.id);
        b.appendChild(makeIconSvg(ic.id, c, 19, 1.85));
        b.addEventListener('click', () => {
          pickedIcon = ic.id;
          drawPreview();
          drawIcons();
        });
        icGrid.appendChild(b);
      }
    };

    drawSwatches();
    drawIcons();
    card.appendChild(swGrid);
    card.appendChild(icGrid);

    const submit = () => {
      const name = input.value.trim();
      if (!name) { input.focus(); return; }
      if (existing) {
        existing.name = name;
        existing.color = pickedColor;
        existing.icon = pickedIcon;
        applySidebarGrouping();
        callHost('updateFolder', { folderId: existing.id, name, color: pickedColor, icon: pickedIcon });
      } else {
        if (opts && opts.selectForNewChat) {
          awaitingNewChatFolderTs = Date.now();
        }
        callHost('createFolder', { name, color: pickedColor, icon: pickedIcon });
      }
      closeFolderModal();
    };

    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.isComposing) return;
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
      else if (e.key === 'Escape') closeFolderModal();
    });

    const foot = document.createElement('div');
    foot.className = 'cf-nm-btns';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'cf-nm-btn';
    cancel.textContent = t('cancel');
    cancel.addEventListener('click', closeFolderModal);
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'cf-nm-btn primary';
    ok.textContent = existing ? t('save') : t('create');
    ok.addEventListener('click', submit);
    foot.appendChild(cancel);
    foot.appendChild(ok);
    card.appendChild(foot);

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    modalEl = backdrop;
    setTimeout(() => { input.focus(); input.select(); }, 0);
  }

  function openAddChatsFloatingModal(folder) {
    closeFolderMenu();
    closeFolderModal();
    const chats = snapshot.chats || [];
    const assignments = snapshot.assignments || {};
    const fNameById = new Map((snapshot.folders || []).map((f) => [f.id, f.name]));
    const selected = new Set();
    let q = '';

    const backdrop = document.createElement('div');
    backdrop.className = 'cf-fm-backdrop';
    applyThemeVars(backdrop);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeFolderModal(); });

    const card = document.createElement('div');
    card.className = 'cf-fm-card';
    card.addEventListener('click', (e) => e.stopPropagation());
    card.addEventListener('pointerdown', (e) => e.stopPropagation());

    const title = document.createElement('h3');
    title.className = 'cf-fm-title';
    title.textContent = t('addChatsTitle', folder.name);
    card.appendChild(title);

    const search = document.createElement('input');
    search.type = 'text';
    search.className = 'cf-nm-input';
    search.placeholder = t('searchPlaceholder');
    card.appendChild(search);

    const list = document.createElement('div');
    list.className = 'cf-fm-picker-list';
    card.appendChild(list);

    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'cf-nm-btn primary';
    ok.textContent = t('addBtn');
    ok.disabled = true;

    const renderList = () => {
      list.textContent = '';
      const ql = q.trim().toLowerCase();
      const candidates = chats.filter((c) => assignments[c.id] !== folder.id && (!ql || (c.title || '').toLowerCase().includes(ql)));
      if (!candidates.length) {
        const empty = document.createElement('div');
        empty.className = 'cf-nm-empty';
        empty.textContent = t('noMoreChats');
        list.appendChild(empty);
        return;
      }
      for (const c of candidates) {
        const row = document.createElement('label');
        row.className = 'cf-fm-picker-item';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = selected.has(c.id);
        cb.addEventListener('change', () => {
          if (cb.checked) selected.add(c.id);
          else selected.delete(c.id);
          ok.disabled = selected.size === 0;
          ok.textContent = selected.size > 0 ? t('addBtnCount', selected.size) : t('addBtn');
        });
        row.appendChild(cb);
        const name = document.createElement('span');
        name.className = 'cf-fm-picker-title';
        name.textContent = c.title || c.id.slice(0, 8);
        row.appendChild(name);
        const curFid = assignments[c.id];
        if (curFid && fNameById.has(curFid)) {
          const tag = document.createElement('span');
          tag.className = 'cf-fm-picker-tag';
          tag.textContent = fNameById.get(curFid);
          row.appendChild(tag);
        }
        list.appendChild(row);
      }
    };

    search.addEventListener('input', () => { q = search.value; renderList(); });
    search.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') closeFolderModal(); });
    renderList();

    const foot = document.createElement('div');
    foot.className = 'cf-nm-btns';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'cf-nm-btn';
    cancel.textContent = t('cancel');
    cancel.addEventListener('click', closeFolderModal);
    ok.addEventListener('click', () => {
      if (!selected.size) return;
      const ids = Array.from(selected);
      snapshot.assignments = snapshot.assignments || {};
      for (const id of ids) snapshot.assignments[id] = folder.id;
      applySidebarGrouping();
      callHost('addChats', { folderId: folder.id, chatIds: ids });
      closeFolderModal();
    });
    foot.appendChild(cancel);
    foot.appendChild(ok);
    card.appendChild(foot);

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    modalEl = backdrop;
    setTimeout(() => search.focus(), 0);
  }

  function openDeleteFolderConfirm(folder) {
    closeFolderMenu();
    closeFolderModal();
    const hasChats = Array.isArray(snapshot.chats);
    const activeIds = hasChats ? new Set(snapshot.chats.map((c) => c.id)) : null;
    const visibleCount = Object.entries(snapshot.assignments || {})
      .filter(([cid, fid]) => fid === folder.id && (!activeIds || activeIds.has(cid))).length;

    const backdrop = document.createElement('div');
    backdrop.className = 'cf-fm-backdrop';
    applyThemeVars(backdrop);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeFolderModal(); });

    const card = document.createElement('div');
    card.className = 'cf-fm-card';
    card.addEventListener('click', (e) => e.stopPropagation());
    card.addEventListener('pointerdown', (e) => e.stopPropagation());

    const title = document.createElement('h3');
    title.className = 'cf-fm-title';
    title.textContent = t('deleteTitle', folder.name);
    card.appendChild(title);

    const desc = document.createElement('p');
    desc.className = 'cf-fm-desc';
    desc.textContent = t('deleteDesc', visibleCount);
    card.appendChild(desc);

    const foot = document.createElement('div');
    foot.className = 'cf-nm-btns';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'cf-nm-btn';
    cancel.textContent = t('cancel');
    cancel.addEventListener('click', closeFolderModal);
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'cf-nm-btn danger';
    del.textContent = t('deleteFolder');
    del.addEventListener('click', () => {
      snapshot.folders = (snapshot.folders || []).filter((x) => x.id !== folder.id);
      for (const [k, v] of Object.entries(snapshot.assignments || {})) {
        if (v === folder.id) delete snapshot.assignments[k];
      }
      applySidebarGrouping();
      callHost('deleteFolder', { folderId: folder.id });
      closeFolderModal();
    });
    foot.appendChild(cancel);
    foot.appendChild(del);
    card.appendChild(foot);

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    modalEl = backdrop;
  }

  function openFolderContextMenu(clientX, clientY, folderId, isUnclassified) {
    closeSubmenu();
    closeFolderMenu();

    const menu = document.createElement('div');
    menu.className = 'cf-nm-submenu';
    applyThemeVars(menu);
    menu.addEventListener('pointerdown', (e) => e.stopPropagation());
    menu.addEventListener('click', (e) => e.stopPropagation());

    const addItem = (label, onClick, { disabled = false, danger = false, badge = null } = {}) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cf-nm-item' + (danger ? ' is-danger' : '');
      btn.disabled = disabled;
      if (badge) btn.appendChild(badge);
      const span = document.createElement('span');
      span.className = 'cf-nm-label';
      span.textContent = label;
      btn.appendChild(span);
      btn.addEventListener('click', () => {
        closeFolderMenu();
        onClick();
      });
      menu.appendChild(btn);
    };

    const addSep = () => {
      const s = document.createElement('div');
      s.className = 'cf-nm-sep';
      menu.appendChild(s);
    };

    if (isUnclassified) {
      addItem(snapshot.unclassifiedCollapsed ? t('expand') : t('collapse'), () => {
        const next = !snapshot.unclassifiedCollapsed;
        snapshot.unclassifiedCollapsed = next;
        applySidebarGrouping();
        callHost('toggleUnclassified', { collapsed: next });
      });
      addSep();
      addItem(t('newFolder'), () => openFolderEditorModal(null));
    } else {
      const folders = snapshot.folders || [];
      const idx = folders.findIndex((f) => f.id === folderId);
      const folder = idx >= 0 ? folders[idx] : null;
      if (!folder) return;

      const head = document.createElement('div');
      head.className = 'cf-nm-head';
      head.style.display = 'flex';
      head.style.alignItems = 'center';
      head.style.gap = '6px';
      head.appendChild(makeBadge(folder.icon || 'folder', folder.color, 18));
      const hName = document.createElement('span');
      hName.textContent = folder.name;
      hName.style.fontWeight = '600';
      hName.style.color = 'var(--cf-text)';
      head.appendChild(hName);
      menu.appendChild(head);
      addSep();

      addItem(t('editFolder'), () => openFolderEditorModal(folder));
      addItem(t('addChats'), () => openAddChatsFloatingModal(folder));
      addItem(folder.collapsed ? t('expand') : t('collapse'), () => {
        const next = !folder.collapsed;
        folder.collapsed = next;
        applySidebarGrouping();
        callHost('toggleCollapse', { folderId: folder.id, collapsed: next });
      });

      if (folders.length > 1) {
        addSep();
        const moveFolder = (delta) => {
          const ids = folders.map((f) => f.id);
          const target = idx + delta;
          if (target < 0 || target >= ids.length) return;
          const [it] = ids.splice(idx, 1);
          ids.splice(target, 0, it);
          const byId = new Map(folders.map((f) => [f.id, f]));
          snapshot.folders = ids.map((id) => byId.get(id)).filter(Boolean);
          applySidebarGrouping();
          callHost('reorderFolders', { orderedIds: ids });
        };
        addItem(t('moveUp'), () => moveFolder(-1), { disabled: idx <= 0 });
        addItem(t('moveDown'), () => moveFolder(1), { disabled: idx >= folders.length - 1 });
      }

      addSep();
      addItem(t('newFolder'), () => openFolderEditorModal(null));
      addItem(t('deleteFolder'), () => openDeleteFolderConfirm(folder), { danger: true });
    }

    document.body.appendChild(menu);
    const mr = menu.getBoundingClientRect();
    let left = clientX;
    let top = clientY;
    if (left + mr.width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - mr.width - 8);
    if (top + mr.height > window.innerHeight - 8) top = Math.max(8, window.innerHeight - mr.height - 8);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    folderMenuEl = menu;
  }

  function openSidebarBlankContextMenu(clientX, clientY) {
    closeSubmenu();
    closeFolderMenu();

    const menu = document.createElement('div');
    menu.className = 'cf-nm-submenu';
    applyThemeVars(menu);
    menu.addEventListener('pointerdown', (e) => e.stopPropagation());
    menu.addEventListener('click', (e) => e.stopPropagation());

    const addItem = (label, onClick, iconPaths = null) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cf-nm-item';
      if (iconPaths) {
        const ic = makeUiSvg(iconPaths, 14);
        ic.style.flexShrink = '0';
        ic.style.opacity = '0.85';
        btn.appendChild(ic);
      }
      const span = document.createElement('span');
      span.className = 'cf-nm-label';
      span.textContent = label;
      btn.appendChild(span);
      btn.addEventListener('click', () => {
        closeFolderMenu();
        onClick();
      });
      menu.appendChild(btn);
    };

    addItem(t('newFolder'), () => openFolderEditorModal(null), [
      'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z',
      'M12 10v6',
      'M9 13h6',
    ]);

    const folders = snapshot.folders || [];
    if (folders.length > 0) {
      const anyCollapsed = folders.some((f) => f.collapsed) || Boolean(snapshot.unclassifiedCollapsed);
      const anyExpanded = folders.some((f) => !f.collapsed);
      if (anyCollapsed || anyExpanded) {
        const sep = document.createElement('div');
        sep.className = 'cf-nm-sep';
        menu.appendChild(sep);
      }
      if (anyCollapsed) {
        addItem(t('expandAll'), () => {
          for (const f of folders) f.collapsed = false;
          snapshot.unclassifiedCollapsed = false;
          applySidebarGrouping();
          callHost('setAllCollapsed', { collapsed: false });
        });
      }
      if (anyExpanded) {
        addItem(t('collapseAll'), () => {
          for (const f of folders) f.collapsed = true;
          snapshot.unclassifiedCollapsed = true;
          applySidebarGrouping();
          callHost('setAllCollapsed', { collapsed: true });
        });
      }
    }

    document.body.appendChild(menu);
    const mr = menu.getBoundingClientRect();
    let left = clientX;
    let top = clientY;
    if (left + mr.width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - mr.width - 8);
    if (top + mr.height > window.innerHeight - 8) top = Math.max(8, window.innerHeight - mr.height - 8);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    folderMenuEl = menu;
  }

  function disableStandaloneChatDrag(container) {
    if (!container) return;
    const rows = container.querySelectorAll(':scope > [data-sidebar-section-id="standalone"][data-sidebar-row-id]');
    rows.forEach((row) => {
      if (!row.hasAttribute('data-no-drag')) {
        row.setAttribute('data-no-drag', '');
        row.dataset.cfNoDrag = '1';
      }
      const inner = row.querySelector('[data-testid="conversation-row-sidebar"]');
      if (inner && !inner.hasAttribute('data-no-drag')) {
        inner.setAttribute('data-no-drag', '');
        inner.dataset.cfNoDrag = '1';
      }
    });
  }

  function restoreStandaloneChatDrag() {
    document.querySelectorAll('[data-cf-no-drag="1"]').forEach((el) => {
      el.removeAttribute('data-no-drag');
      delete el.dataset.cfNoDrag;
    });
  }

  // ---- Native Sidebar Folder Grouping (in-place node reuse + Pin/Archive aware) ----
  function parseTranslateY(transformStr) {
    const m = String(transformStr || '').match(/translateY\\(\\s*(-?[\\d.]+)px\\s*\\)/i);
    return m ? parseFloat(m[1]) : 0;
  }

  function clearSidebarGrouping() {
    document.querySelectorAll('.cf-sb-header').forEach((n) => n.remove());
    document.querySelectorAll('[data-cf-modified="1"], [data-cf-hidden="1"]').forEach((row) => {
      row.style.removeProperty('--cf-transform');
      row.style.removeProperty('--cf-pad');
      delete row.dataset.cfHidden;
      delete row.dataset.cfModified;
    });
    document.querySelectorAll('[data-cf-container="1"]').forEach((c) => {
      c.style.removeProperty('--cf-height');
      delete c.dataset.cfLastFolderBottomY;
      delete c.dataset.cfStandaloneStartY;
      delete c.dataset.cfContainer;
    });
    document.querySelectorAll('[data-cf-header-wrap="1"]').forEach((w) => {
      delete w.dataset.cfHeaderWrap;
    });
  }

  function computeStandaloneStartY(container, headerWrap) {
    const hwPos = getComputedStyle(headerWrap).position;
    if (hwPos !== 'sticky' && headerWrap.style.transform && headerWrap.style.transform.includes('translateY')) {
      const ty = parseTranslateY(headerWrap.style.transform);
      container.dataset.cfStandaloneStartY = String(ty);
      return ty;
    }
    const headerIdx = Number(headerWrap.dataset.index);
    if (Number.isFinite(headerIdx)) {
      if (headerIdx === 0) {
        container.dataset.cfStandaloneStartY = '0';
        return 0;
      }
      let maxBottom = -1;
      let hasImmediatePrev = false;
      for (const child of container.children) {
        if (child === headerWrap) continue;
        if (child.classList?.contains('cf-sb-header') || child.classList?.contains('cf-sb-drop-line')) continue;
        if (child.dataset?.sidebarSectionId === 'standalone') continue;
        const ci = Number(child.dataset?.index);
        if (!Number.isFinite(ci) || ci >= headerIdx) continue;
        if (ci === headerIdx - 1) hasImmediatePrev = true;
        const cs = getComputedStyle(child);
        if (cs.position === 'sticky') {
          maxBottom = Math.max(maxBottom, Math.round(child.offsetHeight || 24));
          continue;
        }
        if (child.style.transform && child.style.transform.includes('translateY')) {
          const bottom = parseTranslateY(child.style.transform) + Math.round(child.offsetHeight || child.getBoundingClientRect().height || 0);
          if (bottom > maxBottom) maxBottom = bottom;
        }
      }
      if (hasImmediatePrev && maxBottom >= 0) {
        container.dataset.cfStandaloneStartY = String(maxBottom);
        return maxBottom;
      }
    }
    return Number(container.dataset.cfStandaloneStartY || 0);
  }

  function upsertSidebarHeader(container, key, opts) {
    let el = Array.from(container.querySelectorAll(':scope > .cf-sb-header')).find((n) => n.dataset.cfKey === key);
    if (!el) {
      el = document.createElement('div');
      el.className = 'cf-sb-header' + (opts.isUnclassified ? ' is-unclassified' : '');
      el.dataset.cfKey = key;
      const chev = document.createElement('span');
      chev.className = 'cf-sb-chev';
      chev.appendChild(makeUiSvg(['M9 6l6 6-6 6'], 12));
      el.appendChild(chev);

      if (!opts.isUnclassified) {
        const badgeHost = document.createElement('span');
        badgeHost.className = 'cf-sb-badge-host';
        badgeHost.style.display = 'inline-flex';
        el.appendChild(badgeHost);
      }

      const nameEl = document.createElement('span');
      nameEl.className = 'cf-sb-name';
      el.appendChild(nameEl);

      const cntEl = document.createElement('span');
      cntEl.className = 'cf-sb-count';
      el.appendChild(cntEl);

      container.appendChild(el);
    }

    if (opts.folderId) el.dataset.cfFolderId = opts.folderId;
    else delete el.dataset.cfFolderId;
    el.dataset.cfUnclassified = opts.isUnclassified ? '1' : '';
    el.classList.toggle('is-collapsed', Boolean(opts.collapsed));
    applyThemeVars(el);

    if (!opts.isUnclassified) {
      const sig = (opts.icon || 'folder') + '|' + (opts.color || '') + '|' + (detectDark() ? 'd' : 'l');
      const badgeHost = el.querySelector('.cf-sb-badge-host');
      if (badgeHost && badgeHost.dataset.sig !== sig) {
        badgeHost.dataset.sig = sig;
        badgeHost.textContent = '';
        badgeHost.appendChild(makeBadge(opts.icon || 'folder', opts.color, 18));
      }
    }

    const nameEl = el.querySelector('.cf-sb-name');
    if (nameEl && nameEl.textContent !== opts.name) nameEl.textContent = opts.name;
    const cntEl = el.querySelector('.cf-sb-count');
    const cntStr = String(opts.count);
    if (cntEl && cntEl.textContent !== cntStr) cntEl.textContent = cntStr;

    const targetTransform = 'translateY(' + opts.topY + 'px)';
    if (el.style.transform !== targetTransform) el.style.transform = targetTransform;
    return el;
  }

  function applySidebarGrouping() {
    if (disposed || applyingSidebar) return;
    applyingSidebar = true;
    try {
      const folders = snapshot.folders || [];
      const headerEl = document.querySelector('[data-testid="section-header"][data-section-id="standalone"]');
      if (!headerEl || !headerEl.parentElement || !headerEl.parentElement.parentElement) return;
      const headerWrap = headerEl.parentElement;
      const container = headerWrap.parentElement;
      headerWrap.dataset.cfHeaderWrap = '1';

      disableStandaloneChatDrag(container);

      if (folders.length === 0) {
        clearSidebarGrouping();
        return;
      }

      const isSectionCollapsed = headerEl.getAttribute('data-collapsed') === 'true';
      const rowEls = Array.from(container.querySelectorAll(':scope > [data-sidebar-section-id="standalone"][data-sidebar-row-id]'));

      // Detect archive/unarchive/new chat count changes to keep panel synced
      if (lastSeenRowCount !== -1 && lastSeenRowCount !== rowEls.length) {
        scheduleHostRefresh();
      }
      lastSeenRowCount = rowEls.length;

      if (isSectionCollapsed) {
        container.querySelectorAll(':scope > .cf-sb-header').forEach((n) => n.remove());
        delete container.dataset.cfContainer;
        container.style.removeProperty('--cf-height');
        return;
      }

      rowEls.sort((a, b) => Number(a.dataset.index || 0) - Number(b.dataset.index || 0));

      const startY = computeStandaloneStartY(container, headerWrap);
      const headerH = Math.round(headerWrap.offsetHeight || headerWrap.getBoundingClientRect().height || 24);
      let y = startY + headerH + 2;

      const assignments = snapshot.assignments || {};
      const validFolderIds = new Set(folders.map((f) => f.id));
      const pinnedRows = [];
      const grouped = new Map(folders.map((f) => [f.id, []]));
      const unclassified = [];

      for (const row of rowEls) {
        const innerPinned = row.querySelector('[data-pinned="true"]');
        if (innerPinned) {
          // Keep pinned conversations floating above folders (never trapped inside collapsed folder)
          pinnedRows.push(row);
          continue;
        }
        const cid = row.getAttribute('data-sidebar-row-id') || '';
        const fid = assignments[cid];
        if (fid && validFolderIds.has(fid)) grouped.get(fid).push(row);
        else unclassified.push(row);
      }

      const markAndPosition = (row, topY, indentPx) => {
        row.dataset.cfModified = '1';
        delete row.dataset.cfHidden;
        const targetTransform = 'translateY(' + topY + 'px)';
        if (row.style.getPropertyValue('--cf-transform') !== targetTransform) {
          row.style.setProperty('--cf-transform', targetTransform);
        }
        const padStr = indentPx ? indentPx + 'px' : '0px';
        if (row.style.getPropertyValue('--cf-pad') !== padStr) {
          row.style.setProperty('--cf-pad', padStr);
        }
      };

      const hideRow = (row) => {
        row.dataset.cfModified = '1';
        row.dataset.cfHidden = '1';
      };

      // Render any pinned standalone rows at top without indent
      for (const row of pinnedRows) {
        markAndPosition(row, y, 0);
        y += Math.max(28, Math.round(row.getBoundingClientRect().height || 33));
      }
      if (pinnedRows.length > 0) y += 4;

      const activeKeys = new Set();
      for (const f of folders) {
        const key = 'folder:' + f.id;
        activeKeys.add(key);
        const rows = grouped.get(f.id) || [];
        upsertSidebarHeader(container, key, {
          name: f.name,
          icon: f.icon,
          color: f.color,
          count: rows.length,
          collapsed: Boolean(f.collapsed),
          isUnclassified: false,
          folderId: f.id,
          topY: y,
        });
        y += 28;

        if (f.collapsed) {
          for (const row of rows) hideRow(row);
        } else {
          for (const row of rows) {
            markAndPosition(row, y, 12);
            y += Math.max(28, Math.round(row.getBoundingClientRect().height || 33));
          }
          if (rows.length > 0) y += 2;
        }
      }

      container.dataset.cfLastFolderBottomY = String(y);

      if (unclassified.length > 0) {
        activeKeys.add('unclassified');
        const uCollapsed = Boolean(snapshot.unclassifiedCollapsed);
        upsertSidebarHeader(container, 'unclassified', {
          name: t('unclassified'),
          count: unclassified.length,
          collapsed: uCollapsed,
          isUnclassified: true,
          folderId: '',
          topY: y,
        });
        y += 26;

        if (uCollapsed) {
          for (const row of unclassified) hideRow(row);
        } else {
          for (const row of unclassified) {
            markAndPosition(row, y, 4);
            y += Math.max(28, Math.round(row.getBoundingClientRect().height || 33));
          }
        }
      }

      // Remove stale headers for deleted folders or empty unclassified
      container.querySelectorAll(':scope > .cf-sb-header').forEach((n) => {
        if (!activeKeys.has(n.dataset.cfKey)) n.remove();
      });

      const desiredH = Math.ceil(y + 28) + 'px';
      container.dataset.cfContainer = '1';
      if (container.style.getPropertyValue('--cf-height') !== desiredH) {
        container.style.setProperty('--cf-height', desiredH);
      }
    } finally {
      applyingSidebar = false;
    }
  }

  function scheduleSidebarSync() {
    if (sidebarRaf || disposed) return;
    sidebarRaf = requestAnimationFrame(() => {
      sidebarRaf = 0;
      applySidebarGrouping();
      checkArmedNewChat();
    });
  }

  // ---- New Conversation (No Project) Folder Picker ----
  function closeNewChatMenu() {
    if (newChatMenuEl) {
      newChatMenuEl.remove();
      newChatMenuEl = null;
    }
    document.querySelectorAll('.cf-nc-trigger.is-open').forEach((b) => b.classList.remove('is-open'));
  }

  function collectStandaloneIds() {
    const ids = new Set(snapshot.noProjectChatIds || []);
    document.querySelectorAll('[data-sidebar-section-id="standalone"][data-sidebar-row-id]').forEach((row) => {
      const id = row.getAttribute('data-sidebar-row-id');
      if (id) ids.add(id);
    });
    return ids;
  }

  function clearArmedNewChat(clearPending) {
    armedNewChat = null;
    if (armedCheckTimer) {
      clearInterval(armedCheckTimer);
      armedCheckTimer = null;
    }
    if (clearPending) pendingNewChatFolderId = '';
  }

  function commitArmedNewChat(chatId) {
    if (!armedNewChat || !chatId) return;
    const folderId = armedNewChat.folderId;
    clearArmedNewChat(true);
    if (!(snapshot.folders || []).some((f) => f.id === folderId)) return;
    snapshot.assignments = snapshot.assignments || {};
    snapshot.assignments[chatId] = folderId;
    if (!Array.isArray(snapshot.noProjectChatIds)) snapshot.noProjectChatIds = [];
    if (!snapshot.noProjectChatIds.includes(chatId)) snapshot.noProjectChatIds.push(chatId);
    applySidebarGrouping();
    callHost('assign', { chatId, folderId });
    scheduleHostRefresh();
  }

  function checkArmedNewChat() {
    if (!armedNewChat || disposed) return;
    if (Date.now() - armedNewChat.armedAt > 15000) {
      clearArmedNewChat(!newChatPickerWasVisible);
      return;
    }
    const pathMatch = String(location.pathname || '').match(/^\\/c\\/([^/?#]+)/);
    if (pathMatch) {
      const urlId = decodeURIComponent(pathMatch[1]);
      const params = new URLSearchParams(location.search || '');
      const proj = params.get('project') || '';
      const isNoProjUrl = !proj || proj === 'outside-of-project';
      if (armedNewChat.knownIds.has(urlId)) {
        clearArmedNewChat(true);
        return;
      }
      if (isNoProjUrl) {
        commitArmedNewChat(urlId);
        return;
      }
      clearArmedNewChat(true);
      return;
    }
    const rows = document.querySelectorAll('[data-sidebar-section-id="standalone"][data-sidebar-row-id]');
    for (const row of rows) {
      const rid = row.getAttribute('data-sidebar-row-id') || '';
      if (rid && !armedNewChat.knownIds.has(rid)) {
        commitArmedNewChat(rid);
        return;
      }
    }
  }

  function armNewChatAssignment() {
    if (!pendingNewChatFolderId) return;
    if (!(snapshot.folders || []).some((f) => f.id === pendingNewChatFolderId)) {
      pendingNewChatFolderId = '';
      return;
    }
    const known = lastNewChatKnownIds.size ? new Set(lastNewChatKnownIds) : collectStandaloneIds();
    armedNewChat = {
      folderId: pendingNewChatFolderId,
      knownIds: known,
      armedAt: Date.now(),
    };
    if (!armedCheckTimer) {
      armedCheckTimer = setInterval(checkArmedNewChat, 200);
    }
    checkArmedNewChat();
  }

  function openNewChatFolderMenu(anchor) {
    if (newChatMenuEl) {
      closeNewChatMenu();
      return;
    }
    closeFolderMenu();
    closeSubmenu();
    anchor.classList.add('is-open');

    const menu = document.createElement('div');
    menu.className = 'cf-nm-submenu cf-nc-menu';
    applyThemeVars(menu);
    menu.addEventListener('pointerdown', (e) => e.stopPropagation());
    menu.addEventListener('click', (e) => e.stopPropagation());

    const head = document.createElement('div');
    head.className = 'cf-nm-head';
    head.textContent = t('pickFolderTitle');
    menu.appendChild(head);

    const makeCheckSvg = (color) => {
      const chk = document.createElementNS(SVG_NS, 'svg');
      chk.setAttribute('viewBox', '0 0 24 24');
      chk.setAttribute('width', '14');
      chk.setAttribute('height', '14');
      chk.setAttribute('fill', 'none');
      chk.setAttribute('stroke', color || 'currentColor');
      chk.setAttribute('stroke-width', '2.4');
      chk.setAttribute('stroke-linecap', 'round');
      chk.setAttribute('stroke-linejoin', 'round');
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', 'M20 6 9 17l-5-5');
      chk.appendChild(p);
      return chk;
    };

    const noneBtn = document.createElement('button');
    noneBtn.type = 'button';
    noneBtn.className = 'cf-nm-item';
    const noneLbl = document.createElement('span');
    noneLbl.className = 'cf-nm-label';
    noneLbl.textContent = t('noFolderOption');
    noneBtn.appendChild(noneLbl);
    if (!pendingNewChatFolderId) noneBtn.appendChild(makeCheckSvg('var(--cf-muted)'));
    noneBtn.addEventListener('click', () => {
      pendingNewChatFolderId = '';
      clearArmedNewChat(false);
      closeNewChatMenu();
      syncNewChatFolderPicker();
    });
    menu.appendChild(noneBtn);

    const folders = snapshot.folders || [];
    if (folders.length > 0) {
      const sep1 = document.createElement('div');
      sep1.className = 'cf-nm-sep';
      menu.appendChild(sep1);
      for (const f of folders) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cf-nm-item';
        btn.appendChild(makeBadge(f.icon || 'folder', f.color, 20));
        const lbl = document.createElement('span');
        lbl.className = 'cf-nm-label';
        lbl.textContent = f.name;
        btn.appendChild(lbl);
        if (f.id === pendingNewChatFolderId) btn.appendChild(makeCheckSvg(displayColor(f.color)));
        btn.addEventListener('click', () => {
          pendingNewChatFolderId = f.id;
          clearArmedNewChat(false);
          lastNewChatKnownIds = collectStandaloneIds();
          closeNewChatMenu();
          syncNewChatFolderPicker();
        });
        menu.appendChild(btn);
      }
    }

    const sep2 = document.createElement('div');
    sep2.className = 'cf-nm-sep';
    menu.appendChild(sep2);

    const newBtn = document.createElement('button');
    newBtn.type = 'button';
    newBtn.className = 'cf-nm-item';
    const plusIc = makeUiSvg([
      'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z',
      'M12 10v6',
      'M9 13h6',
    ], 14);
    plusIc.style.opacity = '0.85';
    newBtn.appendChild(plusIc);
    const nLbl = document.createElement('span');
    nLbl.className = 'cf-nm-label';
    nLbl.textContent = t('newFolder');
    newBtn.appendChild(nLbl);
    newBtn.addEventListener('click', () => {
      closeNewChatMenu();
      openFolderEditorModal(null, { selectForNewChat: true });
    });
    menu.appendChild(newBtn);

    document.body.appendChild(menu);
    const ar = anchor.getBoundingClientRect();
    const mr = menu.getBoundingClientRect();
    let left = ar.left;
    if (left + mr.width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - mr.width - 8);
    let top = ar.bottom + 6;
    if (top + mr.height > window.innerHeight - 8) {
      top = Math.max(8, ar.top - mr.height - 6);
    }
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    newChatMenuEl = menu;
  }

  function syncNewChatFolderPicker() {
    if (disposed) return;
    if (pendingNewChatFolderId && !(snapshot.folders || []).some((f) => f.id === pendingNewChatFolderId)) {
      pendingNewChatFolderId = '';
    }

    const triggers = Array.from(document.querySelectorAll('[data-testid="project-selector-trigger"]'));
    let activeTrigger = null;
    for (const tr of triggers) {
      if (tr.closest('[role="dialog"]')) continue;
      if (!tr.closest('.surface-composer, [data-testid="agent-input-box"], [data-testid="chat-composer"]')) continue;
      if (tr.getAttribute('data-project-selection') === 'standalone') {
        activeTrigger = tr;
        break;
      }
    }

    if (!activeTrigger || !activeTrigger.parentElement) {
      document.querySelectorAll('.cf-nc-trigger').forEach((n) => n.remove());
      closeNewChatMenu();
      if (newChatPickerWasVisible) {
        newChatPickerWasVisible = false;
        const switchedToProject = triggers.some((tr) => {
          if (tr.closest('[role="dialog"]')) return false;
          if (!tr.closest('.surface-composer, [data-testid="agent-input-box"], [data-testid="chat-composer"]')) return false;
          const sel = tr.getAttribute('data-project-selection');
          return sel && sel !== 'standalone';
        });
        if (switchedToProject) {
          clearArmedNewChat(true);
        } else if (pendingNewChatFolderId && !armedNewChat) {
          armNewChatAssignment();
        }
      }
      checkArmedNewChat();
      return;
    }

    newChatPickerWasVisible = true;
    if (!armedNewChat) {
      lastNewChatKnownIds = collectStandaloneIds();
    }

    const hostWrap = activeTrigger.parentElement;
    document.querySelectorAll('.cf-nc-trigger').forEach((n) => {
      if (n.parentElement !== hostWrap) n.remove();
    });

    let btn = hostWrap.querySelector(':scope > .cf-nc-trigger');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cf-nc-trigger';
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openNewChatFolderMenu(btn);
      });
      activeTrigger.insertAdjacentElement('afterend', btn);
    }

    applyThemeVars(btn);
    const chosen = (snapshot.folders || []).find((f) => f.id === pendingNewChatFolderId) || null;
    btn.classList.toggle('is-selected', Boolean(chosen));
    const sig = [
      chosen ? chosen.id : '',
      chosen ? chosen.name : '',
      chosen ? chosen.icon : '',
      chosen ? chosen.color : '',
      detectHostLocale(),
      detectDark() ? 'd' : 'l',
    ].join('|');

    if (btn.dataset.cfSig !== sig) {
      btn.dataset.cfSig = sig;
      btn.textContent = '';
      if (chosen) {
        btn.appendChild(makeBadge(chosen.icon || 'folder', chosen.color, 18));
      } else {
        const ic = makeIconSvg('folder', 'currentColor', 15, 1.85);
        ic.style.opacity = '0.85';
        btn.appendChild(ic);
      }
      const lbl = document.createElement('span');
      lbl.className = 'cf-nc-label';
      lbl.textContent = chosen ? chosen.name : t('pickFolder');
      btn.appendChild(lbl);
      const chev = document.createElement('span');
      chev.className = 'cf-nc-chev';
      chev.appendChild(makeUiSvg(['M6 9l6 6 6-6'], 13));
      btn.appendChild(chev);
    }
  }

  function scheduleNewChatSync() {
    if (newChatRaf || disposed) return;
    newChatRaf = requestAnimationFrame(() => {
      newChatRaf = 0;
      syncNewChatFolderPicker();
    });
  }

  // ---- Native Conversation Context Menu Injection ----
  function closeHostMenus(popup) {
    try {
      if (popup) popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    } catch {}
  }

  function closeSubmenu() {
    clearTimeout(submenuTimer);
    creatingInline = false;
    if (submenuEl) { submenuEl.remove(); submenuEl = null; }
    if (pendingAnchor) { pendingAnchor.classList.remove('is-open'); pendingAnchor = null; }
  }

  function isEligibleNoProjectChat(chatId, isStandaloneDom) {
    if (!chatId) return false;
    if ((snapshot.projectChatIds || []).includes(chatId)) return false;
    if ((snapshot.noProjectChatIds || []).includes(chatId)) return true;
    return Boolean(isStandaloneDom);
  }

  function positionSubmenu(anchor, menuEl) {
    const ar = anchor.getBoundingClientRect();
    const mr = menuEl.getBoundingClientRect();
    let left = ar.right + 4;
    if (left + mr.width > window.innerWidth - 8) left = Math.max(8, ar.left - mr.width - 4);
    let top = ar.top - 4;
    if (top + mr.height > window.innerHeight - 8) top = Math.max(8, window.innerHeight - mr.height - 8);
    menuEl.style.left = left + 'px';
    menuEl.style.top = top + 'px';
  }

  function openSubmenu(anchor, popup, chatId) {
    clearTimeout(submenuTimer);
    if (submenuEl && pendingAnchor === anchor) return;
    closeSubmenu();
    pendingAnchor = anchor;
    anchor.classList.add('is-open');

    const menu = document.createElement('div');
    menu.className = 'cf-nm-submenu';
    applyThemeVars(menu);
    menu.addEventListener('pointerdown', (e) => e.stopPropagation());
    menu.addEventListener('click', (e) => e.stopPropagation());
    menu.addEventListener('mouseenter', () => clearTimeout(submenuTimer));
    menu.addEventListener('mouseleave', () => {
      if (creatingInline) return;
      submenuTimer = setTimeout(closeSubmenu, 220);
    });

    const renderList = () => {
      menu.textContent = '';
      creatingInline = false;
      const head = document.createElement('div');
      head.className = 'cf-nm-head';
      head.textContent = t('moveToFolder');
      menu.appendChild(head);

      const folders = snapshot.folders || [];
      const curFid = (snapshot.assignments || {})[chatId] || '';

      if (folders.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'cf-nm-empty';
        empty.textContent = t('noFolders');
        menu.appendChild(empty);
      } else {
        for (const f of folders) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cf-nm-item';
          btn.appendChild(makeBadge(f.icon || 'folder', f.color, 20));
          const lbl = document.createElement('span');
          lbl.className = 'cf-nm-label';
          lbl.textContent = f.name;
          btn.appendChild(lbl);
          if (f.id === curFid) {
            const chk = document.createElementNS(SVG_NS, 'svg');
            chk.setAttribute('viewBox', '0 0 24 24');
            chk.setAttribute('width', '14');
            chk.setAttribute('height', '14');
            chk.setAttribute('fill', 'none');
            chk.setAttribute('stroke', displayColor(f.color));
            chk.setAttribute('stroke-width', '2.4');
            chk.setAttribute('stroke-linecap', 'round');
            chk.setAttribute('stroke-linejoin', 'round');
            const p = document.createElementNS(SVG_NS, 'path');
            p.setAttribute('d', 'M20 6 9 17l-5-5');
            chk.appendChild(p);
            btn.appendChild(chk);
          }
          btn.addEventListener('click', () => {
            snapshot.assignments = snapshot.assignments || {};
            snapshot.assignments[chatId] = f.id;
            applySidebarGrouping();
            callHost('assign', { chatId, folderId: f.id });
            closeSubmenu();
            closeHostMenus(popup);
          });
          menu.appendChild(btn);
        }
      }

      if (curFid) {
        const sep1 = document.createElement('div');
        sep1.className = 'cf-nm-sep';
        menu.appendChild(sep1);
        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'cf-nm-item';
        rmBtn.textContent = t('removeFromFolder');
        rmBtn.addEventListener('click', () => {
          delete snapshot.assignments[chatId];
          applySidebarGrouping();
          callHost('assign', { chatId, folderId: '' });
          closeSubmenu();
          closeHostMenus(popup);
        });
        menu.appendChild(rmBtn);
      }

      const sep2 = document.createElement('div');
      sep2.className = 'cf-nm-sep';
      menu.appendChild(sep2);

      const createBtn = document.createElement('button');
      createBtn.type = 'button';
      createBtn.className = 'cf-nm-item';
      createBtn.appendChild(makeIconSvg('folder', 'currentColor', 14));
      const cLbl = document.createElement('span');
      cLbl.className = 'cf-nm-label';
      cLbl.textContent = t('newAndAssign');
      createBtn.appendChild(cLbl);
      createBtn.addEventListener('click', () => renderInlineCreate());
      menu.appendChild(createBtn);
      positionSubmenu(anchor, menu);
    };

    const renderInlineCreate = () => {
      creatingInline = true;
      menu.textContent = '';
      const box = document.createElement('div');
      box.className = 'cf-nm-inline';

      const colors = snapshot.colors || ['#1f2937', '#ef4444', '#c2410c', '#9a6b00', '#0f7b3a', '#0077f0', '#7c3aed', '#c44d82'];
      let pickedColor = colors[5] || '#0077f0';

      const head = document.createElement('div');
      head.className = 'cf-nm-head';
      head.style.padding = '0';
      head.textContent = t('inlineTitle');
      box.appendChild(head);

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'cf-nm-input';
      input.maxLength = 48;
      input.placeholder = t('namePlaceholder');
      box.appendChild(input);

      const swRow = document.createElement('div');
      swRow.className = 'cf-nm-swatches';
      const drawSwatches = () => {
        swRow.textContent = '';
        for (const hex of colors) {
          const s = document.createElement('button');
          s.type = 'button';
          s.className = 'cf-nm-swatch' + (hex === pickedColor ? ' is-selected' : '');
          s.style.backgroundColor = displayColor(hex);
          s.addEventListener('click', () => { pickedColor = hex; drawSwatches(); });
          swRow.appendChild(s);
        }
      };
      drawSwatches();
      box.appendChild(swRow);

      const submit = () => {
        const name = input.value.trim();
        if (!name) { input.focus(); return; }
        callHost('createAndAssign', { name, color: pickedColor, icon: 'folder', chatId });
        closeSubmenu();
        closeHostMenus(popup);
      };

      input.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.isComposing) return;
        if (e.key === 'Enter') { e.preventDefault(); submit(); }
        else if (e.key === 'Escape') renderList();
      });

      const btns = document.createElement('div');
      btns.className = 'cf-nm-btns';
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'cf-nm-btn';
      cancel.textContent = t('back');
      cancel.addEventListener('click', renderList);
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'cf-nm-btn primary';
      ok.textContent = t('create');
      ok.addEventListener('click', submit);
      btns.appendChild(cancel);
      btns.appendChild(ok);
      box.appendChild(btns);

      menu.appendChild(box);
      positionSubmenu(anchor, menu);
      setTimeout(() => input.focus(), 0);
    };

    document.body.appendChild(menu);
    submenuEl = menu;
    renderList();
  }

  function injectIntoMenus() {
    if (disposed) return;
    const markers = document.querySelectorAll(MARKER_SELECTOR);
    if (!markers.length) {
      closeSubmenu();
      return;
    }

    let chatId = targetChatId && (Date.now() - targetTs < 10000) ? targetChatId : '';
    let isStandalone = targetIsStandalone;
    if (!chatId && document.activeElement) {
      const activeRow = document.activeElement.closest('[data-cascade-id]');
      if (activeRow) {
        chatId = activeRow.getAttribute('data-cascade-id') || '';
        isStandalone = Boolean(activeRow.closest('[data-sidebar-section-id="standalone"]'));
      }
    }

    const eligible = isEligibleNoProjectChat(chatId, isStandalone);
    const seen = new Set();

    for (const marker of markers) {
      const listContainer = marker.parentElement;
      if (!listContainer || seen.has(listContainer)) continue;
      seen.add(listContainer);
      const popup = marker.closest('[data-testid="context-menu-popup"], [role="menu"], .agy-overlay') || listContainer;

      const existing = listContainer.querySelector(':scope > .cf-nm-wrap');
      if (!eligible) {
        if (existing) existing.remove();
        continue;
      }
      if (existing && existing.dataset.chatId === chatId) continue;
      if (existing) existing.remove();

      const wrap = document.createElement('div');
      wrap.className = 'cf-nm-wrap';
      wrap.dataset.chatId = chatId;
      applyThemeVars(wrap);

      const sep = document.createElement('div');
      sep.className = 'cf-nm-sep';
      wrap.appendChild(sep);

      const curFid = (snapshot.assignments || {})[chatId] || '';
      const curFolder = (snapshot.folders || []).find((f) => f.id === curFid) || null;

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'cf-nm-item';
      trigger.appendChild(makeIconSvg(curFolder ? (curFolder.icon || 'folder') : 'folder', curFolder ? displayColor(curFolder.color) : 'currentColor', 14));

      const lbl = document.createElement('span');
      lbl.className = 'cf-nm-label';
      lbl.textContent = t('moveToFolder');
      trigger.appendChild(lbl);

      if (curFolder) {
        const meta = document.createElement('span');
        meta.className = 'cf-nm-meta';
        meta.textContent = curFolder.name;
        trigger.appendChild(meta);
      }

      const arrow = document.createElement('span');
      arrow.textContent = '▸';
      arrow.style.opacity = '0.6';
      arrow.style.fontSize = '11px';
      trigger.appendChild(arrow);

      trigger.addEventListener('pointerdown', (e) => e.stopPropagation());
      trigger.addEventListener('mouseenter', () => openSubmenu(trigger, popup, chatId));
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        openSubmenu(trigger, popup, chatId);
      });
      trigger.addEventListener('mouseleave', () => {
        if (creatingInline) return;
        submenuTimer = setTimeout(closeSubmenu, 220);
      });

      wrap.appendChild(trigger);

      const delItem = listContainer.querySelector(':scope > [data-testid="conversation-delete-menu-item"]');
      if (delItem) listContainer.insertBefore(wrap, delItem);
      else listContainer.appendChild(wrap);
    }
  }

  function scheduleMenuSync() {
    if (menuRaf || disposed) return;
    menuRaf = requestAnimationFrame(() => {
      menuRaf = 0;
      injectIntoMenus();
    });
  }

  function captureRow(e) {
    const el = e.target;
    if (!el || typeof el.closest !== 'function') return;
    const row = el.closest('[data-cascade-id]');
    if (!row) return;
    targetChatId = row.getAttribute('data-cascade-id') || '';
    targetIsStandalone = Boolean(row.closest('[data-sidebar-section-id="standalone"]'));
    targetTs = Date.now();
  }

  function finishFolderDrag(commit) {
    const drag = folderDrag;
    if (!drag) return;
    folderDrag = null;
    if (drag.headerEl) drag.headerEl.classList.remove('is-dragging-folder');
    if (drag.dropLineEl) drag.dropLineEl.remove();
    document.body.classList.remove('cf-folder-dragging');
    if (!drag.active) return;

    suppressHeaderClickUntil = Date.now() + 260;
    if (!commit || drag.targetIdx < 0) return;

    const folders = snapshot.folders || [];
    const ids = folders.map((f) => f.id);
    const fromIdx = ids.indexOf(drag.folderId);
    if (fromIdx < 0) return;
    let toIdx = drag.targetIdx > fromIdx ? drag.targetIdx - 1 : drag.targetIdx;
    toIdx = Math.max(0, Math.min(ids.length - 1, toIdx));
    if (toIdx === fromIdx) return;

    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    const byId = new Map(folders.map((f) => [f.id, f]));
    snapshot.folders = ids.map((id) => byId.get(id)).filter(Boolean);
    applySidebarGrouping();
    callHost('reorderFolders', { orderedIds: ids });
  }

  function onPointerMove(e) {
    const drag = folderDrag;
    if (!drag) return;
    if (!drag.active) {
      if (Math.abs(e.clientY - drag.startY) < 5) return;
      drag.active = true;
      closeFolderMenu();
      closeSubmenu();
      try { window.getSelection?.()?.removeAllRanges?.(); } catch {}
      drag.headerEl.classList.add('is-dragging-folder');
      document.body.classList.add('cf-folder-dragging');
      const line = document.createElement('div');
      line.className = 'cf-sb-drop-line';
      drag.container.appendChild(line);
      drag.dropLineEl = line;
    }

    const folders = snapshot.folders || [];
    if (folders.length < 2) return;
    const headersById = new Map();
    drag.container.querySelectorAll(':scope > .cf-sb-header[data-cf-folder-id]').forEach((h) => {
      headersById.set(h.dataset.cfFolderId, h);
    });

    const slots = [];
    for (const f of folders) {
      const h = headersById.get(f.id);
      if (!h) continue;
      slots.push({ id: f.id, topY: parseTranslateY(h.style.transform) });
    }
    if (slots.length < 2) return;

    const lastBottom = Number(drag.container.dataset.cfLastFolderBottomY || (slots[slots.length - 1].topY + 28));
    const cRect = drag.container.getBoundingClientRect();
    const relY = e.clientY - cRect.top;

    let insertIdx = 0;
    for (let i = 0; i < slots.length; i++) {
      const blockTop = slots[i].topY;
      const blockEnd = i + 1 < slots.length ? slots[i + 1].topY : lastBottom;
      const midY = (blockTop + blockEnd) / 2;
      if (relY >= midY) insertIdx = i + 1;
    }

    const lineY = insertIdx < slots.length ? slots[insertIdx].topY - 1 : lastBottom - 1;
    drag.targetIdx = insertIdx;
    drag.dropLineEl.style.transform = 'translateY(' + Math.round(lineY) + 'px)';
  }

  function onPointerUp() {
    if (folderDrag) finishFolderDrag(true);
  }

  function onPointerCancel() {
    if (folderDrag) finishFolderDrag(false);
  }

  function onDragStartCapture(e) {
    const el = e.target;
    if (el && typeof el.closest === 'function' && el.closest('[data-sidebar-section-id="standalone"]')) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  // Delegated capture listeners so sidebar folder clicks/contextmenus NEVER drop on re-renders
  function onClickCapture(e) {
    const el = e.target;
    if (!el || typeof el.closest !== 'function') return;
    if (pendingNewChatFolderId && newChatPickerWasVisible && !el.closest('.cf-nc-trigger, .cf-nc-menu')) {
      const sendBtn = el.closest('[data-testid*="send"], button[type="submit"], [aria-label*="Send" i], [aria-label*="发送"]');
      if (sendBtn && sendBtn.closest('.surface-composer, [data-testid="agent-input-box"], [data-testid="chat-composer"]')) {
        armNewChatAssignment();
      }
    }
    const header = el.closest('.cf-sb-header');
    if (!header) return;
    e.preventDefault();
    e.stopPropagation();
    if (Date.now() < suppressHeaderClickUntil) return;
    closeFolderMenu();
    if (header.dataset.cfUnclassified === '1') {
      const next = !snapshot.unclassifiedCollapsed;
      snapshot.unclassifiedCollapsed = next;
      applySidebarGrouping();
      callHost('toggleUnclassified', { collapsed: next });
      return;
    }
    const fid = header.dataset.cfFolderId || '';
    const f = (snapshot.folders || []).find((x) => x.id === fid);
    if (f) {
      const next = !f.collapsed;
      f.collapsed = next;
      applySidebarGrouping();
      callHost('toggleCollapse', { folderId: fid, collapsed: next });
    }
  }

  function onContextMenu(e) {
    const el = e.target;
    if (el && typeof el.closest === 'function') {
      if (el.closest('.cf-nm-submenu') || el.closest('.cf-fm-backdrop')) {
        if (!el.closest('input, textarea, [contenteditable="true"]')) {
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }
      const header = el.closest('.cf-sb-header');
      if (header) {
        e.preventDefault();
        e.stopPropagation();
        openFolderContextMenu(
          e.clientX,
          e.clientY,
          header.dataset.cfFolderId || '',
          header.dataset.cfUnclassified === '1',
        );
        return;
      }
      const inSidebar = Boolean(el.closest('[role="navigation"][aria-label="Sidebar"], [data-testid="conversation-list-sidebar"]'));
      if (inSidebar) {
        const onChatRow = Boolean(el.closest('[data-testid="conversation-row-sidebar"], [data-cascade-id]'));
        const onProjectRow = Boolean(
          el.closest('[data-testid="project-header-container"]') ||
          el.closest('[data-sidebar-section-id]:not([data-sidebar-section-id="standalone"])'),
        );
        const onEditable = Boolean(el.closest('input, textarea, [contenteditable="true"]'));
        const hasSelection = Boolean(window.getSelection && window.getSelection().toString().trim());
        if (!onChatRow && !onProjectRow && !onEditable && !hasSelection) {
          e.preventDefault();
          e.stopPropagation();
          openSidebarBlankContextMenu(e.clientX, e.clientY);
          return;
        }
      }
    }
    closeFolderMenu();
    captureRow(e);
    scheduleMenuSync();
    setTimeout(scheduleMenuSync, 40);
    setTimeout(scheduleMenuSync, 140);
  }

  function onPointerDown(e) {
    const el = e.target;
    if (modalEl && el && modalEl.contains(el)) return;
    if (newChatMenuEl && el && newChatMenuEl.contains(el)) return;
    if (el && el.closest && el.closest('.cf-nc-trigger')) return;
    if (folderMenuEl && el && folderMenuEl.contains(el)) return;
    if (submenuEl && el && submenuEl.contains(el)) return;
    if (el && el.closest && el.closest('.cf-nm-wrap')) return;
    if (newChatMenuEl) closeNewChatMenu();
    if (folderMenuEl) closeFolderMenu();
    if (submenuEl) closeSubmenu();

    if (e.button === 0 && el && typeof el.closest === 'function') {
      const header = el.closest('.cf-sb-header');
      if (header && header.dataset.cfFolderId && (snapshot.folders || []).length > 1) {
        folderDrag = {
          folderId: header.dataset.cfFolderId,
          headerEl: header,
          container: header.parentElement,
          startY: e.clientY,
          active: false,
          dropLineEl: null,
          targetIdx: -1,
        };
        return;
      }
    }

    if (el && el.closest && (e.button === 2 || el.closest('[data-testid="conversation-kebab"]'))) {
      captureRow(e);
      scheduleMenuSync();
      setTimeout(scheduleMenuSync, 40);
    }
  }

  function onWindowBlur() {
    if (folderDrag) finishFolderDrag(false);
    closeNewChatMenu();
    closeFolderMenu();
    closeSubmenu();
  }

  function onSidebarScroll(e) {
    const el = e.target;
    if (el && el.nodeType === 1 && el.getAttribute && el.getAttribute('data-testid') === 'conversation-list-sidebar') {
      closeFolderMenu();
      closeSubmenu();
    }
  }

  function onKeyDown(e) {
    if (
      e.key === 'Enter' &&
      !e.shiftKey &&
      !e.isComposing &&
      pendingNewChatFolderId &&
      newChatPickerWasVisible &&
      e.target &&
      typeof e.target.closest === 'function' &&
      e.target.closest('.surface-composer, [data-testid="agent-input-box"], [data-testid="chat-composer"]') &&
      (e.target.textContent || e.target.value || '').trim().length > 0
    ) {
      armNewChatAssignment();
    }
    if (e.key === 'Escape') {
      if (folderDrag) finishFolderDrag(false);
      if (newChatMenuEl) closeNewChatMenu();
      if (modalEl) closeFolderModal();
      if (folderMenuEl) closeFolderMenu();
      if (submenuEl) closeSubmenu();
    }
  }

  const observer = new MutationObserver((muts) => {
    if (applyingSidebar) return;
    let needMenu = false;
    let needSidebar = false;
    let needNewChat = false;
    for (const m of muts) {
      if (m.type === 'attributes') {
        if (m.target === document.documentElement) {
          reportLocaleIfChanged();
          needSidebar = true;
          needNewChat = true;
          continue;
        }
        const el = m.target;
        if (el && el.nodeType === 1) {
          if (m.attributeName === 'data-project-selection') {
            needNewChat = true;
            continue;
          }
          if (m.attributeName === 'data-pinned') {
            needSidebar = true;
            continue;
          }
          if (el.dataset?.cfContainer === '1') {
            continue;
          }
          if (el.dataset?.sidebarSectionId === 'standalone') {
            if (el.dataset.cfModified !== '1') {
              needSidebar = true;
            }
            continue;
          }
          if (el.dataset?.sectionId === 'standalone') {
            needSidebar = true;
            continue;
          }
          if (el.dataset?.cfHeaderWrap === '1') {
            const hwPos = getComputedStyle(el).position;
            if (hwPos !== 'sticky' && el.style.transform && el.style.transform.includes('translateY')) {
              const ty = parseTranslateY(el.style.transform);
              const parentC = el.parentElement;
              if (parentC && String(ty) !== parentC.dataset.cfStandaloneStartY) {
                needSidebar = true;
              }
            }
          }
        }
        continue;
      }
      if (m.type === 'childList') {
        const added = m.addedNodes;
        for (let i = 0; i < added.length; i++) {
          const n = added[i];
          if (n.nodeType !== 1) continue;
          if (
            n.classList?.contains('cf-sb-header') ||
            n.classList?.contains('cf-sb-drop-line') ||
            n.classList?.contains('cf-nc-trigger') ||
            n.classList?.contains('cf-nc-menu') ||
            n.classList?.contains('cf-nm-wrap') ||
            n.classList?.contains('cf-nm-submenu') ||
            n.classList?.contains('cf-fm-backdrop')
          ) continue;
          if (n.dataset?.sidebarSectionId === 'standalone' || (n.querySelector && n.querySelector('[data-sidebar-section-id="standalone"]'))) {
            needSidebar = true;
          }
          if (
            n.getAttribute?.('data-testid') === 'project-selector-trigger' ||
            (n.querySelector && n.querySelector('[data-testid="project-selector-trigger"]')) ||
            armedNewChat
          ) {
            needNewChat = true;
          }
          if (document.querySelector(MARKER_SELECTOR) || submenuEl) {
            needMenu = true;
          }
        }
        if (m.removedNodes.length) {
          const targetEl = m.target;
          if (targetEl && targetEl.nodeType === 1 && targetEl.querySelector && targetEl.querySelector('[data-section-id="standalone"]')) {
            needSidebar = true;
          }
          if (newChatPickerWasVisible || armedNewChat) {
            needNewChat = true;
          }
        }
      }
    }
    if (needMenu) scheduleMenuSync();
    if (needSidebar) scheduleSidebarSync();
    if (needNewChat) scheduleNewChatSync();
  });

  injectStyles();
  document.addEventListener('click', onClickCapture, true);
  document.addEventListener('contextmenu', onContextMenu, true);
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('pointermove', onPointerMove, true);
  document.addEventListener('pointerup', onPointerUp, true);
  document.addEventListener('pointercancel', onPointerCancel, true);
  document.addEventListener('dragstart', onDragStartCapture, true);
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('scroll', onSidebarScroll, true);
  window.addEventListener('blur', onWindowBlur);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang', 'class', 'style'],
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-collapsed', 'style', 'data-pinned', 'data-project-selection'],
  });

  reportLocaleIfChanged();
  applySidebarGrouping();
  syncNewChatFolderPicker();

  window.__CHAT_FOLDERS_MENU_BRIDGE__ = {
    updateSnapshot(next) {
      snapshot = next || snapshot;
      if (
        awaitingNewChatFolderTs &&
        Date.now() - awaitingNewChatFolderTs < 5000 &&
        snapshot.lastCreatedFolderId &&
        (snapshot.folders || []).some((f) => f.id === snapshot.lastCreatedFolderId)
      ) {
        pendingNewChatFolderId = snapshot.lastCreatedFolderId;
        awaitingNewChatFolderTs = 0;
      }
      reportLocaleIfChanged();
      scheduleMenuSync();
      scheduleSidebarSync();
      scheduleNewChatSync();
    },
    getLocale() {
      return detectHostLocale();
    },
    dispose() {
      disposed = true;
      clearTimeout(refreshTimer);
      clearArmedNewChat(true);
      finishFolderDrag(false);
      closeNewChatMenu();
      closeSubmenu();
      closeFolderMenu();
      closeFolderModal();
      observer.disconnect();
      document.removeEventListener('click', onClickCapture, true);
      document.removeEventListener('contextmenu', onContextMenu, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerup', onPointerUp, true);
      document.removeEventListener('pointercancel', onPointerCancel, true);
      document.removeEventListener('dragstart', onDragStartCapture, true);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('scroll', onSidebarScroll, true);
      window.removeEventListener('blur', onWindowBlur);
      document.querySelectorAll('.cf-nm-wrap, .cf-nc-trigger').forEach((n) => n.remove());
      clearSidebarGrouping();
      restoreStandaloneChatDrag();
      const st = document.getElementById('cf-native-menu-styles');
      if (st) st.remove();
    },
  };
})();`;
}

export function startCdpBridge({ getSnapshot, onAction }) {
  const sessions = new Map();
  let stopped = false;
  let timer = null;

  async function attachTarget(target) {
    const id = target.id;
    if (!id || sessions.has(id) || !target.webSocketDebuggerUrl) return;
    if (typeof WebSocket !== 'function') return;

    let ws;
    try {
      ws = new WebSocket(target.webSocketDebuggerUrl);
    } catch {
      return;
    }

    const session = { ws, nextId: 1, ready: false, scriptId: '', pending: new Map() };
    sessions.set(id, session);

    const send = (method, params = {}) =>
      new Promise((resolve) => {
        if (ws.readyState !== WebSocket.OPEN) return resolve(null);
        const mid = session.nextId++;
        session.pending.set(mid, resolve);
        try {
          ws.send(JSON.stringify({ id: mid, method, params }));
        } catch {
          session.pending.delete(mid);
          resolve(null);
        }
      });
    session.send = send;

    ws.addEventListener('message', async (ev) => {
      let msg;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (msg.id && session.pending.has(msg.id)) {
        const done = session.pending.get(msg.id);
        session.pending.delete(msg.id);
        done(msg);
        return;
      }
      if (msg.method === 'Page.loadEventFired' && !stopped && session.ready) {
        try {
          await send('Runtime.addBinding', { name: BINDING_NAME });
          const fresh = await getSnapshot();
          await send('Runtime.evaluate', { expression: buildInjectedClientScript(fresh) });
        } catch { }
        return;
      }
      if (msg.method === 'Runtime.bindingCalled' && msg.params?.name === BINDING_NAME) {
        try {
          const parsed = JSON.parse(msg.params.payload || '{}');
          if (parsed && parsed.action) {
            await onAction(parsed.action, parsed.payload || {});
          }
        } catch (err) {
          console.error('[chat-folders] cdp action error:', err?.message || err);
        }
      }
    });

    const cleanup = () => {
      for (const resolve of session.pending.values()) resolve(null);
      session.pending.clear();
      sessions.delete(id);
    };
    ws.addEventListener('close', cleanup);
    ws.addEventListener('error', cleanup);

    await new Promise((resolve) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', resolve, { once: true });
    });
    if (stopped || ws.readyState !== WebSocket.OPEN) {
      cleanup();
      return;
    }

    await send('Runtime.enable');
    await send('Page.enable');
    await send('Runtime.addBinding', { name: BINDING_NAME });

    const snap = await getSnapshot();
    const script = buildInjectedClientScript(snap);
    const added = await send('Page.addScriptToEvaluateOnNewDocument', { source: script });
    session.scriptId = added?.result?.identifier || '';
    await send('Runtime.evaluate', { expression: script });
    session.ready = true;
  }

  async function scan() {
    if (stopped) return;
    const port = readCdpPort();
    if (!port) return;
    let targets;
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`, {
        signal: AbortSignal.timeout(2500),
      });
      if (!res.ok) return;
      targets = await res.json();
    } catch {
      return;
    }
    if (!Array.isArray(targets)) return;

    const activeMainTargets = targets.filter(
      (t) => t?.type === 'page' && typeof t.url === 'string' && MAIN_PAGE_RE.test(t.url),
    );
    const activeIds = new Set(activeMainTargets.map((t) => t.id));

    for (const [tid, s] of sessions.entries()) {
      if (!activeIds.has(tid)) {
        try { s.ws.close(); } catch { }
        sessions.delete(tid);
      }
    }

    for (const t of activeMainTargets) {
      if (!sessions.has(t.id)) {
        attachTarget(t).catch(() => { });
      }
    }
  }

  async function pushSnapshot(snap) {
    if (stopped || sessions.size === 0) return;
    const expr = `window.__CHAT_FOLDERS_MENU_BRIDGE__ && window.__CHAT_FOLDERS_MENU_BRIDGE__.updateSnapshot(${JSON.stringify(snap)});`;
    for (const s of sessions.values()) {
      if (s.ready && s.send) {
        s.send('Runtime.evaluate', { expression: expr }).catch(() => { });
      }
    }
  }

  async function stop() {
    stopped = true;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    const tasks = [];
    for (const s of sessions.values()) {
      if (s.ready && s.send) {
        if (s.scriptId) {
          tasks.push(s.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: s.scriptId }).catch(() => { }));
        }
        tasks.push(
          s.send('Runtime.evaluate', {
            expression: 'window.__CHAT_FOLDERS_MENU_BRIDGE__ && window.__CHAT_FOLDERS_MENU_BRIDGE__.dispose();',
          }).catch(() => { }),
        );
      }
    }
    if (tasks.length > 0) {
      await Promise.race([
        Promise.allSettled(tasks),
        new Promise((r) => setTimeout(r, 250)),
      ]);
    }
    for (const s of sessions.values()) {
      try { s.ws.close(); } catch { }
    }
    sessions.clear();
  }

  scan();
  timer = setInterval(scan, SCAN_INTERVAL_MS);
  if (typeof timer.unref === 'function') timer.unref();

  return { pushSnapshot, stop, getSessionCount: () => sessions.size };
}
