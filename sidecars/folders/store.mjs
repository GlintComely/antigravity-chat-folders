import { randomBytes } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export const FOLDER_COLORS = Object.freeze([
  '#3b82f6', // 蓝
  '#6366f1', // 靛
  '#10b981', // 绿
  '#f59e0b', // 琥珀
  '#ef4444', // 红
  '#8b5cf6', // 紫
  '#06b6d4', // 青
  '#64748b', // 灰
]);

const DEFAULT_COLOR = FOLDER_COLORS[0];
const MAX_FOLDER_NAME = 48;
const MAX_CACHED_CHATS = 1000;

export function resolveDefaultDataDir() {
  return (
    process.env.CHAT_FOLDERS_DATA_DIR ||
    process.env.PLUGIN_DATA ||
    join(homedir(), '.gemini', 'antigravity', 'plugin_data', 'chat-folders')
  );
}

function normalizeColor(value) {
  if (typeof value !== 'string') return DEFAULT_COLOR;
  const trimmed = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(trimmed)) return trimmed;
  return DEFAULT_COLOR;
}

function normalizeName(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, MAX_FOLDER_NAME);
}

function sanitizeChat(chat) {
  if (!chat || typeof chat !== 'object') return null;
  const id = typeof chat.id === 'string' ? chat.id.trim() : '';
  if (!id) return null;
  return {
    id,
    title: typeof chat.title === 'string' && chat.title.trim() ? chat.title.trim() : id.slice(0, 8),
    updateTime: typeof chat.updateTime === 'string' ? chat.updateTime : '',
    runState: typeof chat.runState === 'string' ? chat.runState : 'RUN_STATE_IDLE',
  };
}

function emptyState() {
  return {
    version: 1,
    unclassifiedCollapsed: false,
    folders: [],
    assignments: {},
    cachedChats: [],
  };
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') return emptyState();
  const seenIds = new Set();
  const folders = [];
  if (Array.isArray(raw.folders)) {
    for (const item of raw.folders) {
      if (!item || typeof item !== 'object') continue;
      const id = typeof item.id === 'string' ? item.id.trim() : '';
      const name = normalizeName(item.name);
      if (!id || !name || seenIds.has(id)) continue;
      seenIds.add(id);
      folders.push({
        id,
        name,
        color: normalizeColor(item.color),
        collapsed: Boolean(item.collapsed),
      });
    }
  }

  const assignments = {};
  if (raw.assignments && typeof raw.assignments === 'object') {
    for (const [chatId, folderId] of Object.entries(raw.assignments)) {
      if (typeof chatId !== 'string' || !chatId.trim()) continue;
      if (typeof folderId !== 'string' || !seenIds.has(folderId)) continue;
      assignments[chatId.trim()] = folderId;
    }
  }

  const cachedChats = [];
  if (Array.isArray(raw.cachedChats)) {
    const seenChats = new Set();
    for (const c of raw.cachedChats) {
      const clean = sanitizeChat(c);
      if (!clean || seenChats.has(clean.id)) continue;
      seenChats.add(clean.id);
      cachedChats.push(clean);
      if (cachedChats.length >= MAX_CACHED_CHATS) break;
    }
  }

  return {
    version: 1,
    unclassifiedCollapsed: Boolean(raw.unclassifiedCollapsed),
    folders,
    assignments,
    cachedChats,
  };
}

export class FolderStore {
  constructor(dataDir = resolveDefaultDataDir()) {
    this.dataDir = dataDir;
    this.filePath = join(dataDir, 'folders.json');
    this._state = this._load();
  }

  _load() {
    if (!existsSync(this.filePath)) return emptyState();
    try {
      const text = readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(text);
      return normalizeState(parsed);
    } catch {
      // Preserve unreadable file for manual recovery instead of silently destroying it
      try {
        const bak = `${this.filePath}.corrupt-${Date.now()}.bak`;
        copyFileSync(this.filePath, bak);
      } catch { }
      return emptyState();
    }
  }

