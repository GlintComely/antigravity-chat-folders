(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VERSION_POLL_MS = 2000;
  const FULL_POLL_MS = 15000;

  const I18N = {
    'zh-CN': {
      appTitle: '聊天文件夹',
      totalTitle: '仅管理 No Project 对话',
      totalTitleSkipped: (n) => `仅管理 No Project 对话（已自动跳过 ${n} 条所属 Project 的对话）`,
      newFolder: '新建文件夹',
      refresh: '刷新对话列表',
      backupMenu: '备份与恢复',
      searchPlaceholder: '搜索对话…',
      clearSearch: '清空搜索',
      offlineBanner: '离线缓存模式：暂未连接到本机会话服务',
      loading: '正在读取对话列表…',
      refreshed: '已刷新',
      reqFailed: (s) => `请求失败 (${s})`,
      opFailed: '操作失败',
      copiedId: '已复制对话 ID（请在宿主侧边栏打开）',
      switchHint: '请在 Antigravity 客户端内点击切换对话',
      noFoldersYet: '还没有自定义文件夹',
      createFirstFolder: '+ 新建第一个文件夹',
      quickStyleHint: '点击更换图标与配色',
      addChatsHint: '添加对话到此文件夹',
      editFolderHint: '重命名 / 换图标 / 排序',
      deleteFolderHint: '删除文件夹（不删聊天）',
      editFolderTitle: '编辑文件夹',
      newFolderTitle: '新建文件夹',
      folderNamePlaceholder: '输入文件夹名称…',
      enterFolderName: '请输入文件夹名称',
      folderUpdated: '已更新文件夹',
      folderCreated: (n) => `已创建「${n}」`,
      moveUp: '↑ 上移',
      moveDown: '↓ 下移',
      reordered: '已调整顺序',
      cancel: '取消',
      save: '保存',
      create: '创建',
      close: '关闭',
      deleteTitle: (n) => `删除「${n}」？`,
      deleteDescWithCount: (cnt) => `仅删除这个分类夹，里面的 ${cnt} 条对话不会被删除或归档，会自动回到「未分类」。`,
      deleteDescEmpty: '这个文件夹目前是空的，删除后不会影响任何对话。',
      deleteBtn: '删除文件夹',
      deleted: (n) => `已删除「${n}」`,
      addChatsTitle: (n) => `添加对话到「${n}」`,
      searchNoProject: '搜索 No Project 对话…',
      addBtn: '加入文件夹',
      addBtnCount: (cnt) => `加入 (${cnt})`,
      addedCount: (cnt, n) => `已将 ${cnt} 条对话放入「${n}」`,
      noChatsToAdd: '暂无可添加的 No Project 对话',
      noMoreMatches: '没有更多匹配对话',
      exportItem: '导出分类备份 (JSON)',
      importItem: '导入分类备份 (JSON)',
      exportTitle: '导出分类备份',
      backupPathLabel: (p) => `备份路径：${p}`,
      copyJson: '复制 JSON',
      copiedJson: '已复制备份 JSON',
      copyManual: '请按 Ctrl+C 复制',
      exportFailed: '导出失败',
      importTitle: '导入分类备份',
      importPlaceholder: '在这里粘贴之前导出的 JSON 备份…',
      importDesc: '「合并」保留现有文件夹；「覆盖」按备份重建分类（不影响实际对话）。',
      invalidJson: 'JSON 格式不正确',
      importReplace: '覆盖',
      importMerge: '合并',
      importedReplace: '已覆盖恢复分类',
      importedMerge: '已合并导入分类',
      moveToFolder: '移动到文件夹',
      noFoldersCreateFirst: '还没有文件夹，先新建一个吧',
      movedTo: (n) => `已移入「${n}」`,
      removedToUnclassified: '已移回「未分类」',
      removeBtn: '移出到「未分类」',
      newFolderEllipsis: '新建文件夹…',
      moveBtnHint: '移动到文件夹',
      noMatches: '无匹配对话',
      folderEmptyHint: '右键侧边栏对话或点 + 添加',
      pinnedSection: '已置顶',
      pinTitle: '已置顶',
      unclassified: '未分类',
      allCategorized: '所有 No Project 对话都已分类',
      scopeFooter: (n) => `仅管理 No Project 对话 · 已跳过 ${n} 条项目对话`,
      colorLabel: (hex) => `颜色 ${hex}`,
    },
    en: {
      appTitle: 'Chat Folders',
      totalTitle: 'Managing No Project chats only',
      totalTitleSkipped: (n) => `Managing No Project chats only (${n} project chat${n === 1 ? '' : 's'} skipped)`,
      newFolder: 'New folder',
      refresh: 'Refresh chats',
      backupMenu: 'Backup & restore',
      searchPlaceholder: 'Search chats…',
      clearSearch: 'Clear search',
      offlineBanner: 'Offline cache: unable to reach local conversation service',
      loading: 'Loading chats…',
      refreshed: 'Refreshed',
      reqFailed: (s) => `Request failed (${s})`,
      opFailed: 'Action failed',
      copiedId: 'Copied chat ID (open it in Antigravity sidebar)',
      switchHint: 'Click to switch chats inside Antigravity',
      noFoldersYet: 'No folders yet',
      createFirstFolder: '+ Create first folder',
      quickStyleHint: 'Change icon & color',
      addChatsHint: 'Add chats to folder',
      editFolderHint: 'Rename / icon / reorder',
      deleteFolderHint: 'Delete folder (keeps chats)',
      editFolderTitle: 'Edit folder',
      newFolderTitle: 'New folder',
      folderNamePlaceholder: 'Folder name…',
      enterFolderName: 'Please enter a folder name',
      folderUpdated: 'Folder updated',
      folderCreated: (n) => `Created "${n}"`,
      moveUp: '↑ Move up',
      moveDown: '↓ Move down',
      reordered: 'Reordered',
      cancel: 'Cancel',
      save: 'Save',
      create: 'Create',
      close: 'Close',
      deleteTitle: (n) => `Delete "${n}"?`,
      deleteDescWithCount: (cnt) => `This only removes the folder. Its ${cnt} chat${cnt === 1 ? '' : 's'} will stay intact and move back to Unclassified.`,
      deleteDescEmpty: 'This folder is empty. Deleting it will not affect any chats.',
      deleteBtn: 'Delete folder',
      deleted: (n) => `Deleted "${n}"`,
      addChatsTitle: (n) => `Add chats to "${n}"`,
      searchNoProject: 'Search No Project chats…',
      addBtn: 'Add to folder',
      addBtnCount: (cnt) => `Add (${cnt})`,
      addedCount: (cnt, n) => `Moved ${cnt} chat${cnt === 1 ? '' : 's'} to "${n}"`,
      noChatsToAdd: 'No standalone chats available',
      noMoreMatches: 'No more matching chats',
      exportItem: 'Export backup (JSON)',
      importItem: 'Import backup (JSON)',
      exportTitle: 'Export backup',
      backupPathLabel: (p) => `Backup file: ${p}`,
      copyJson: 'Copy JSON',
      copiedJson: 'Backup JSON copied',
      copyManual: 'Press Ctrl+C to copy',
      exportFailed: 'Export failed',
      importTitle: 'Import backup',
      importPlaceholder: 'Paste exported JSON backup here…',
      importDesc: 'Merge keeps existing folders. Replace rebuilds folders from backup (chats are never touched).',
      invalidJson: 'Invalid JSON format',
      importReplace: 'Replace',
      importMerge: 'Merge',
      importedReplace: 'Backup restored (replaced)',
      importedMerge: 'Backup merged',
      moveToFolder: 'Move to folder',
      noFoldersCreateFirst: 'No folders yet — create one first',
      movedTo: (n) => `Moved to "${n}"`,
      removedToUnclassified: 'Moved to Unclassified',
      removeBtn: 'Remove from folder',
      newFolderEllipsis: 'New folder…',
      moveBtnHint: 'Move to folder',
      noMatches: 'No matching chats',
      folderEmptyHint: 'Right-click chats in sidebar or click +',
      pinnedSection: 'Pinned',
      pinTitle: 'Pinned',
      unclassified: 'Unclassified',
      allCategorized: 'All No Project chats are organized',
      scopeFooter: (n) => `No Project only · ${n} project chat${n === 1 ? '' : 's'} skipped`,
      colorLabel: (hex) => `Color ${hex}`,
    },
  };

  const ICON_LABELS_EN = {
    folder: 'Folder',
    coin: 'Finance',
    book: 'Reading',
    cap: 'Study',
    pencil: 'Writing',
    nib: 'Design',
    braces: 'Code',
    terminal: 'Terminal',
    music: 'Music',
    cupcake: 'Food',
    craft: 'Craft',
    palette: 'Casual',
    stethoscope: 'Health',
    medical: 'Medical',
    lotus: 'Life',
    briefcase: 'Work',
    chart: 'Analytics',
    kettlebell: 'Fitness',
    dumbbell: 'Workout',
    notebook: 'Notes',
    scale: 'Decisions',
    'globe-stand': 'Explore',
    plane: 'Travel',
    globe: 'Web',
    wrench: 'Debug',
    paw: 'Pets',
    flask: 'Lab',
    brain: 'AI / Ideas',
    heart: 'Favorites',
    plant: 'Daily',
  };

  const UI_ICONS = {
    folder: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z'],
    plus: ['M12 5v14', 'M5 12h14'],
    folderPlus: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z', 'M12 10v6', 'M9 13h6'],
    refresh: ['M21 12a9 9 0 1 1-2.64-6.36', 'M21 3v6h-6'],
    more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
    search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.35-4.35'],
    x: ['M18 6 6 18', 'M6 6l12 12'],
    chevron: ['M9 6l6 6-6 6'],
    edit: ['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z'],
    trash: ['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6'],
    move: ['M7 7h11l-3-3', 'M17 17H6l3 3'],
    pin: ['M12 17v5', 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z'],
    check: ['M20 6 9 17l-5-5'],
  };

  const state = {
    data: null,
    locale: 'en',
    lastVersion: 0,
    lastFullSyncAt: 0,
    query: '',
    folderDrag: null,
    suppressFolderClickUntil: 0,
    toastTimer: null,
    busy: false,
  };

  function getLocale() {
    const raw = state.data?.hostLocale || document.documentElement.lang || navigator.language || 'en';
    return String(raw).toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
  }

  function t(key, ...args) {
    const dict = I18N[state.locale] || I18N.en;
    const val = dict[key] ?? I18N.en[key] ?? key;
    return typeof val === 'function' ? val(...args) : val;
  }

  function iconTitle(ic) {
    if (state.locale === 'zh-CN') return ic.label || ic.id;
    return ICON_LABELS_EN[ic.id] || ic.label || ic.id;
  }

  function applyStaticChromeLocale() {
    state.locale = getLocale();
    document.documentElement.lang = state.locale;
    document.title = t('appTitle');
    const brand = document.querySelector('.brand-title');
    if (brand) brand.textContent = t('appTitle');
    $('btnNewFolder').setAttribute('title', t('newFolder'));
    $('btnNewFolder').setAttribute('aria-label', t('newFolder'));
    $('btnRefresh').setAttribute('title', t('refresh'));
    $('btnRefresh').setAttribute('aria-label', t('refresh'));
    $('btnMore').setAttribute('title', t('backupMenu'));
    $('btnMore').setAttribute('aria-label', t('backupMenu'));
    $('searchInput').setAttribute('placeholder', t('searchPlaceholder'));
    $('btnClearSearch').setAttribute('title', t('clearSearch'));
    $('btnClearSearch').setAttribute('aria-label', t('clearSearch'));
    $('offlineBanner').textContent = t('offlineBanner');
  }

  function makeSvg(paths, size = 15, color = 'currentColor', strokeWidth = 1.9) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', color);
    svg.setAttribute('stroke-width', String(strokeWidth));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    for (const d of paths) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    }
    return svg;
  }

  function makeUiIcon(name, size = 15) {
    return makeSvg(UI_ICONS[name] || [], size, 'currentColor', 2);
  }

  function isDark() {
    return document.documentElement.dataset.theme === 'dark';
  }

  function resolveDisplayColor(hex) {
    if (!hex) return '#0077f0';
    if (isDark() && hex.toLowerCase() === '#1f2937') return '#e5e7eb';
    return hex;
  }

  function hexToRgba(hex, alpha) {
    const c = (hex || '#0077f0').replace('#', '');
    if (c.length !== 6) return `rgba(0,119,240,${alpha})`;
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function getFolderIconPaths(iconId) {
    const icons = state.data?.icons || [];
    const hit = icons.find((i) => i.id === iconId);
    return hit ? hit.paths : UI_ICONS.folder;
  }

  function makeFolderBadge(iconId, colorHex, sizeClass = 'icon-badge-btn', iconSize = 14) {
    const c = resolveDisplayColor(colorHex);
    const bg = hexToRgba(c, isDark() ? 0.20 : 0.12);
    return el('span', { className: sizeClass, style: { backgroundColor: bg } }, [
      makeSvg(getFolderIconPaths(iconId), iconSize, c, 1.85),
    ]);
  }

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'className') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v === true) node.setAttribute(k, '');
      else node.setAttribute(k, String(v));
    }
    for (const c of Array.isArray(children) ? children : [children]) {
      if (c !== null && c !== undefined && c !== false) {
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      }
    }
    return node;
  }

  const $ = (id) => document.getElementById(id);

  // ---- Theme sync ----
  function syncTheme() {
    const prev = document.documentElement.dataset.theme;
    let next = '';
    const rootBg = getComputedStyle(document.documentElement).getPropertyValue('--color-background-primary').trim();
    if (rootBg && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(rootBg)) {
      let hex = rootBg.slice(1);
      if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
      const r = parseInt(hex.slice(0, 2), 16) / 255;
      const g = parseInt(hex.slice(2, 4), 16) / 255;
      const b = parseInt(hex.slice(4, 6), 16) / 255;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      next = lum < 0.5 ? 'dark' : 'light';
    } else {
      const rgbMatch = rootBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
      if (rgbMatch) {
        const lum = (0.2126 * Number(rgbMatch[1]) + 0.7152 * Number(rgbMatch[2]) + 0.0722 * Number(rgbMatch[3])) / 255;
        next = lum < 0.5 ? 'dark' : 'light';
      } else {
        const darkMedia = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        next = darkMedia ? 'dark' : 'light';
      }
    }
    if (prev !== next) {
      document.documentElement.dataset.theme = next;
      return true;
    }
    return false;
  }

  // ---- Sidecar bridge ----
  function getFetch() {
    return window.sidecar && typeof window.sidecar.fetch === 'function'
      ? window.sidecar.fetch.bind(window.sidecar)
      : window.fetch.bind(window);
  }

  function getActiveConvId() {
    const fromHost = window.sidecar && typeof window.sidecar.conversationId === 'string'
      ? window.sidecar.conversationId.trim()
      : '';
    if (fromHost) return fromHost;
    return (new URLSearchParams(window.location.search).get('conversationId') || '').trim();
  }

  async function apiGet(path) {
    const res = await getFetch()(path, { method: 'GET' });
    const json = await res.json();
    if (!res.ok || json?.ok === false) throw new Error(json?.error || t('reqFailed', res.status));
    return json;
  }

  async function apiPost(path, body = {}) {
    const res = await getFetch()(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, activeConversationId: getActiveConvId() }),
    });
    const json = await res.json();
    if (!res.ok || json?.ok === false) throw new Error(json?.error || t('opFailed'));
    return json;
  }

  function showToast(msg) {
    const elToast = $('toast');
    elToast.textContent = msg;
    elToast.classList.remove('hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => elToast.classList.add('hidden'), 2200);
  }

  function openConversation(chatId) {
    if (window.sidecar?.ui?.toggleConversation) {
      window.sidecar.ui.toggleConversation(chatId, { openSidePanel: false });
      return;
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(chatId).then(
        () => showToast(t('copiedId')),
        () => showToast(t('switchHint')),
      );
    } else {
      showToast(t('switchHint'));
    }
  }

  // ---- Popover & Modal helpers ----
  function closePopover() {
    const pop = $('popover');
    pop.classList.add('hidden');
    pop.classList.remove('is-picker');
    pop.textContent = '';
  }

  function openPopover(anchorEl, nodes, { className = '', alignLeft = false } = {}) {
    const pop = $('popover');
    pop.className = `popover${className ? ` ${className}` : ''}`;
    pop.textContent = '';
    for (const n of nodes) pop.appendChild(n);
    pop.classList.remove('hidden');

    const rect = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    let left = alignLeft ? rect.left : rect.right - popRect.width;
    let top = rect.bottom + 5;
    if (left < 8) left = 8;
    if (left + popRect.width > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - popRect.width - 8);
    }
    if (top + popRect.height > window.innerHeight - 8) {
      top = Math.max(8, rect.top - popRect.height - 5);
    }
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  function closeModal() {
    $('modalBackdrop').classList.add('hidden');
    $('modal').textContent = '';
  }

  function openModal(contentNodes) {
    closePopover();
    const modal = $('modal');
    modal.textContent = '';
    for (const n of contentNodes) modal.appendChild(n);
    $('modalBackdrop').classList.remove('hidden');
  }

  // ---- Compact ChatGPT-style Icon & Color Picker (no search bar) ----
  function createIconColorPicker({ initialColor, initialIcon, onChange }) {
    const colors = state.data?.colors || ['#1f2937', '#ef4444', '#c2410c', '#9a6b00', '#0f7b3a', '#0077f0', '#7c3aed', '#c44d82'];
    const icons = state.data?.icons || [];
    let selectedColor = initialColor || colors[5];
    let selectedIcon = initialIcon || 'folder';

    const swatchRow = el('div', { className: 'swatch-row' });
    const grid = el('div', { className: 'icon-grid' });

    const renderSwatches = () => {
      swatchRow.textContent = '';
      for (const hex of colors) {
        const active = hex.toLowerCase() === selectedColor.toLowerCase();
        swatchRow.appendChild(
          el('button', {
            type: 'button',
            className: `swatch${active ? ' is-selected' : ''}`,
            style: { backgroundColor: resolveDisplayColor(hex) },
            title: hex,
            'aria-label': t('colorLabel', hex),
            onClick: () => {
              selectedColor = hex;
              renderSwatches();
              renderGrid();
              if (onChange) onChange({ color: selectedColor, icon: selectedIcon });
            },
          }),
        );
      }
    };

    const renderGrid = () => {
      grid.textContent = '';
      const activeColor = resolveDisplayColor(selectedColor);
      for (const ic of icons) {
        const selected = ic.id === selectedIcon;
        const lbl = iconTitle(ic);
        grid.appendChild(
          el('button', {
            type: 'button',
            className: `icon-cell${selected ? ' is-selected' : ''}`,
            title: lbl,
            'aria-label': lbl,
            onClick: () => {
              selectedIcon = ic.id;
              renderGrid();
              if (onChange) onChange({ color: selectedColor, icon: selectedIcon });
            },
          }, [makeSvg(ic.paths, 19, activeColor, 1.85)]),
        );
      }
    };

    renderSwatches();
    renderGrid();

    const root = el('div', { className: 'icon-picker-box' }, [swatchRow, grid]);
    return {
      el: root,
      getValue: () => ({ color: selectedColor, icon: selectedIcon }),
    };
  }

  function openQuickStylePopover(anchor, folder) {
    let pendingIcon = folder.icon || 'folder';
    let pendingColor = folder.color;
    const picker = createIconColorPicker({
      initialColor: folder.color,
      initialIcon: pendingIcon,
      onChange: async ({ color, icon }) => {
        const changedColor = color !== pendingColor;
        const changedIcon = icon !== pendingIcon;
        pendingColor = color;
        pendingIcon = icon;
        if (changedColor || changedIcon) {
          await mutate('/api/folder/update', { folderId: folder.id, color, icon });
          if (changedIcon && !changedColor) {
            closePopover();
          }
        }
      },
    });
    openPopover(anchor, [picker.el], { className: 'is-picker', alignLeft: true });
  }

  // ---- Data actions ----
  async function refreshState({ silent = false } = {}) {
    if (state.busy) return;
    state.busy = true;
    try {
      const next = await apiGet('/api/state');
      state.data = next;
      state.lastVersion = next.version || state.lastVersion;
      state.lastFullSyncAt = Date.now();
      render();
      if (!silent) showToast(t('refreshed'));
    } catch (err) {
      if (!silent) showToast(err.message || t('opFailed'));
    } finally {
      state.busy = false;
    }
  }

  async function mutate(path, body, okMsg) {
    try {
      const next = await apiPost(path, body);
      state.data = next;
      state.lastVersion = next.version || state.lastVersion;
      state.lastFullSyncAt = Date.now();
      render();
      if (okMsg) showToast(okMsg);
      return next;
    } catch (err) {
      showToast(err.message || t('opFailed'));
      return null;
    }
  }

  // ---- Folder modals ----
  function openFolderModal(existing = null) {
    const colors = state.data?.colors || ['#1f2937', '#ef4444', '#c2410c', '#9a6b00', '#0f7b3a', '#0077f0', '#7c3aed', '#c44d82'];
    const folders = state.data?.folders || [];
    const curIdx = existing ? folders.findIndex((f) => f.id === existing.id) : -1;

    let selectedColor = existing ? existing.color : colors[(folders.length + 5) % colors.length];
    let selectedIcon = existing ? (existing.icon || 'folder') : 'folder';

    const pillBadge = el('span', { className: 'icon-badge-lg' });
    const updatePillBadge = () => {
      const c = resolveDisplayColor(selectedColor);
      pillBadge.style.backgroundColor = hexToRgba(c, isDark() ? 0.22 : 0.12);
      pillBadge.textContent = '';
      pillBadge.appendChild(makeSvg(getFolderIconPaths(selectedIcon), 20, c, 1.85));
    };
    updatePillBadge();

    const nameInput = el('input', {
      className: 'folder-pill-input',
      type: 'text',
      maxlength: 48,
      placeholder: t('folderNamePlaceholder'),
      value: existing ? existing.name : '',
    });

    const picker = createIconColorPicker({
      initialColor: selectedColor,
      initialIcon: selectedIcon,
      onChange: ({ color, icon }) => {
        selectedColor = color;
        selectedIcon = icon;
        updatePillBadge();
      },
    });

    const save = async () => {
      const name = nameInput.value.trim();
      if (!name) {
        nameInput.focus();
        showToast(t('enterFolderName'));
        return;
      }
      if (existing) {
        const res = await mutate(
          '/api/folder/update',
          { folderId: existing.id, name, color: selectedColor, icon: selectedIcon },
          t('folderUpdated'),
        );
        if (res) closeModal();
      } else {
        const res = await mutate(
          '/api/folder/create',
          { name, color: selectedColor, icon: selectedIcon },
          t('folderCreated', name),
        );
        if (res) closeModal();
      }
    };

    nameInput.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        save();
      }
    });

    const bodyNodes = [
      el('h2', { className: 'modal-title', text: existing ? t('editFolderTitle') : t('newFolderTitle') }),
      el('div', { className: 'folder-pill-editor' }, [pillBadge, nameInput]),
      picker.el,
    ];

    if (existing && folders.length > 1) {
      const move = async (delta) => {
        const ids = folders.map((f) => f.id);
        const target = curIdx + delta;
        if (target < 0 || target >= ids.length) return;
        const [item] = ids.splice(curIdx, 1);
        ids.splice(target, 0, item);
        const res = await mutate('/api/folder/reorder', { orderedIds: ids }, t('reordered'));
        if (res) closeModal();
      };
      bodyNodes.push(
        el('div', { className: 'reorder-row' }, [
          el('button', { type: 'button', className: 'btn', disabled: curIdx <= 0, onClick: () => move(-1), text: t('moveUp') }),
          el('button', { type: 'button', className: 'btn', disabled: curIdx >= folders.length - 1, onClick: () => move(1), text: t('moveDown') }),
        ]),
      );
    }

    bodyNodes.push(
      el('div', { className: 'modal-foot' }, [
        el('button', { type: 'button', className: 'btn', onClick: closeModal, text: t('cancel') }),
        el('button', { type: 'button', className: 'btn primary', onClick: save, text: existing ? t('save') : t('create') }),
      ]),
    );

    openModal(bodyNodes);
    setTimeout(() => {
      nameInput.focus();
      nameInput.select();
    }, 0);
  }

  function openDeleteFolderModal(folder) {
    const count = (state.data?.chats || []).filter((c) => state.data?.assignments?.[c.id] === folder.id).length;
    openModal([
      el('h2', { className: 'modal-title', text: t('deleteTitle', folder.name) }),
      el('p', {
        className: 'modal-desc',
        text: count > 0 ? t('deleteDescWithCount', count) : t('deleteDescEmpty'),
      }),
      el('div', { className: 'modal-foot' }, [
        el('button', { type: 'button', className: 'btn', onClick: closeModal, text: t('cancel') }),
        el('button', {
          type: 'button',
          className: 'btn danger',
          text: t('deleteBtn'),
          onClick: async () => {
            const res = await mutate('/api/folder/delete', { folderId: folder.id }, t('deleted', folder.name));
            if (res) closeModal();
          },
        }),
      ]),
    ]);
  }

  function openAddChatsModal(folder) {
    const chats = state.data?.chats || [];
    const assignments = state.data?.assignments || {};
    const folderNameById = new Map((state.data?.folders || []).map((f) => [f.id, f.name]));
    const selected = new Set();
    let filterText = '';

    const search = el('input', {
      className: 'text-input',
      type: 'text',
      placeholder: t('searchNoProject'),
    });
    const list = el('div', { className: 'picker-list' });
    const confirmBtn = el('button', {
      type: 'button',
      className: 'btn primary',
      disabled: true,
      text: t('addBtn'),
      onClick: async () => {
        if (selected.size === 0) return;
        const res = await mutate(
          '/api/folder/add-chats',
          { folderId: folder.id, chatIds: Array.from(selected) },
          t('addedCount', selected.size, folder.name),
        );
        if (res) closeModal();
      },
    });

    const renderList = () => {
      list.textContent = '';
      const q = filterText.trim().toLowerCase();
      const candidates = chats.filter((c) => {
        if (assignments[c.id] === folder.id) return false;
        if (q && !c.title.toLowerCase().includes(q)) return false;
        return true;
      });
      if (candidates.length === 0) {
        list.appendChild(el('div', { className: 'folder-empty', text: chats.length === 0 ? t('noChatsToAdd') : t('noMoreMatches') }));
        return;
      }
      for (const chat of candidates) {
        const curFid = assignments[chat.id];
        const curFolderName = curFid ? folderNameById.get(curFid) || '' : '';
        const cb = el('input', {
          type: 'checkbox',
          checked: selected.has(chat.id),
          onChange: () => {
            if (cb.checked) selected.add(chat.id);
            else selected.delete(chat.id);
            confirmBtn.disabled = selected.size === 0;
            confirmBtn.textContent = selected.size > 0 ? t('addBtnCount', selected.size) : t('addBtn');
          },
        });
        list.appendChild(
          el('label', { className: 'picker-item' }, [
            cb,
            el('span', { className: 'picker-title', text: chat.title, title: chat.title }),
            curFolderName ? el('span', { className: 'picker-tag', text: curFolderName }) : null,
          ]),
        );
      }
    };

    search.addEventListener('input', () => {
      filterText = search.value;
      renderList();
    });
    renderList();

    openModal([
      el('h2', { className: 'modal-title', text: t('addChatsTitle', folder.name) }),
      search,
      list,
      el('div', { className: 'modal-foot' }, [
        el('button', { type: 'button', className: 'btn', onClick: closeModal, text: t('cancel') }),
        confirmBtn,
      ]),
    ]);
    setTimeout(() => search.focus(), 0);
  }

  function openBackupMenu(anchor) {
    openPopover(anchor, [
      el('button', {
        type: 'button',
        className: 'pop-item',
        text: t('exportItem'),
        onClick: async () => {
          closePopover();
          try {
            const res = await apiGet('/api/export');
            const jsonText = JSON.stringify(res.backup, null, 2);
            const area = el('textarea', { className: 'textarea', readonly: true });
            area.value = jsonText;
            openModal([
              el('h2', { className: 'modal-title', text: t('exportTitle') }),
              el('p', { className: 'modal-desc', text: t('backupPathLabel', state.data?.dataFilePath || 'folders.json') }),
              area,
              el('div', { className: 'modal-foot' }, [
                el('button', { type: 'button', className: 'btn', onClick: closeModal, text: t('close') }),
                el('button', {
                  type: 'button',
                  className: 'btn primary',
                  text: t('copyJson'),
                  onClick: async () => {
                    try {
                      await navigator.clipboard.writeText(jsonText);
                      showToast(t('copiedJson'));
                    } catch {
                      area.select();
                      showToast(t('copyManual'));
                    }
                  },
                }),
              ]),
            ]);
          } catch (err) {
            showToast(err.message || t('exportFailed'));
          }
        },
      }),
      el('button', {
        type: 'button',
        className: 'pop-item',
        text: t('importItem'),
        onClick: () => {
          closePopover();
          const area = el('textarea', { className: 'textarea', placeholder: t('importPlaceholder') });
          const doImport = async (mode) => {
            let parsed;
            try {
              parsed = JSON.parse(area.value.trim());
            } catch {
              showToast(t('invalidJson'));
              return;
            }
            const res = await mutate(
              '/api/import',
              { data: parsed, mode },
              mode === 'replace' ? t('importedReplace') : t('importedMerge'),
            );
            if (res) closeModal();
          };
          openModal([
            el('h2', { className: 'modal-title', text: t('importTitle') }),
            el('p', { className: 'modal-desc', text: t('importDesc') }),
            area,
            el('div', { className: 'modal-foot' }, [
              el('button', { type: 'button', className: 'btn', onClick: closeModal, text: t('cancel') }),
              el('button', { type: 'button', className: 'btn', onClick: () => doImport('replace'), text: t('importReplace') }),
              el('button', { type: 'button', className: 'btn primary', onClick: () => doImport('merge'), text: t('importMerge') }),
            ]),
          ]);
          setTimeout(() => area.focus(), 0);
        },
      }),
    ]);
  }

  function openMoveMenu(anchor, chat) {
    const folders = state.data?.folders || [];
    const currentFid = state.data?.assignments?.[chat.id] || '';
    const nodes = [el('div', { className: 'pop-label', text: t('moveToFolder') })];

    if (folders.length === 0) {
      nodes.push(el('div', { className: 'folder-empty', text: t('noFoldersCreateFirst') }));
    } else {
      for (const f of folders) {
        const selected = f.id === currentFid;
        nodes.push(
          el('button', {
            type: 'button',
            className: `pop-item${selected ? ' is-selected' : ''}`,
            onClick: async () => {
              closePopover();
              if (selected) return;
              await mutate('/api/chat/assign', { chatId: chat.id, folderId: f.id }, t('movedTo', f.name));
            },
          }, [
            makeFolderBadge(f.icon || 'folder', f.color, 'icon-badge-sm', 12),
            el('span', { className: 'pop-item-text', text: f.name }),
            selected ? makeUiIcon('check', 13) : null,
          ]),
        );
      }
    }

    if (currentFid) {
      nodes.push(el('div', { className: 'pop-sep' }));
      nodes.push(
        el('button', {
          type: 'button',
          className: 'pop-item',
          text: t('removeBtn'),
          onClick: async () => {
            closePopover();
            await mutate('/api/chat/assign', { chatId: chat.id, folderId: '' }, t('removedToUnclassified'));
          },
        }),
      );
    }

    nodes.push(el('div', { className: 'pop-sep' }));
    nodes.push(
      el('button', {
        type: 'button',
        className: 'pop-item',
        onClick: () => {
          closePopover();
          openFolderModal(null);
        },
      }, [makeUiIcon('plus', 13), el('span', { text: t('newFolderEllipsis') })]),
    );

    openPopover(anchor, nodes);
  }

  // ---- Rendering ----
  function renderChatRow(chat, activeId, folderTag) {
    const isActive = Boolean(activeId && chat.id === activeId);
    const isRunning = chat.runState === 'RUN_STATE_RUNNING';

    const moveBtn = el('button', {
      type: 'button',
      className: 'icon-btn chat-move-btn',
      title: t('moveBtnHint'),
      'aria-label': t('moveBtnHint'),
      onClick: (e) => {
        e.stopPropagation();
        openMoveMenu(moveBtn, chat);
      },
    }, [makeUiIcon('move', 13)]);

    const rowChildren = [
      el('span', { className: 'chat-dot', 'aria-hidden': 'true' }),
      el('span', { className: 'chat-title', text: chat.title }),
    ];

    if (folderTag) {
      rowChildren.push(el('span', { className: 'chat-folder-tag', text: folderTag, title: folderTag }));
    }

    if (chat.pinned) {
      rowChildren.push(el('span', {
        className: 'chat-pin-icon',
        title: t('pinTitle'),
        'aria-label': t('pinTitle'),
      }, [makeUiIcon('pin', 12)]));
    }

    rowChildren.push(moveBtn);

    return el('div', {
      className: `chat-row${isActive ? ' is-active' : ''}${isRunning ? ' is-running' : ''}${chat.pinned ? ' is-pinned' : ''}`,
      title: chat.title,
      onClick: () => openConversation(chat.id),
    }, rowChildren);
  }

  function render() {
    const data = state.data;
    if (!data) return;

    applyStaticChromeLocale();

    const chats = data.chats || [];
    const folders = data.folders || [];
    const assignments = data.assignments || {};
    const excludedCount = Number(data.excludedProjectCount || 0);
    const activeId = getActiveConvId() || data.activeConversationId || '';
    const q = state.query.trim().toLowerCase();

    const totalEl = $('totalCount');
    totalEl.textContent = String(chats.length);
    totalEl.title = excludedCount > 0 ? t('totalTitleSkipped', excludedCount) : t('totalTitle');

    $('offlineBanner').classList.toggle('hidden', Boolean(data.connected));
    $('btnClearSearch').classList.toggle('hidden', !state.query);

    const content = $('content');
    content.textContent = '';

    const folderById = new Map(folders.map((f) => [f.id, f]));
    const pinnedChats = [];
    const grouped = new Map(folders.map((f) => [f.id, []]));
    const unclassified = [];

    for (const chat of chats) {
      if (q && !chat.title.toLowerCase().includes(q)) continue;
      if (chat.pinned) {
        pinnedChats.push(chat);
        continue;
      }
      const fid = assignments[chat.id];
      if (fid && folderById.has(fid)) {
        grouped.get(fid).push(chat);
      } else {
        unclassified.push(chat);
      }
    }

    if (pinnedChats.length > 0) {
      const pSection = el('section', { className: 'folder-section is-pinned' });
      pSection.appendChild(
        el('div', { className: 'folder-header' }, [
          el('span', { className: 'chat-pin-icon is-head', 'aria-hidden': 'true' }, [makeUiIcon('pin', 12)]),
          el('span', { className: 'folder-name', text: t('pinnedSection') }),
          el('span', { className: 'folder-count', text: String(pinnedChats.length) }),
        ]),
      );
      const pBody = el('div', { className: 'folder-body' });
      for (const chat of pinnedChats) {
        const fid = assignments[chat.id];
        const tag = fid && folderById.has(fid) ? folderById.get(fid).name : '';
        pBody.appendChild(renderChatRow(chat, activeId, tag));
      }
      pSection.appendChild(pBody);
      content.appendChild(pSection);
    }

    if (folders.length === 0) {
      content.appendChild(
        el('div', { className: 'empty-global' }, [
          el('div', { text: t('noFoldersYet') }),
          el('button', {
            type: 'button',
            className: 'cta-btn',
            text: t('createFirstFolder'),
            onClick: () => openFolderModal(null),
          }),
        ]),
      );
    }

    for (const folder of folders) {
      const items = grouped.get(folder.id) || [];
      const forceExpand = Boolean(q && items.length > 0);
      const isCollapsed = !forceExpand && Boolean(folder.collapsed);

      const section = el('section', {
        className: `folder-section${isCollapsed ? ' is-collapsed' : ''}`,
        'data-folder-id': folder.id,
      });

      const iconBtn = makeFolderBadge(folder.icon || 'folder', folder.color, 'icon-badge-btn', 14);
      iconBtn.setAttribute('title', t('quickStyleHint'));
      iconBtn.setAttribute('role', 'button');
      iconBtn.setAttribute('tabindex', '0');
      iconBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openQuickStylePopover(iconBtn, folder);
      });

      const addBtn = el('button', {
        type: 'button',
        className: 'icon-btn',
        title: t('addChatsHint'),
        'aria-label': t('addChatsHint'),
        onClick: (e) => {
          e.stopPropagation();
          openAddChatsModal(folder);
        },
      }, [makeUiIcon('plus', 13)]);

      const editBtn = el('button', {
        type: 'button',
        className: 'icon-btn',
        title: t('editFolderHint'),
        'aria-label': t('editFolderHint'),
        onClick: (e) => {
          e.stopPropagation();
          openFolderModal(folder);
        },
      }, [makeUiIcon('edit', 13)]);

      const delBtn = el('button', {
        type: 'button',
        className: 'icon-btn danger',
        title: t('deleteFolderHint'),
        'aria-label': t('deleteFolderHint'),
        onClick: (e) => {
          e.stopPropagation();
          openDeleteFolderModal(folder);
        },
      }, [makeUiIcon('trash', 13)]);

      const header = el('div', {
        className: 'folder-header',
        onClick: () => {
          if (Date.now() < state.suppressFolderClickUntil) return;
          if (q) return;
          mutate('/api/folder/update', { folderId: folder.id, collapsed: !folder.collapsed });
        },
      }, [
        el('span', { className: 'folder-chevron' }, [makeUiIcon('chevron', 13)]),
        iconBtn,
        el('span', { className: 'folder-name', text: folder.name, title: folder.name }),
        el('span', { className: 'folder-count', text: String(items.length) }),
        el('div', { className: 'folder-tools' }, [addBtn, editBtn, delBtn]),
      ]);

      header.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || folders.length < 2) return;
        if (e.target.closest('button, .icon-badge-btn, .folder-tools')) return;
        state.folderDrag = {
          folderId: folder.id,
          sectionEl: section,
          startY: e.clientY,
          active: false,
          targetIdx: -1,
        };
      });

      section.appendChild(header);

      if (!isCollapsed) {
        const body = el('div', { className: 'folder-body' });
        if (items.length === 0) {
          body.appendChild(el('div', { className: 'folder-empty', text: q ? t('noMatches') : t('folderEmptyHint') }));
        } else {
          for (const chat of items) {
            body.appendChild(renderChatRow(chat, activeId));
          }
        }
        section.appendChild(body);
      }

      content.appendChild(section);
    }

    const uCollapsed = !(q && unclassified.length > 0) && Boolean(data.unclassifiedCollapsed);
    const uSection = el('section', {
      className: `folder-section is-unclassified${uCollapsed ? ' is-collapsed' : ''}`,
    });
    uSection.appendChild(
      el('div', {
        className: 'folder-header',
        onClick: () => {
          if (q) return;
          mutate('/api/ui/unclassified', { collapsed: !data.unclassifiedCollapsed });
        },
      }, [
        el('span', { className: 'folder-chevron' }, [makeUiIcon('chevron', 13)]),
        el('span', { className: 'folder-name', text: t('unclassified') }),
        el('span', { className: 'folder-count', text: String(unclassified.length) }),
      ]),
    );
    if (!uCollapsed) {
      const uBody = el('div', { className: 'folder-body' });
      if (unclassified.length === 0) {
        uBody.appendChild(el('div', { className: 'folder-empty', text: q ? t('noMatches') : t('allCategorized') }));
      } else {
        for (const chat of unclassified) {
          uBody.appendChild(renderChatRow(chat, activeId));
        }
      }
      uSection.appendChild(uBody);
    }
    content.appendChild(uSection);

    if (excludedCount > 0) {
      content.appendChild(el('div', { className: 'scope-hint', text: t('scopeFooter', excludedCount) }));
    }
  }

  // ---- Init ----
  function init() {
    $('brandIcon').appendChild(makeUiIcon('folder', 15));
    $('btnNewFolder').appendChild(makeUiIcon('folderPlus', 15));
    $('btnRefresh').appendChild(makeUiIcon('refresh', 14));
    $('btnMore').appendChild(makeUiIcon('more', 15));
    $('searchIcon').appendChild(makeUiIcon('search', 13));
    $('btnClearSearch').appendChild(makeUiIcon('x', 12));

    applyStaticChromeLocale();
    $('loadingState').textContent = t('loading');

    $('btnNewFolder').addEventListener('click', () => openFolderModal(null));
    $('btnRefresh').addEventListener('click', () => refreshState({ silent: false }));
    $('btnMore').addEventListener('click', (e) => {
      e.stopPropagation();
      openBackupMenu($('btnMore'));
    });

    const searchInput = $('searchInput');
    searchInput.addEventListener('input', () => {
      state.query = searchInput.value;
      render();
    });
    $('btnClearSearch').addEventListener('click', () => {
      state.query = '';
      searchInput.value = '';
      render();
      searchInput.focus();
    });

    document.addEventListener('click', (e) => {
      const pop = $('popover');
      if (!pop.classList.contains('hidden') && !pop.contains(e.target)) {
        closePopover();
      }
    });

    $('modalBackdrop').addEventListener('click', (e) => {
      if (e.target === $('modalBackdrop')) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        finishPanelFolderDrag(false);
        closePopover();
        closeModal();
      }
    });

    function clearPanelDropHints() {
      document.querySelectorAll('.folder-section.is-drop-before, .folder-section.is-drop-after').forEach((n) => {
        n.classList.remove('is-drop-before', 'is-drop-after');
      });
    }

    function finishPanelFolderDrag(commit) {
      const drag = state.folderDrag;
      if (!drag) return;
      state.folderDrag = null;
      drag.sectionEl?.classList.remove('is-folder-dragging');
      clearPanelDropHints();
      document.body.classList.remove('is-folder-dragging');
      if (!drag.active) return;

      state.suppressFolderClickUntil = Date.now() + 260;
      if (!commit || drag.targetIdx < 0) return;

      const ids = (state.data?.folders || []).map((f) => f.id);
      const fromIdx = ids.indexOf(drag.folderId);
      if (fromIdx < 0) return;
      let toIdx = drag.targetIdx > fromIdx ? drag.targetIdx - 1 : drag.targetIdx;
      toIdx = Math.max(0, Math.min(ids.length - 1, toIdx));
      if (toIdx === fromIdx) return;

      const [moved] = ids.splice(fromIdx, 1);
      ids.splice(toIdx, 0, moved);
      mutate('/api/folder/reorder', { orderedIds: ids }, t('reordered'));
    }

    document.addEventListener('pointermove', (e) => {
      const drag = state.folderDrag;
      if (!drag) return;
      if (!drag.active) {
        if (Math.abs(e.clientY - drag.startY) < 5) return;
        drag.active = true;
        closePopover();
        drag.sectionEl.classList.add('is-folder-dragging');
        document.body.classList.add('is-folder-dragging');
      }
      const sections = Array.from(document.querySelectorAll('#content > .folder-section[data-folder-id]'));
      if (sections.length < 2) return;
      clearPanelDropHints();
      let insertIdx = 0;
      for (let i = 0; i < sections.length; i++) {
        const r = sections[i].getBoundingClientRect();
        if (e.clientY >= r.top + r.height / 2) insertIdx = i + 1;
      }
      drag.targetIdx = insertIdx;
      if (insertIdx < sections.length) {
        sections[insertIdx].classList.add('is-drop-before');
      } else {
        sections[sections.length - 1].classList.add('is-drop-after');
      }
    });

    document.addEventListener('pointerup', () => finishPanelFolderDrag(true));
    document.addEventListener('pointercancel', () => finishPanelFolderDrag(false));

    syncTheme();
    new MutationObserver(() => {
      if (syncTheme() && state.data) render();
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (syncTheme() && state.data) render();
      });
    }

    refreshState({ silent: true });

    setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      if (state.busy || state.folderDrag?.active) return;
      if (!$('modalBackdrop').classList.contains('hidden')) return;
      if (!$('popover').classList.contains('hidden')) return;

      if (Date.now() - state.lastFullSyncAt >= FULL_POLL_MS) {
        refreshState({ silent: true });
        return;
      }
      try {
        const v = await apiGet('/api/version');
        if (v.version && v.version !== state.lastVersion) {
          refreshState({ silent: true });
        }
      } catch { }
    }, VERSION_POLL_MS);
  }

  init();
})();
