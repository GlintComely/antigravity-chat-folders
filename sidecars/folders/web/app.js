(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const POLL_INTERVAL_MS = 15000;

  const ICONS = {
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
    check: ['M20 6 9 17l-5-5'],
  };

  function makeIcon(name, size = 15) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    for (const d of (ICONS[name] || [])) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    }
    return svg;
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

  const state = {
    data: null,
    query: '',
    draggingChatId: '',
    toastTimer: null,
    busy: false,
  };

  // ---- Theme sync ----
  function syncTheme() {
    const rootBg = getComputedStyle(document.documentElement).getPropertyValue('--color-background-primary').trim();
    if (rootBg && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(rootBg)) {
      let hex = rootBg.slice(1);
      if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
      const r = parseInt(hex.slice(0, 2), 16) / 255;
      const g = parseInt(hex.slice(2, 4), 16) / 255;
      const b = parseInt(hex.slice(4, 6), 16) / 255;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      document.documentElement.dataset.theme = lum < 0.5 ? 'dark' : 'light';
      return;
    }
    const rgbMatch = rootBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (rgbMatch) {
      const lum = (0.2126 * Number(rgbMatch[1]) + 0.7152 * Number(rgbMatch[2]) + 0.0722 * Number(rgbMatch[3])) / 255;
      document.documentElement.dataset.theme = lum < 0.5 ? 'dark' : 'light';
      return;
    }
    const darkMedia = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = darkMedia ? 'dark' : 'light';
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
    if (!res.ok || json?.ok === false) throw new Error(json?.error || `请求失败 (${res.status})`);
    return json;
  }

  async function apiPost(path, body = {}) {
    const res = await getFetch()(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, activeConversationId: getActiveConvId() }),
    });
    const json = await res.json();
    if (!res.ok || json?.ok === false) throw new Error(json?.error || `操作失败 (${res.status})`);
    return json;
  }

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => t.classList.add('hidden'), 2200);
  }

  function openConversation(chatId) {
    if (window.sidecar?.ui?.toggleConversation) {
      window.sidecar.ui.toggleConversation(chatId, { openSidePanel: false });
      return;
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(chatId).then(
        () => showToast('已复制对话 ID（请在宿主侧边栏打开）'),
        () => showToast('请在 Antigravity 客户端内点击切换对话'),
      );
    } else {
      showToast('请在 Antigravity 客户端内点击切换对话');
    }
  }

  // ---- Popover & Modal helpers ----
  function closePopover() {
    const pop = $('popover');
    pop.classList.add('hidden');
    pop.textContent = '';
  }

  function openPopover(anchorEl, nodes) {
    const pop = $('popover');
    pop.textContent = '';
    for (const n of nodes) pop.appendChild(n);
    pop.classList.remove('hidden');

    const rect = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    let left = rect.right - popRect.width;
    let top = rect.bottom + 4;
    if (left < 8) left = 8;
    if (left + popRect.width > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - popRect.width - 8);
    }
    if (top + popRect.height > window.innerHeight - 8) {
      top = Math.max(8, rect.top - popRect.height - 4);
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

  // ---- Data actions ----
  async function refreshState({ silent = false } = {}) {
    if (state.busy) return;
    state.busy = true;
    try {
      state.data = await apiGet('/api/state');
      render();
      if (!silent) showToast('已刷新');
    } catch (err) {
      if (!silent) showToast(err.message || '读取失败');
    } finally {
      state.busy = false;
    }
  }

  async function mutate(path, body, okMsg) {
    try {
      state.data = await apiPost(path, body);
      render();
      if (okMsg) showToast(okMsg);
      return state.data;
    } catch (err) {
      showToast(err.message || '操作失败');
      return null;
    }
  }

  // ---- Folder modals ----
  function openFolderModal(existing = null) {
    const colors = state.data?.colors || ['#3b82f6', '#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#64748b'];
    let selectedColor = existing ? existing.color : colors[(state.data?.folders?.length || 0) % colors.length];
    const folders = state.data?.folders || [];
    const curIdx = existing ? folders.findIndex((f) => f.id === existing.id) : -1;

    const nameInput = el('input', {
      className: 'text-input',
      type: 'text',
      maxlength: 48,
      placeholder: '例如：系统折腾、常用工具、灵感随笔',
      value: existing ? existing.name : '',
    });

    const swatchRow = el('div', { className: 'swatch-row' });
    const renderSwatches = () => {
      swatchRow.textContent = '';
      for (const hex of colors) {
        const btn = el('button', {
          type: 'button',
          className: `swatch${hex.toLowerCase() === selectedColor.toLowerCase() ? ' is-selected' : ''}`,
          style: { backgroundColor: hex },
          title: hex,
          'aria-label': `选择颜色 ${hex}`,
          onClick: () => {
            selectedColor = hex;
            renderSwatches();
          },
        });
        swatchRow.appendChild(btn);
      }
    };
    renderSwatches();

    const save = async () => {
      const name = nameInput.value.trim();
      if (!name) {
        nameInput.focus();
        showToast('请输入文件夹名称');
        return;
      }
      if (existing) {
        const res = await mutate('/api/folder/update', { folderId: existing.id, name, color: selectedColor }, '已更新文件夹');
        if (res) closeModal();
      } else {
        const res = await mutate('/api/folder/create', { name, color: selectedColor }, `已创建「${name}」`);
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
      el('h2', { className: 'modal-title', text: existing ? '编辑文件夹' : '新建文件夹' }),
      el('div', {}, [
        el('label', { className: 'field-label', text: '名称' }),
        nameInput,
      ]),
      el('div', {}, [
        el('label', { className: 'field-label', text: '文件夹圆点色标（仅在本面板显示，不改聊天标题）' }),
        swatchRow,
      ]),
    ];

    if (existing && folders.length > 1) {
      const move = async (delta) => {
        const ids = folders.map((f) => f.id);
        const target = curIdx + delta;
        if (target < 0 || target >= ids.length) return;
        const [item] = ids.splice(curIdx, 1);
        ids.splice(target, 0, item);
        const res = await mutate('/api/folder/reorder', { orderedIds: ids }, '已调整顺序');
        if (res) closeModal();
      };
      bodyNodes.push(
        el('div', {}, [
          el('label', { className: 'field-label', text: '排序' }),
          el('div', { className: 'reorder-row' }, [
            el('button', { type: 'button', className: 'btn', disabled: curIdx <= 0, onClick: () => move(-1), text: '↑ 上移' }),
            el('button', { type: 'button', className: 'btn', disabled: curIdx >= folders.length - 1, onClick: () => move(1), text: '↓ 下移' }),
          ]),
        ]),
      );
    }

    bodyNodes.push(
      el('div', { className: 'modal-foot' }, [
        el('button', { type: 'button', className: 'btn', onClick: closeModal, text: '取消' }),
        el('button', { type: 'button', className: 'btn primary', onClick: save, text: existing ? '保存' : '创建' }),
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
      el('h2', { className: 'modal-title', text: `删除「${folder.name}」？` }),
      el('p', {
        className: 'modal-desc',
        text: count > 0
          ? `仅删除这个分类夹，里面的 ${count} 条聊天不会被删除或归档，会自动回到「未分类」。`
          : '这个文件夹目前是空的，删除后不会影响任何聊天。',
      }),
      el('div', { className: 'modal-foot' }, [
        el('button', { type: 'button', className: 'btn', onClick: closeModal, text: '取消' }),
        el('button', {
          type: 'button',
          className: 'btn danger',
          text: '删除文件夹',
          onClick: async () => {
            const res = await mutate('/api/folder/delete', { folderId: folder.id }, `已删除「${folder.name}」`);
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
      placeholder: '搜索要加入的对话…',
    });
    const list = el('div', { className: 'picker-list' });
    const confirmBtn = el('button', {
      type: 'button',
      className: 'btn primary',
      disabled: true,
      text: '加入文件夹',
      onClick: async () => {
        if (selected.size === 0) return;
        const res = await mutate(
          '/api/folder/add-chats',
          { folderId: folder.id, chatIds: Array.from(selected) },
          `已将 ${selected.size} 条对话放入「${folder.name}」`,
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
        list.appendChild(el('div', { className: 'folder-empty', text: chats.length === 0 ? '暂无可添加对话' : '没有更多匹配对话' }));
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
            confirmBtn.textContent = selected.size > 0 ? `加入 (${selected.size})` : '加入文件夹';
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
      el('h2', { className: 'modal-title', text: `添加对话到「${folder.name}」` }),
      search,
      list,
      el('div', { className: 'modal-foot' }, [
        el('button', { type: 'button', className: 'btn', onClick: closeModal, text: '取消' }),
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
        text: '导出分类备份 (JSON)',
        onClick: async () => {
          closePopover();
          try {
            const res = await apiGet('/api/export');
            const jsonText = JSON.stringify(res.backup, null, 2);
            const area = el('textarea', { className: 'textarea', readonly: true });
            area.value = jsonText;
            openModal([
              el('h2', { className: 'modal-title', text: '导出分类备份' }),
              el('p', { className: 'modal-desc', text: `备份路径：${state.data?.dataFilePath || 'folders.json'}` }),
              area,
              el('div', { className: 'modal-foot' }, [
                el('button', { type: 'button', className: 'btn', onClick: closeModal, text: '关闭' }),
                el('button', {
                  type: 'button',
                  className: 'btn primary',
                  text: '复制 JSON',
                  onClick: async () => {
                    try {
                      await navigator.clipboard.writeText(jsonText);
                      showToast('已复制备份 JSON');
                    } catch {
                      area.select();
                      showToast('请按 Ctrl+C 复制');
                    }
                  },
                }),
              ]),
            ]);
          } catch (err) {
            showToast(err.message || '导出失败');
          }
        },
      }),
      el('button', {
        type: 'button',
        className: 'pop-item',
        text: '导入分类备份 (JSON)',
        onClick: () => {
          closePopover();
          const area = el('textarea', { className: 'textarea', placeholder: '在这里粘贴之前导出的 JSON 备份…' });
          const doImport = async (mode) => {
            let parsed;
            try {
              parsed = JSON.parse(area.value.trim());
            } catch {
              showToast('JSON 格式不正确');
              return;
            }
            const res = await mutate('/api/import', { data: parsed, mode }, mode === 'replace' ? '已覆盖恢复分类' : '已合并导入分类');
            if (res) closeModal();
          };
          openModal([
            el('h2', { className: 'modal-title', text: '导入分类备份' }),
            el('p', { className: 'modal-desc', text: '「合并」会保留现有文件夹；「覆盖」会按备份重建文件夹关系（不影响实际聊天）。' }),
            area,
            el('div', { className: 'modal-foot' }, [
              el('button', { type: 'button', className: 'btn', onClick: closeModal, text: '取消' }),
              el('button', { type: 'button', className: 'btn', onClick: () => doImport('replace'), text: '覆盖' }),
              el('button', { type: 'button', className: 'btn primary', onClick: () => doImport('merge'), text: '合并' }),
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
    const nodes = [el('div', { className: 'pop-label', text: '移动到文件夹' })];

    if (folders.length === 0) {
      nodes.push(el('div', { className: 'folder-empty', text: '还没有文件夹，先新建一个吧' }));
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
              await mutate('/api/chat/assign', { chatId: chat.id, folderId: f.id }, `已移入「${f.name}」`);
            },
          }, [
            el('span', { className: 'folder-dot', style: { backgroundColor: f.color } }),
            el('span', { className: 'pop-item-text', text: f.name }),
            selected ? makeIcon('check', 13) : null,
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
          text: '移出到「未分类」',
          onClick: async () => {
            closePopover();
            await mutate('/api/chat/assign', { chatId: chat.id, folderId: '' }, '已移回「未分类」');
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
      }, [makeIcon('plus', 13), el('span', { text: '新建文件夹…' })]),
    );

    openPopover(anchor, nodes);
  }

  // ---- Drag helpers ----
  function wireDropZone(zoneEl, targetFolderId, labelName) {
    zoneEl.addEventListener('dragover', (e) => {
      if (!state.draggingChatId) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      zoneEl.classList.add('is-drop-target');
    });
    zoneEl.addEventListener('dragleave', (e) => {
      if (!zoneEl.contains(e.relatedTarget)) {
        zoneEl.classList.remove('is-drop-target');
      }
    });
    zoneEl.addEventListener('drop', async (e) => {
      e.preventDefault();
      zoneEl.classList.remove('is-drop-target');
      const chatId = state.draggingChatId || e.dataTransfer?.getData('text/plain') || '';
      state.draggingChatId = '';
      if (!chatId) return;
      const prevFid = state.data?.assignments?.[chatId] || '';
      if (prevFid === targetFolderId) return;
      await mutate('/api/chat/assign', { chatId, folderId: targetFolderId }, `已移至「${labelName}」`);
    });
  }

  // ---- Rendering ----
  function renderChatRow(chat, activeId) {
    const isActive = Boolean(activeId && chat.id === activeId);
    const isRunning = chat.runState === 'RUN_STATE_RUNNING';

    const moveBtn = el('button', {
      type: 'button',
      className: 'icon-btn chat-move-btn',
      title: '移动到文件夹',
      'aria-label': '移动到文件夹',
      onClick: (e) => {
        e.stopPropagation();
        openMoveMenu(moveBtn, chat);
      },
    }, [makeIcon('move', 13)]);

    const row = el('div', {
      className: `chat-row${isActive ? ' is-active' : ''}${isRunning ? ' is-running' : ''}`,
      draggable: true,
      title: chat.title,
      onClick: () => openConversation(chat.id),
    }, [
      el('span', { className: 'chat-dot', 'aria-hidden': 'true' }),
      el('span', { className: 'chat-title', text: chat.title }),
      moveBtn,
    ]);

    row.addEventListener('dragstart', (e) => {
      state.draggingChatId = chat.id;
      row.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', chat.id);
      }
    });
    row.addEventListener('dragend', () => {
      state.draggingChatId = '';
      row.classList.remove('is-dragging');
      document.querySelectorAll('.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
    });

    return row;
  }

  function render() {
    const data = state.data;
    if (!data) return;

    const chats = data.chats || [];
    const folders = data.folders || [];
    const assignments = data.assignments || {};
    const activeId = getActiveConvId() || data.activeConversationId || '';
    const q = state.query.trim().toLowerCase();

    $('totalCount').textContent = String(chats.length);
    $('offlineBanner').classList.toggle('hidden', Boolean(data.connected));
    $('btnClearSearch').classList.toggle('hidden', !state.query);

    const content = $('content');
    content.textContent = '';

    const validFolderIds = new Set(folders.map((f) => f.id));
    const grouped = new Map(folders.map((f) => [f.id, []]));
    const unclassified = [];

    for (const chat of chats) {
      if (q && !chat.title.toLowerCase().includes(q)) continue;
      const fid = assignments[chat.id];
      if (fid && validFolderIds.has(fid)) {
        grouped.get(fid).push(chat);
      } else {
        unclassified.push(chat);
      }
    }

    if (folders.length === 0) {
      content.appendChild(
        el('div', { className: 'empty-global' }, [
          el('div', { text: '还没有自定义文件夹' }),
          el('button', {
            type: 'button',
            className: 'cta-btn',
            text: '+ 新建第一个文件夹',
            onClick: () => openFolderModal(null),
          }),
        ]),
      );
    }

    // Custom folders
    for (const folder of folders) {
      const items = grouped.get(folder.id) || [];
      const forceExpand = Boolean(q && items.length > 0);
      const isCollapsed = !forceExpand && Boolean(folder.collapsed);

      const section = el('section', {
        className: `folder-section${isCollapsed ? ' is-collapsed' : ''}`,
      });

      const addBtn = el('button', {
        type: 'button',
        className: 'icon-btn',
        title: '添加对话到此文件夹',
        'aria-label': '添加对话到此文件夹',
        onClick: (e) => {
          e.stopPropagation();
          openAddChatsModal(folder);
        },
      }, [makeIcon('plus', 13)]);

      const editBtn = el('button', {
        type: 'button',
        className: 'icon-btn',
        title: '重命名 / 换色 / 排序',
        'aria-label': '编辑文件夹',
        onClick: (e) => {
          e.stopPropagation();
          openFolderModal(folder);
        },
      }, [makeIcon('edit', 13)]);

      const delBtn = el('button', {
        type: 'button',
        className: 'icon-btn danger',
        title: '删除文件夹（不删聊天）',
        'aria-label': '删除文件夹',
        onClick: (e) => {
          e.stopPropagation();
          openDeleteFolderModal(folder);
        },
      }, [makeIcon('trash', 13)]);

      const header = el('div', {
        className: 'folder-header',
        onClick: () => {
          if (q) return;
          mutate('/api/folder/update', { folderId: folder.id, collapsed: !folder.collapsed });
        },
      }, [
        el('span', { className: 'folder-chevron' }, [makeIcon('chevron', 13)]),
        el('span', { className: 'folder-dot', style: { backgroundColor: folder.color } }),
        el('span', { className: 'folder-name', text: folder.name, title: folder.name }),
        el('span', { className: 'folder-count', text: String(items.length) }),
        el('div', { className: 'folder-tools' }, [addBtn, editBtn, delBtn]),
      ]);

      section.appendChild(header);

      if (!isCollapsed) {
        const body = el('div', { className: 'folder-body' });
        if (items.length === 0) {
          body.appendChild(el('div', { className: 'folder-empty', text: q ? '无匹配对话' : '拖入对话或点 + 添加' }));
        } else {
          for (const chat of items) {
            body.appendChild(renderChatRow(chat, activeId));
          }
        }
        section.appendChild(body);
      }

      wireDropZone(section, folder.id, folder.name);
      content.appendChild(section);
    }

    // Unclassified section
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
        el('span', { className: 'folder-chevron' }, [makeIcon('chevron', 13)]),
        el('span', { className: 'folder-name', text: '未分类' }),
        el('span', { className: 'folder-count', text: String(unclassified.length) }),
      ]),
    );
    if (!uCollapsed) {
      const uBody = el('div', { className: 'folder-body' });
      if (unclassified.length === 0) {
        uBody.appendChild(el('div', { className: 'folder-empty', text: q ? '无匹配对话' : '所有对话都已分类' }));
      } else {
        for (const chat of unclassified) {
          uBody.appendChild(renderChatRow(chat, activeId));
        }
      }
      uSection.appendChild(uBody);
    }
    wireDropZone(uSection, '', '未分类');
    content.appendChild(uSection);
  }

  // ---- Init ----
  function init() {
    $('brandIcon').appendChild(makeIcon('folder', 15));
    $('btnNewFolder').appendChild(makeIcon('folderPlus', 15));
    $('btnRefresh').appendChild(makeIcon('refresh', 14));
    $('btnMore').appendChild(makeIcon('more', 15));
    $('searchIcon').appendChild(makeIcon('search', 13));
    $('btnClearSearch').appendChild(makeIcon('x', 12));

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
        closePopover();
        closeModal();
      }
    });

    syncTheme();
    new MutationObserver(syncTheme).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style', 'class', 'data-theme'],
    });
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme);
    }

    refreshState({ silent: true });

    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (state.draggingChatId) return;
      if (!$('modalBackdrop').classList.contains('hidden')) return;
      if (!$('popover').classList.contains('hidden')) return;
      refreshState({ silent: true });
    }, POLL_INTERVAL_MS);
  }

  init();
})();