  _save() {
    mkdirSync(dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
    writeFileSync(tmp, JSON.stringify(this._state, null, 2), { encoding: 'utf8', mode: 0o600 });
    try { chmodSync(tmp, 0o600); } catch { }
    renameSync(tmp, this.filePath);
  }

  getState() {
    return {
      version: 1,
      unclassifiedCollapsed: this._state.unclassifiedCollapsed,
      folders: this._state.folders.map((f) => ({ ...f })),
      assignments: { ...this._state.assignments },
      cachedChats: this._state.cachedChats.map((c) => ({ ...c })),
    };
  }

  createFolder(name, color) {
    const cleanName = normalizeName(name);
    if (!cleanName) throw new Error('文件夹名称不能为空');
    const id = `f_${randomBytes(6).toString('hex')}`;
    const folder = {
      id,
      name: cleanName,
      color: normalizeColor(color),
      collapsed: false,
    };
    this._state.folders.push(folder);
    this._save();
    return { ...folder };
  }

  updateFolder(folderId, patch = {}) {
    const folder = this._state.folders.find((f) => f.id === folderId);
    if (!folder) throw new Error('文件夹不存在');
    if (patch.name !== undefined) {
      const cleanName = normalizeName(patch.name);
      if (!cleanName) throw new Error('文件夹名称不能为空');
      folder.name = cleanName;
    }
    if (patch.color !== undefined) {
      folder.color = normalizeColor(patch.color);
    }
    if (typeof patch.collapsed === 'boolean') {
      folder.collapsed = patch.collapsed;
    }
    this._save();
    return { ...folder };
  }

  reorderFolders(orderedIds) {
    if (!Array.isArray(orderedIds)) throw new Error('排序参数无效');
    const byId = new Map(this._state.folders.map((f) => [f.id, f]));
    const next = [];
    for (const id of orderedIds) {
      const hit = byId.get(id);
      if (hit) {
        next.push(hit);
        byId.delete(id);
      }
    }
    for (const leftover of byId.values()) {
      next.push(leftover);
    }
    this._state.folders = next;
    this._save();
  }

  deleteFolder(folderId) {
    const idx = this._state.folders.findIndex((f) => f.id === folderId);
    if (idx < 0) throw new Error('文件夹不存在');
    this._state.folders.splice(idx, 1);
    // Unassign chats only — never delete or archive conversations
    for (const [chatId, assignedId] of Object.entries(this._state.assignments)) {
      if (assignedId === folderId) {
        delete this._state.assignments[chatId];
      }
    }
    this._save();
  }

  assignChat(chatId, folderId) {
    const cid = typeof chatId === 'string' ? chatId.trim() : '';
    if (!cid) throw new Error('缺少对话 ID');
    const fid = typeof folderId === 'string' ? folderId.trim() : '';
    if (!fid) {
      delete this._state.assignments[cid];
      this._save();
      return;
    }
    if (!this._state.folders.some((f) => f.id === fid)) {
      throw new Error('目标文件夹不存在');
    }
    this._state.assignments[cid] = fid;
    this._save();
  }

  addChatsToFolder(folderId, chatIds) {
    if (!this._state.folders.some((f) => f.id === folderId)) {
      throw new Error('目标文件夹不存在');
    }
    if (!Array.isArray(chatIds)) throw new Error('对话列表参数无效');
    for (const rawId of chatIds) {
      const cid = typeof rawId === 'string' ? rawId.trim() : '';
      if (cid) {
        this._state.assignments[cid] = folderId;
      }
    }
    this._save();
  }

  setUnclassifiedCollapsed(collapsed) {
    this._state.unclassifiedCollapsed = Boolean(collapsed);
    this._save();
  }

  syncCachedChats(chats) {
    if (!Array.isArray(chats)) return;
    const cleaned = [];
    const seen = new Set();
    for (const c of chats) {
      const item = sanitizeChat(c);
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      cleaned.push(item);
      if (cleaned.length >= MAX_CACHED_CHATS) break;
    }
    const prevJson = JSON.stringify(this._state.cachedChats);
    const nextJson = JSON.stringify(cleaned);
    if (prevJson !== nextJson) {
      this._state.cachedChats = cleaned;
      this._save();
    }
  }

  exportBackup() {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      unclassifiedCollapsed: this._state.unclassifiedCollapsed,
      folders: this._state.folders.map((f) => ({ ...f })),
      assignments: { ...this._state.assignments },
    };
  }

  importBackup(raw, mode = 'merge') {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.folders)) {
      throw new Error('备份格式无效：缺少 folders 数组');
    }
    const incoming = normalizeState({
      unclassifiedCollapsed: raw.unclassifiedCollapsed,
      folders: raw.folders,
      assignments: raw.assignments || {},
      cachedChats: [],
    });

    if (mode === 'replace') {
      this._state = {
        ...incoming,
        cachedChats: this._state.cachedChats,
      };
      this._save();
      return;
    }

    // Merge mode: preserve existing folders, remap colliding names if IDs differ
    const idMap = new Map();
    const existingById = new Map(this._state.folders.map((f) => [f.id, f]));
    const existingByName = new Map(this._state.folders.map((f) => [f.name.toLowerCase(), f]));

    for (const f of incoming.folders) {
      if (existingById.has(f.id)) {
        idMap.set(f.id, f.id);
        continue;
      }
      const sameName = existingByName.get(f.name.toLowerCase());
      if (sameName) {
        idMap.set(f.id, sameName.id);
        continue;
      }
      const newFolder = { ...f };
      this._state.folders.push(newFolder);
      existingById.set(newFolder.id, newFolder);
      existingByName.set(newFolder.name.toLowerCase(), newFolder);
      idMap.set(f.id, newFolder.id);
    }

    for (const [chatId, oldFolderId] of Object.entries(incoming.assignments)) {
      const mapped = idMap.get(oldFolderId);
      if (mapped) {
        this._state.assignments[chatId] = mapped;
      }
    }
    this._save();
  }
}
