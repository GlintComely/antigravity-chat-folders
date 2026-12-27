import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startCdpBridge } from './cdp-bridge.mjs';
import { FOLDER_COLORS, FOLDER_ICONS } from './icons.mjs';
import { listLiveConversations } from './ls-client.mjs';
import { FolderStore } from './store.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const WEB_DIR = join(__dirname, 'web');
const MAX_BODY_BYTES = 1024 * 1024;
const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate' };

function readWebAsset(name) {
  return readFileSync(join(WEB_DIR, name), 'utf8');
}

function getCliArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && idx + 1 < process.argv.length ? process.argv[idx + 1] : '';
}

function timingSafeEq(a, b) {
  const ab = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

function isLoopbackHost(host) {
  if (!host) return true;
  const normalized = String(host).trim().toLowerCase();
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(normalized);
}

export function createService(options = {}) {
  const store = new FolderStore(options.dataDir);
  const fetchConvs = options.listConversations || listLiveConversations;
  let stateVersion = 1;
  let hostLocale = 'en';
  let lastProjectChatIds = [];
  let lastCreatedFolderId = '';
  let onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : null;

  function setOnStateChange(fn) {
    onStateChange = typeof fn === 'function' ? fn : null;
  }

  function buildCdpSnapshot() {
    const s = store.getState();
    return {
      folders: s.folders,
      assignments: s.assignments,
      unclassifiedCollapsed: s.unclassifiedCollapsed,
      chats: s.cachedChats,
      noProjectChatIds: s.cachedChats.map((c) => c.id),
      projectChatIds: lastProjectChatIds,
      lastCreatedFolderId,
      colors: FOLDER_COLORS,
      icons: FOLDER_ICONS,
    };
  }

  function notifyChanged() {
    stateVersion++;
    if (onStateChange) {
      Promise.resolve(onStateChange(buildCdpSnapshot())).catch(() => { });
    }
  }

  async function buildState(activeConversationId = '') {
    const live = await fetchConvs();
    if (live.ok) {
      store.syncCachedChats(live.conversations);
      lastProjectChatIds = Array.isArray(live.projectChatIds) ? live.projectChatIds : [];
    }
    const s = store.getState();
    const chats = live.ok ? live.conversations : s.cachedChats;
    return {
      ok: true,
      version: stateVersion,
      hostLocale,
      connected: live.ok,
      connectionNote: live.ok ? '' : (live.reason || 'offline'),
      dataFilePath: store.filePath,
      colors: FOLDER_COLORS,
      icons: FOLDER_ICONS,
      activeConversationId: typeof activeConversationId === 'string' ? activeConversationId : '',
      unclassifiedCollapsed: s.unclassifiedCollapsed,
      folders: s.folders,
      assignments: s.assignments,
      chats,
      excludedProjectCount: lastProjectChatIds.length,
    };
  }

  async function dispatch(pathname, method, data = {}) {
    const activeId = typeof data?.activeConversationId === 'string' ? data.activeConversationId : '';
    if (method === 'GET' && pathname === '/api/version') {
      return { ok: true, version: stateVersion };
    }
    if (method === 'GET' && pathname === '/api/state') {
      const st = await buildState(activeId);
      if (onStateChange) {
        Promise.resolve(onStateChange(buildCdpSnapshot())).catch(() => { });
      }
      return st;
    }
    if (method === 'GET' && pathname === '/api/export') {
      return { ok: true, backup: store.exportBackup() };
    }
    if (method === 'POST') {
      switch (pathname) {
        case '/api/folder/create': {
          const folder = store.createFolder(data?.name, data?.color, data?.icon);
          lastCreatedFolderId = folder.id;
          notifyChanged();
          return { ...(await buildState(activeId)), createdFolderId: folder.id };
        }
        case '/api/folder/update':
          store.updateFolder(String(data?.folderId || ''), {
            name: data?.name,
            color: data?.color,
            icon: data?.icon,
            collapsed: data?.collapsed,
          });
          notifyChanged();
          return await buildState(activeId);
        case '/api/folder/reorder':
          store.reorderFolders(data?.orderedIds);
          notifyChanged();
          return await buildState(activeId);
        case '/api/folder/delete':
          store.deleteFolder(String(data?.folderId || ''));
          notifyChanged();
          return await buildState(activeId);
        case '/api/chat/assign':
          store.assignChat(data?.chatId, data?.folderId ?? '');
          notifyChanged();
          return await buildState(activeId);
        case '/api/folder/add-chats':
          store.addChatsToFolder(String(data?.folderId || ''), data?.chatIds || []);
          notifyChanged();
          return await buildState(activeId);
        case '/api/ui/unclassified':
          store.setUnclassifiedCollapsed(Boolean(data?.collapsed));
          notifyChanged();
          return await buildState(activeId);
        case '/api/import':
          store.importBackup(data?.data, data?.mode === 'replace' ? 'replace' : 'merge');
          notifyChanged();
          return await buildState(activeId);
        default:
          break;
      }
    }
    throw new Error(`未知接口: ${method} ${pathname}`);
  }

  async function handleCdpAction(action, payload = {}) {
    if (action === 'setLocale') {
      const next = String(payload.locale || '').toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
      if (next !== hostLocale) {
        hostLocale = next;
        stateVersion++;
      }
      return;
    }
    if (action === 'refresh') {
      await buildState('');
      notifyChanged();
      return;
    }
    if (action === 'toggleCollapse') {
      store.updateFolder(String(payload.folderId || ''), { collapsed: Boolean(payload.collapsed) });
      notifyChanged();
      return;
    }
    if (action === 'toggleUnclassified') {
      store.setUnclassifiedCollapsed(Boolean(payload.collapsed));
      notifyChanged();
      return;
    }
    if (action === 'setAllCollapsed') {
      store.setAllCollapsed(Boolean(payload.collapsed));
      notifyChanged();
      return;
    }
    if (action === 'assign') {
      store.assignChat(payload.chatId, payload.folderId ?? '');
      notifyChanged();
      return;
    }
    if (action === 'addChats') {
      store.addChatsToFolder(String(payload.folderId || ''), payload.chatIds || []);
      notifyChanged();
      return;
    }
    if (action === 'createFolder') {
      const folder = store.createFolder(payload.name, payload.color, payload.icon || 'folder');
      lastCreatedFolderId = folder.id;
      notifyChanged();
      return;
    }
    if (action === 'createAndAssign') {
      const folder = store.createFolder(payload.name, payload.color, payload.icon || 'folder');
      lastCreatedFolderId = folder.id;
      if (payload.chatId) {
        store.assignChat(payload.chatId, folder.id);
      }
      notifyChanged();
      return;
    }
    if (action === 'updateFolder') {
      store.updateFolder(String(payload.folderId || ''), {
        name: payload.name,
        color: payload.color,
        icon: payload.icon,
        collapsed: typeof payload.collapsed === 'boolean' ? payload.collapsed : undefined,
      });
      notifyChanged();
      return;
    }
    if (action === 'reorderFolders') {
      store.reorderFolders(payload.orderedIds);
      notifyChanged();
      return;
    }
    if (action === 'deleteFolder') {
      store.deleteFolder(String(payload.folderId || ''));
      notifyChanged();
    }
  }

  return { store, buildState, buildCdpSnapshot, dispatch, handleCdpAction, setOnStateChange };
}

async function startWithSidecarSdk(service) {
  const { Response, SidecarApp } = await import('sidecar_sdk');
  const app = new SidecarApp();

  app.page('/', () =>
    new Response(readWebAsset('index.html'), {
      contentType: 'text/html; charset=utf-8',
      headers: NO_STORE,
    }));
  app.api('/styles.css', () => new Response(readWebAsset('styles.css'), { contentType: 'text/css; charset=utf-8', headers: NO_STORE }), 'GET');
  app.api('/app.js', () => new Response(readWebAsset('app.js'), { contentType: 'application/javascript; charset=utf-8', headers: NO_STORE }), 'GET');

  app.api('/api/version', (data) => service.dispatch('/api/version', 'GET', data || {}), 'GET');
  app.api('/api/state', (data) => service.dispatch('/api/state', 'GET', data || {}), 'GET');
  app.api('/api/export', (data) => service.dispatch('/api/export', 'GET', data || {}), 'GET');

  const postRoutes = [
    '/api/folder/create',
    '/api/folder/update',
    '/api/folder/reorder',
    '/api/folder/delete',
    '/api/chat/assign',
    '/api/folder/add-chats',
    '/api/ui/unclassified',
    '/api/import',
  ];
  for (const route of postRoutes) {
    app.api(route, async (data) => {
      try {
        return await service.dispatch(route, 'POST', data || {});
      } catch (err) {
        return { ok: false, error: err?.message || String(err) };
      }
    }, 'POST');
  }

  await app.run();

  // Warm state cache once before injecting native right-click menu bridge
  await service.buildState('').catch(() => { });
  const cdp = startCdpBridge({
    getSnapshot: async () => {
      await service.buildState('').catch(() => { });
      return service.buildCdpSnapshot();
    },
    onAction: service.handleCdpAction,
  });
  service.setOnStateChange((snap) => cdp.pushSnapshot(snap));

  return {
    close: async () => {
      await cdp.stop();
      return app.close?.();
    },
  };
}

export async function startStandalone(service, port = 0) {
  const token = randomBytes(20).toString('hex');
  const server = createServer((req, res) => {
    if (!isLoopbackHost(req.headers.host)) {
      res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden host' }));
      return;
    }
    const url = new URL(req.url || '/', 'http://127.0.0.1');

    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...NO_STORE });
      res.end(readWebAsset('index.html'));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/styles.css') {
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', ...NO_STORE });
      res.end(readWebAsset('styles.css'));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', ...NO_STORE });
      res.end(readWebAsset('app.js'));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/preload.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', ...NO_STORE });
      res.end(
        `window.sidecar = { conversationId: "", fetch: (p, init = {}) => { const h = new Headers(init.headers || {}); h.set("x-sidecar-token", ${JSON.stringify(token)}); return fetch(p, { ...init, headers: h }); } };`,
      );
      return;
    }

    if (url.pathname.startsWith('/api/')) {
      if (!timingSafeEq(req.headers['x-sidecar-token'], token)) {
        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Unauthorized' }));
        return;
      }
      if (req.method === 'GET') {
        service.dispatch(url.pathname, 'GET', {})
          .then((out) => {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', ...NO_STORE });
            res.end(JSON.stringify(out));
          })
          .catch((err) => {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, error: err?.message || String(err) }));
          });
        return;
      }
      if (req.method === 'POST') {
        let bytes = 0;
        const chunks = [];
        let aborted = false;
        req.on('data', (c) => {
          if (aborted) return;
          bytes += c.length;
          if (bytes > MAX_BODY_BYTES) {
            aborted = true;
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, error: 'Payload too large' }));
            req.destroy();
            return;
          }
          chunks.push(c);
        });
        req.on('end', () => {
          if (aborted) return;
          let payload = {};
          const raw = Buffer.concat(chunks).toString('utf8').trim();
          if (raw) {
            try {
              payload = JSON.parse(raw);
            } catch {
              res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ ok: false, error: '无效的 JSON 请求体' }));
              return;
            }
          }
          service.dispatch(url.pathname, 'POST', payload)
            .then((out) => {
              res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', ...NO_STORE });
              res.end(JSON.stringify(out));
            })
            .catch((err) => {
              res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ ok: false, error: err?.message || String(err) }));
            });
        });
        return;
      }
    }

    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise((resolveListen, rejectListen) => {
    server.on('error', rejectListen);
    server.listen(port, '127.0.0.1', resolveListen);
  });
  const addr = server.address();
  return {
    port: addr.port,
    token,
    url: `http://127.0.0.1:${addr.port}/`,
    close: () => new Promise((r) => server.close(() => r())),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const service = createService();
  const forceStandalone = process.argv.includes('--standalone');
  const hasHostPort = Boolean(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT);

  if (!forceStandalone && hasHostPort) {
    startWithSidecarSdk(service)
      .then((handle) => {
        let closing = false;
        const onExit = () => {
          if (closing) return;
          closing = true;
          Promise.resolve(handle.close?.()).finally(() => process.exit(0));
        };
        process.on('SIGTERM', onExit);
        process.on('SIGINT', onExit);
      })
      .catch((err) => {
        console.error('[chat-folders] sidecar startup failed:', err);
        process.exit(1);
      });
  } else {
    const portArg = Number(getCliArg('--port') || 0);
    startStandalone(service, Number.isInteger(portArg) && portArg >= 0 ? portArg : 0)
      .then((info) => {
        console.log(`[chat-folders] standalone listening at ${info.url}`);
        const onExit = () => Promise.resolve(info.close()).finally(() => process.exit(0));
        process.on('SIGTERM', onExit);
        process.on('SIGINT', onExit);
      })
      .catch((err) => {
        console.error('[chat-folders] standalone startup failed:', err);
        process.exit(1);
      });
  }
}
