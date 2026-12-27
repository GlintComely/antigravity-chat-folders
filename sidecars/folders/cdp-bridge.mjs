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
      inlineTitle: '新建文件夹并移入此对话',
      inlinePlaceholder: '输入文件夹名称…',
      back: '返回',
      create: '创建',
      toggleHint: '点击展开/折叠文件夹',
    },
    en: {
      moveToFolder: 'Move to folder',
      unclassified: 'Unclassified',
      noFolders: 'No folders yet',
      removeFromFolder: 'Remove from folder',
      newAndAssign: '+ New folder & move…',
      inlineTitle: 'New folder & move chat',
      inlinePlaceholder: 'Folder name…',
      back: 'Back',
      create: 'Create',
      toggleHint: 'Expand / collapse folder',
    },
  };

  let snapshot = ${snapJson};
  let targetChatId = '';
  let targetIsStandalone = false;
  let targetTs = 0;
  let draggingRowId = '';
  let lastReportedLocale = '';
  let disposed = false;
  let submenuEl = null;
  let submenuTimer = null;
  let pendingAnchor = null;
  let creatingInline = false;
  let menuRaf = 0;
  let sidebarRaf = 0;
  let applyingSidebar = false;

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

  function t(key) {
    const loc = detectHostLocale();
    return (STRINGS[loc] || STRINGS.en)[key] || STRINGS.en[key] || key;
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
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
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

  function makeChevronSvg(collapsed) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '12');
    svg.setAttribute('height', '12');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.style.flexShrink = '0';
    svg.style.transition = 'transform 120ms ease';
    svg.style.transform = collapsed ? 'rotate(0deg)' : 'rotate(90deg)';
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', 'M9 6l6 6-6 6');
    svg.appendChild(p);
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

  function injectStyles() {
    let style = document.getElementById('cf-native-menu-styles');
    if (style) style.remove();
    style = document.createElement('style');
    style.id = 'cf-native-menu-styles';
    style.textContent = [
      '.cf-nm-sep { height: 1px; margin: 4px 6px; background: var(--cf-border); }',
      '.cf-nm-item { display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box; padding: 6px 10px; border: none; border-radius: 6px; background: transparent; color: var(--cf-text); font: 400 13px/1.35 system-ui, -apple-system, "Segoe UI", "Microsoft YaHei UI", sans-serif; cursor: pointer; text-align: left; }',
      '.cf-nm-item:hover, .cf-nm-item.is-open { background: var(--cf-hover); }',
      '.cf-nm-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.cf-nm-meta { font-size: 11px; color: var(--cf-muted); max-width: 78px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.cf-nm-submenu { position: fixed; z-index: 2147483000; min-width: 196px; max-width: 248px; max-height: 320px; overflow-y: auto; padding: 5px; border-radius: 10px; background: var(--cf-bg); border: 1px solid var(--cf-border); box-shadow: var(--cf-shadow); font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei UI", sans-serif; }',
      '.cf-nm-badge { width: 20px; height: 20px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }',
      '.cf-nm-head { font-size: 11px; color: var(--cf-muted); padding: 4px 8px 3px; }',
      '.cf-nm-empty { font-size: 11.5px; color: var(--cf-muted); padding: 6px 8px; }',
      '.cf-nm-inline { padding: 6px; display: flex; flex-direction: column; gap: 7px; }',
      '.cf-nm-input { width: 100%; box-sizing: border-box; height: 28px; padding: 0 8px; border-radius: 6px; border: 1px solid var(--cf-border-strong); background: var(--cf-input-bg); color: var(--cf-text); font-size: 12px; outline: none; }',
      '.cf-nm-input:focus { border-color: #0077f0; }',
      '.cf-nm-swatches { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }',
      '.cf-nm-swatch { width: 16px; height: 16px; border-radius: 999px; border: none; padding: 0; cursor: pointer; }',
      '.cf-nm-swatch.is-selected { box-shadow: 0 0 0 2px var(--cf-bg), 0 0 0 3.5px var(--cf-text); }',
      '.cf-nm-btns { display: flex; justify-content: flex-end; gap: 5px; }',
      '.cf-nm-btn { border: 1px solid var(--cf-border-strong); background: transparent; color: var(--cf-text); font-size: 11.5px; padding: 3px 9px; border-radius: 6px; cursor: pointer; }',
      '.cf-nm-btn.primary { background: #0077f0; border-color: #0077f0; color: #fff; }',
      /* Native sidebar folder headers */
      '.cf-sb-header { position: absolute; top: 0; left: 0; width: 100%; height: 28px; box-sizing: border-box; display: flex; align-items: center; gap: 6px; padding: 0 8px 0 6px; border-radius: 8px; cursor: pointer; user-select: none; z-index: 5; font: 500 12.5px/1 system-ui, -apple-system, "Segoe UI", "Microsoft YaHei UI", sans-serif; color: var(--cf-text); transition: background 100ms ease, outline-color 100ms ease; }',
      '.cf-sb-header:hover { background: var(--cf-hover); }',
      '.cf-sb-header.is-unclassified { height: 26px; color: var(--cf-muted); font-size: 11.5px; font-weight: 500; }',
      '.cf-sb-header.is-drop-target { background: var(--cf-drop); outline: 1.5px dashed #0077f0; outline-offset: -1.5px; }',
      '.cf-sb-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.cf-sb-count { font-size: 11px; color: var(--cf-muted); flex-shrink: 0; padding-right: 2px; }',
    ].join('\\n');
    document.head.appendChild(style);
  }

  function applyThemeVars(el) {
    const dark = detectDark();
    el.style.setProperty('--cf-bg', dark ? '#1f2229' : '#ffffff');
    el.style.setProperty('--cf-input-bg', dark ? '#14161a' : '#f8f9fb');
    el.style.setProperty('--cf-text', dark ? '#e5e7eb' : '#18181b');
    el.style.setProperty('--cf-muted', dark ? '#9ca3af' : '#71717a');
    el.style.setProperty('--cf-hover', dark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.055)');
    el.style.setProperty('--cf-drop', dark ? 'rgba(96,165,250,0.16)' : 'rgba(0,119,240,0.10)');
    el.style.setProperty('--cf-border', dark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)');
    el.style.setProperty('--cf-border-strong', dark ? 'rgba(255,255,255,0.20)' : 'rgba(15,23,42,0.18)');
    el.style.setProperty('--cf-shadow', dark ? '0 12px 32px rgba(0,0,0,0.5), 0 2px 6px rgba(0,0,0,0.35)' : '0 10px 28px rgba(15,23,42,0.14), 0 2px 6px rgba(15,23,42,0.08)');
  }

  function callHost(action, payload) {
    try {
      const fn = window[BINDING];
      if (typeof fn === 'function') {
        fn(JSON.stringify({ action, payload }));
      }
    } catch {}
  }

  // ---- Native Sidebar Folder Grouping ----
  function parseTranslateY(transformStr) {
    const m = String(transformStr || '').match(/translateY\\(\\s*(-?[\\d.]+)px\\s*\\)/i);
    return m ? parseFloat(m[1]) : 0;
  }

  function clearSidebarGrouping() {
    document.querySelectorAll('.cf-sb-header').forEach((n) => n.remove());
    document.querySelectorAll('[data-cf-modified="1"]').forEach((row) => {
      if (row.dataset.cfOrigTransform !== undefined) {
        row.style.transform = row.dataset.cfOrigTransform;
        delete row.dataset.cfOrigTransform;
      }
      row.style.display = row.dataset.cfOrigDisplay || '';
      delete row.dataset.cfOrigDisplay;
      row.style.paddingLeft = row.dataset.cfOrigPaddingLeft || '';
      delete row.dataset.cfOrigPaddingLeft;
      row.style.boxSizing = row.dataset.cfOrigBoxSizing || '';
      delete row.dataset.cfOrigBoxSizing;
      delete row.dataset.cfExpectedTransform;
      delete row.dataset.cfModified;
    });
    document.querySelectorAll('[data-cf-container="1"]').forEach((c) => {
      if (c.dataset.cfOrigHeight !== undefined) {
        c.style.height = c.dataset.cfOrigHeight;
        delete c.dataset.cfOrigHeight;
      }
      delete c.dataset.cfExpectedHeight;
      delete c.dataset.cfContainer;
    });
  }

  function buildSidebarHeader(key, { name, icon, color, count, collapsed, isUnclassified, folderId }) {
    const el = document.createElement('div');
    el.className = 'cf-sb-header' + (isUnclassified ? ' is-unclassified' : '');
    el.dataset.cfKey = key;
    if (folderId) el.dataset.cfFolderId = folderId;
    el.title = t('toggleHint');
    applyThemeVars(el);

    el.appendChild(makeChevronSvg(collapsed));
    if (!isUnclassified) {
      el.appendChild(makeBadge(icon || 'folder', color, 18));
    }

    const nameEl = document.createElement('span');
    nameEl.className = 'cf-sb-name';
    nameEl.textContent = name;
    el.appendChild(nameEl);

    const cntEl = document.createElement('span');
    cntEl.className = 'cf-sb-count';
    cntEl.textContent = String(count);
    el.appendChild(cntEl);

    el.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isUnclassified) {
        const next = !snapshot.unclassifiedCollapsed;
        snapshot.unclassifiedCollapsed = next;
        applySidebarGrouping();
        callHost('toggleUnclassified', { collapsed: next });
      } else if (folderId) {
        const f = (snapshot.folders || []).find((x) => x.id === folderId);
        if (f) {
          const next = !f.collapsed;
          f.collapsed = next;
          applySidebarGrouping();
          callHost('toggleCollapse', { folderId, collapsed: next });
        }
      }
    });

    el.addEventListener('dragover', (e) => {
      if (!draggingRowId) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      el.classList.add('is-drop-target');
    });
    el.addEventListener('dragleave', (e) => {
      if (!el.contains(e.relatedTarget)) el.classList.remove('is-drop-target');
    });
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      el.classList.remove('is-drop-target');
      const cid = draggingRowId || (e.dataTransfer && e.dataTransfer.getData('text/plain')) || '';
      draggingRowId = '';
      if (!cid) return;
      const targetFid = isUnclassified ? '' : folderId;
      snapshot.assignments = snapshot.assignments || {};
      if (targetFid) snapshot.assignments[cid] = targetFid;
      else delete snapshot.assignments[cid];
      applySidebarGrouping();
      callHost('assign', { chatId: cid, folderId: targetFid });
    });

    return el;
  }

  function applySidebarGrouping() {
    if (disposed || applyingSidebar) return;
    applyingSidebar = true;
    try {
      const folders = snapshot.folders || [];
      const headerEl = document.querySelector('[data-testid="section-header"][data-section-id="standalone"]');
      if (!headerEl || !headerEl.parentElement || !headerEl.parentElement.parentElement) {
        return;
      }
      const headerWrap = headerEl.parentElement;
      const container = headerWrap.parentElement;

      if (folders.length === 0) {
        clearSidebarGrouping();
        return;
      }

      // Skip if standalone section is collapsed natively
      const isSectionCollapsed = headerEl.getAttribute('data-collapsed') === 'true';
      const rowEls = Array.from(container.querySelectorAll(':scope > [data-sidebar-section-id="standalone"][data-sidebar-row-id]'));

      // Remove old folder headers inside container
      container.querySelectorAll(':scope > .cf-sb-header').forEach((n) => n.remove());

      if (isSectionCollapsed) {
        return;
      }

      // Sort by original virtual index so chats keep recency order inside each folder
      rowEls.sort((a, b) => Number(a.dataset.index || 0) - Number(b.dataset.index || 0));

      const startY = parseTranslateY(headerWrap.style.transform);
      const headerH = headerWrap.getBoundingClientRect().height || 24;
      let y = startY + headerH + 2;

      const assignments = snapshot.assignments || {};
      const validFolderIds = new Set(folders.map((f) => f.id));
      const grouped = new Map(folders.map((f) => [f.id, []]));
      const unclassified = [];

      for (const row of rowEls) {
        const cid = row.getAttribute('data-sidebar-row-id') || '';
        const fid = assignments[cid];
        if (fid && validFolderIds.has(fid)) {
          grouped.get(fid).push(row);
        } else {
          unclassified.push(row);
        }
      }

      // Ensure container has recorded original height
      if (!container.dataset.cfContainer) {
        container.dataset.cfContainer = '1';
        container.dataset.cfOrigHeight = container.style.height || '';
      }

      const markAndPosition = (row, topY, indentPx) => {
        if (!row.dataset.cfModified) {
          row.dataset.cfModified = '1';
          row.dataset.cfOrigTransform = row.style.transform || '';
          row.dataset.cfOrigDisplay = row.style.display || '';
          row.dataset.cfOrigPaddingLeft = row.style.paddingLeft || '';
          row.dataset.cfOrigBoxSizing = row.style.boxSizing || '';
        }
        const targetTransform = 'translateY(' + topY + 'px)';
        if (row.style.display !== '') row.style.display = '';
        if (row.style.transform !== targetTransform) row.style.transform = targetTransform;
        row.dataset.cfExpectedTransform = targetTransform;
        const padStr = indentPx ? indentPx + 'px' : '';
        if (row.style.paddingLeft !== padStr) row.style.paddingLeft = padStr;
        if (row.style.boxSizing !== 'border-box') row.style.boxSizing = 'border-box';
      };

      const hideRow = (row) => {
        if (!row.dataset.cfModified) {
          row.dataset.cfModified = '1';
          row.dataset.cfOrigTransform = row.style.transform || '';
          row.dataset.cfOrigDisplay = row.style.display || '';
          row.dataset.cfOrigPaddingLeft = row.style.paddingLeft || '';
          row.dataset.cfOrigBoxSizing = row.style.boxSizing || '';
        }
        if (row.style.display !== 'none') row.style.display = 'none';
      };

      for (const f of folders) {
        const rows = grouped.get(f.id) || [];
        const hNode = buildSidebarHeader('folder:' + f.id, {
          name: f.name,
          icon: f.icon,
          color: f.color,
          count: rows.length,
          collapsed: Boolean(f.collapsed),
          isUnclassified: false,
          folderId: f.id,
        });
        hNode.style.transform = 'translateY(' + y + 'px)';
        container.appendChild(hNode);
        y += 28;

        if (f.collapsed) {
          for (const row of rows) hideRow(row);
        } else {
          for (const row of rows) {
            markAndPosition(row, y, 12);
            const rh = row.getBoundingClientRect().height || 33;
            y += Math.max(28, Math.round(rh));
          }
          if (rows.length > 0) y += 2;
        }
      }

      if (unclassified.length > 0) {
        const uCollapsed = Boolean(snapshot.unclassifiedCollapsed);
        const uNode = buildSidebarHeader('unclassified', {
          name: t('unclassified'),
          count: unclassified.length,
          collapsed: uCollapsed,
          isUnclassified: true,
          folderId: '',
        });
        uNode.style.transform = 'translateY(' + y + 'px)';
        container.appendChild(uNode);
        y += 26;

        if (uCollapsed) {
          for (const row of unclassified) hideRow(row);
        } else {
          for (const row of unclassified) {
            markAndPosition(row, y, 4);
            const rh = row.getBoundingClientRect().height || 33;
            y += Math.max(28, Math.round(rh));
          }
        }
      }

      const desiredH = Math.ceil(y + 8) + 'px';
      container.dataset.cfExpectedHeight = desiredH;
      if (container.style.height !== desiredH) {
        container.style.height = desiredH;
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
    });
  }

  // ---- Native Context Menu Injection ----
  function closeHostMenus(popup) {
    try {
      if (popup) {
        popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    } catch {}
  }

  function closeSubmenu() {
    clearTimeout(submenuTimer);
    creatingInline = false;
    if (submenuEl) {
      submenuEl.remove();
      submenuEl = null;
    }
    if (pendingAnchor) {
      pendingAnchor.classList.remove('is-open');
      pendingAnchor = null;
    }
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
    if (left + mr.width > window.innerWidth - 8) {
      left = Math.max(8, ar.left - mr.width - 4);
    }
    let top = ar.top - 4;
    if (top + mr.height > window.innerHeight - 8) {
      top = Math.max(8, window.innerHeight - mr.height - 8);
    }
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
      input.placeholder = t('inlinePlaceholder');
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
          s.addEventListener('click', () => {
            pickedColor = hex;
            drawSwatches();
          });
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
      if (curFolder) {
        trigger.appendChild(makeIconSvg(curFolder.icon || 'folder', displayColor(curFolder.color), 14));
      } else {
        trigger.appendChild(makeIconSvg('folder', 'currentColor', 14));
      }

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

  function onContextMenu(e) {
    captureRow(e);
    scheduleMenuSync();
    setTimeout(scheduleMenuSync, 40);
    setTimeout(scheduleMenuSync, 140);
  }

  function onPointerDown(e) {
    const el = e.target;
    if (submenuEl && el && submenuEl.contains(el)) return;
    if (el && el.closest && el.closest('.cf-nm-wrap')) return;
    if (submenuEl) closeSubmenu();
    if (el && el.closest && (e.button === 2 || el.closest('[data-testid="conversation-kebab"]'))) {
      captureRow(e);
      scheduleMenuSync();
      setTimeout(scheduleMenuSync, 40);
    }
  }

  function onDragStart(e) {
    const el = e.target;
    if (!el || typeof el.closest !== 'function') return;
    const row = el.closest('[data-sidebar-section-id="standalone"][data-sidebar-row-id]');
    if (!row) return;
    draggingRowId = row.getAttribute('data-sidebar-row-id') || '';
  }

  function onDragEnd() {
    draggingRowId = '';
    document.querySelectorAll('.cf-sb-header.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && submenuEl) closeSubmenu();
  }

  const observer = new MutationObserver((muts) => {
    if (applyingSidebar) return;
    let needMenu = false;
    let needSidebar = false;
    for (const m of muts) {
      if (m.type === 'attributes') {
        if (m.target === document.documentElement) {
          reportLocaleIfChanged();
          needSidebar = true;
          continue;
        }
        const el = m.target;
        if (el && el.nodeType === 1) {
          if (el.dataset?.cfContainer === '1') {
            if (el.dataset.cfExpectedHeight && el.style.height !== el.dataset.cfExpectedHeight) {
              needSidebar = true;
            }
            continue;
          }
          if (el.dataset?.sidebarSectionId === 'standalone') {
            if (el.dataset.cfModified === '1') {
              if (el.style.display !== 'none' && el.dataset.cfExpectedTransform && el.style.transform !== el.dataset.cfExpectedTransform) {
                needSidebar = true;
              }
            } else {
              needSidebar = true;
            }
            continue;
          }
          if (el.dataset?.sectionId === 'standalone') {
            needSidebar = true;
          }
        }
        continue;
      }
      if (m.type === 'childList') {
        const added = m.addedNodes;
        for (let i = 0; i < added.length; i++) {
          const n = added[i];
          if (n.nodeType !== 1) continue;
          if (n.classList?.contains('cf-sb-header') || n.classList?.contains('cf-nm-wrap') || n.classList?.contains('cf-nm-submenu')) continue;
          if (n.dataset?.sidebarSectionId === 'standalone' || (n.querySelector && n.querySelector('[data-sidebar-section-id="standalone"]'))) {
            needSidebar = true;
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
        }
      }
    }
    if (needMenu) scheduleMenuSync();
    if (needSidebar) scheduleSidebarSync();
  });

  injectStyles();
  document.addEventListener('contextmenu', onContextMenu, true);
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('dragstart', onDragStart, true);
  document.addEventListener('dragend', onDragEnd, true);
  document.addEventListener('keydown', onKeyDown, true);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang', 'class', 'style'],
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-collapsed', 'style'],
  });

  reportLocaleIfChanged();
  applySidebarGrouping();

  window.__CHAT_FOLDERS_MENU_BRIDGE__ = {
    updateSnapshot(next) {
      snapshot = next || snapshot;
      reportLocaleIfChanged();
      scheduleMenuSync();
      scheduleSidebarSync();
    },
    getLocale() {
      return detectHostLocale();
    },
    dispose() {
      disposed = true;
      closeSubmenu();
      observer.disconnect();
      document.removeEventListener('contextmenu', onContextMenu, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('dragstart', onDragStart, true);
      document.removeEventListener('dragend', onDragEnd, true);
      document.removeEventListener('keydown', onKeyDown, true);
      document.querySelectorAll('.cf-nm-wrap').forEach((n) => n.remove());
      clearSidebarGrouping();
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

    const session = { ws, nextId: 1, ready: false, pending: new Map() };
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
    await send('Page.addScriptToEvaluateOnNewDocument', { source: script });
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

  function stop() {
    stopped = true;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    for (const s of sessions.values()) {
      if (s.ready && s.send) {
        s.send('Runtime.evaluate', {
          expression: 'window.__CHAT_FOLDERS_MENU_BRIDGE__ && window.__CHAT_FOLDERS_MENU_BRIDGE__.dispose();',
        }).catch(() => { });
      }
      try { s.ws.close(); } catch { }
    }
    sessions.clear();
  }

  scan();
  timer = setInterval(scan, SCAN_INTERVAL_MS);
  if (typeof timer.unref === 'function') timer.unref();

  return { pushSnapshot, stop, getSessionCount: () => sessions.size };
}
