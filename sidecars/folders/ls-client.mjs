const DEFAULT_TIMEOUT_MS = 5000;
const MAX_PAGES = 10;
const PAGE_SIZE = 100;

export function isNoProjectId(projectId) {
  const pid = typeof projectId === 'string' ? projectId.trim() : '';
  return !pid || pid === 'outside-of-project';
}

function pickDisplayTitle(conv) {
  const title = typeof conv?.annotations?.title === 'string' ? conv.annotations.title.trim() : '';
  if (title) return title.replace(/\s+/g, ' ');
  const summary = typeof conv?.state?.summary === 'string' ? conv.state.summary.trim() : '';
  if (summary) {
    const clean = summary.replace(/\s+/g, ' ');
    return clean.length > 100 ? `${clean.slice(0, 100)}…` : clean;
  }
  const id = typeof conv?.id === 'string' ? conv.id : '';
  return id ? id.slice(0, 8) : '未命名对话';
}

/**
 * Pure read-only ConversationService query.
 * Strictly returns only standalone ("no project") non-archived conversations.
 */
export async function listLiveConversations(options = {}) {
  const lsAddress = String(options.lsAddress ?? process.env.ANTIGRAVITY_LS_ADDRESS ?? '').trim();
  const csrfToken = String(options.csrfToken ?? process.env.ANTIGRAVITY_CSRF_TOKEN ?? '').trim();
  if (!lsAddress || !csrfToken) {
    return { ok: false, reason: 'missing_ls_env', conversations: [], projectChatIds: [] };
  }

  const all = [];
  const projectChatIds = [];
  const seen = new Set();
  let pageToken = '';

  for (let page = 0; page < MAX_PAGES; page++) {
    const body = { pageSize: PAGE_SIZE, includeArchived: false };
    if (pageToken) body.pageToken = pageToken;

    let res;
    try {
      res = await fetch(`http://${lsAddress}/product.v1.ConversationService/ListConversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Connect-Protocol-Version': '1',
          'x-antigravity-csrf-token': csrfToken,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
      });
    } catch (err) {
      if (page === 0) {
        return {
          ok: false,
          reason: 'unreachable',
          detail: err?.message || String(err),
          conversations: [],
          projectChatIds: [],
        };
      }
      break;
    }

    if (!res.ok) {
      if (page === 0) {
        return { ok: false, reason: `http_${res.status}`, conversations: [], projectChatIds: [] };
      }
      break;
    }

    const data = await res.json();
    const chunk = Array.isArray(data?.conversations) ? data.conversations : [];
    for (const conv of chunk) {
      const id = typeof conv?.id === 'string' ? conv.id.trim() : '';
      if (!id || seen.has(id)) continue;
      if (conv?.annotations?.archived) continue;
      seen.add(id);

      const projectId = typeof conv?.metadata?.projectId === 'string' ? conv.metadata.projectId.trim() : '';
      if (!isNoProjectId(projectId)) {
        projectChatIds.push(id);
        continue;
      }

      all.push({
        id,
        title: pickDisplayTitle(conv),
        projectId: projectId || 'outside-of-project',
        pinned: Boolean(conv?.annotations?.pinned),
        updateTime: conv?.state?.updateTime || conv?.metadata?.createTime || '',
        runState: conv?.state?.runState || 'RUN_STATE_IDLE',
      });
    }

    pageToken = typeof data?.nextPageToken === 'string' ? data.nextPageToken : '';
    if (!pageToken || chunk.length === 0) break;
  }

  all.sort((a, b) => String(b.updateTime).localeCompare(String(a.updateTime)));
  return { ok: true, conversations: all, projectChatIds };
}
