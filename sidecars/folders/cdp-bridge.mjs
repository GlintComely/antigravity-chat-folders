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

  let snapshot = ${snapJson};
  let targetChatId = '';
  let targetIsStandalone = false;
  let targetTs = 0;
  let disposed = false;
  let submenuEl = null;
  let submenuTimer = null;
  let pendingAnchor = null;
  let creatingInline = false;
  let syncRaf = 0;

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
    if (!hex || typeof hex !== 'string') return 'rgba(59,130,246,' + alpha + ')';
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return 'rgba(59,130,246,' + alpha + ')';
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function makeIconSvg(iconId, color, size) {
    const icons = snapshot.icons || [];
    const hit = icons.find((i) => i.id === iconId) || icons[0] || { paths: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z'] };
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size || 14));
    svg.setAttribute('height', String(size || 14));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', color || 'currentColor');
    svg.setAttribute('stroke-width', '1.9');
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
      '.cf-nm-input:focus { border-color: #3b82f6; }',
      '.cf-nm-swatches { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }',
      '.cf-nm-swatch { width: 16px; height: 16px; border-radius: 999px; border: none; padding: 0; cursor: pointer; }',
      '.cf-nm-swatch.is-selected { box-shadow: 0 0 0 2px var(--cf-bg), 0 0 0 3.5px var(--cf-text); }',
      '.cf-nm-btns { display: flex; justify-content: flex-end; gap: 5px; }',
      '.cf-nm-btn { border: 1px solid var(--cf-border-strong); background: transparent; color: var(--cf-text); font-size: 11.5px; padding: 3px 9px; border-radius: 6px; cursor: pointer; }',
      '.cf-nm-btn.primary { background: #3b82f6; border-color: #3b82f6; color: #fff; }',
    ].join('\\n');
    document.head.appendChild(style);
  }

  function applyThemeVars(el) {
    const dark = detectDark();
    el.style.setProperty('--cf-bg', dark ? '#1f2229' : '#ffffff');
    el.style.setProperty('--cf-input-bg', dark ? '#14161a' : '#f8f9fb');
    el.style.setProperty('--cf-text', dark ? '#e5e7eb' : '#111827');
    el.style.setProperty('--cf-muted', dark ? '#9ca3af' : '#6b7280');
    el.style.setProperty('--cf-hover', dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)');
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
    const projIds = snapshot.projectChatIds || [];
    if (projIds.includes(chatId)) return false;
    const noProjIds = snapshot.noProjectChatIds || [];
    if (noProjIds.includes(chatId)) return true;
    // Fallback for brand-new standalone chat created after last snapshot
    return Boolean(isStandaloneDom);
  }

  function displayColor(hex) {
    const dark = detectDark();
    if (dark && hex && hex.toLowerCase() === '#1f2937') return '#e5e7eb';
    return hex || '#0077f0';
  }

  function makeBadge(iconId, color) {
    const c = displayColor(color);
    const badge = document.createElement('span');
    badge.className = 'cf-nm-badge';
    badge.style.background = hexToRgba(c, detectDark() ? 0.22 : 0.14);
    badge.appendChild(makeIconSvg(iconId, c, 13));
    return badge;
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
      head.textContent = '移动到文件夹';
      menu.appendChild(head);

      const folders = snapshot.folders || [];
      const curFid = (snapshot.assignments || {})[chatId] || '';

      if (folders.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'cf-nm-empty';
        empty.textContent = '还没有文件夹';
        menu.appendChild(empty);
      } else {
        for (const f of folders) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cf-nm-item';
          btn.appendChild(makeBadge(f.icon || 'folder', f.color));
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
        rmBtn.textContent = '移出到「未分类」';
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
      cLbl.textContent = '＋ 新建文件夹并放入…';
      createBtn.appendChild(cLbl);
      createBtn.addEventListener('click', () => {
        renderInlineCreate();
      });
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
      head.textContent = '新建文件夹并移入此对话';
      box.appendChild(head);

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'cf-nm-input';
      input.maxLength = 48;
      input.placeholder = '输入文件夹名称…';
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
        if (!name) {
          input.focus();
          return;
        }
        callHost('createAndAssign', { name, color: pickedColor, icon: 'folder', chatId });
        closeSubmenu();
        closeHostMenus(popup);
      };

      input.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.isComposing) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          submit();
        } else if (e.key === 'Escape') {
          renderList();
        }
      });

      const btns = document.createElement('div');
      btns.className = 'cf-nm-btns';
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'cf-nm-btn';
      cancel.textContent = '返回';
      cancel.addEventListener('click', renderList);
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'cf-nm-btn primary';
      ok.textContent = '创建';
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
      lbl.textContent = '移动到文件夹';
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
      if (delItem) {
        listContainer.insertBefore(wrap, delItem);
      } else {
        listContainer.appendChild(wrap);
      }
    }
  }

  function scheduleSync() {
    if (syncRaf || disposed) return;
    syncRaf = requestAnimationFrame(() => {
      syncRaf = 0;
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
    scheduleSync();
    setTimeout(scheduleSync, 40);
    setTimeout(scheduleSync, 140);
  }

  function onPointerDown(e) {
    const el = e.target;
    if (submenuEl && el && submenuEl.contains(el)) return;
    if (el && el.closest && el.closest('.cf-nm-wrap')) return;
    if (submenuEl) closeSubmenu();
    if (el && el.closest && (e.button === 2 || el.closest('[data-testid="conversation-kebab"]'))) {
      captureRow(e);
      scheduleSync();
      setTimeout(scheduleSync, 40);
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && submenuEl) {
      closeSubmenu();
    }
  }

  const observer = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'childList' && (m.addedNodes.length || m.removedNodes.length)) {
        if (document.querySelector(MARKER_SELECTOR) || submenuEl) {
          scheduleSync();
          return;
        }
      }
    }
  });

  injectStyles();
  document.addEventListener('contextmenu', onContextMenu, true);
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeyDown, true);
  observer.observe(document.body, { childList: true, subtree: true });

  window.__CHAT_FOLDERS_MENU_BRIDGE__ = {
    updateSnapshot(next) {
      snapshot = next || snapshot;
      scheduleSync();
    },
    dispose() {
      disposed = true;
      closeSubmenu();
      observer.disconnect();
      document.removeEventListener('contextmenu', onContextMenu, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      document.querySelectorAll('.cf-nm-wrap').forEach((n) => n.remove());
      const st = document.getElementById('cf-native-menu-styles');
      if (st) st.remove();
    },
  };
})();`;
}

export function startCdpBridge({ getSnapshot, onAction }) {
  const sessions = new Map(); // targetId -> { ws, ready, nextId, pending }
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
