// Blog detail page logic
(function () {
  const apiBaseUrl = "http://localhost:3000/api";

  function qs(sel) {
    return document.querySelector(sel);
  }

  function getParam(name) {
    const url = new URL(window.location.href);
    return url.searchParams.get(name);
  }

  function renderTags(tags) {
    const container = qs('#tagsContainer');
    if (!container) return;
    container.innerHTML = '';
    (tags || []).forEach(tag => {
      const span = document.createElement('span');
      span.className = 'inline-block bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-1 rounded text-xs';
      span.textContent = tag;
      container.appendChild(span);
    });
  }

  function showLoading(show) {
    const loading = qs('#blogLoading');
    const article = qs('#blogArticle');
    const error = qs('#blogError');
    if (loading) loading.classList.toggle('hidden', !show);
    if (article) article.classList.toggle('hidden', show);
    if (error) error.classList.add('hidden');
  }

  function showError(message) {
    const error = qs('#blogError');
    const msg = qs('#blogErrorMessage');
    if (error) error.classList.remove('hidden');
    if (msg) msg.textContent = message || 'Could not load blog.';
    const loading = qs('#blogLoading');
    if (loading) loading.classList.add('hidden');
  }

  async function fetchJSON(url, options = {}) {
    const token = localStorage.getItem('authToken');
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    };
    const res = await fetch(url, { headers, ...options });
    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const data = await res.json();
        if (data && data.error) errMsg = data.error;
      } catch {}
      throw new Error(errMsg);
    }
    return res.json();
  }

  function renderBlog(blog) {
    qs('#blogTitle').textContent = blog.title;
    const author = blog.author?.username || 'Anonymous';
    const date = new Date(blog.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    qs('#blogMeta').textContent = `${author} • ${date}`;
    qs('#blogReadTime').textContent = `${blog.readTime || 5} min read`;
    renderTags(blog.tags);

    const contentEl = qs('#blogContent');
    if (contentEl) {
      contentEl.textContent = blog.content || '';
    }
  }

  function commentItem(comment, isReply = false) {
    const wrapper = document.createElement('div');
    wrapper.className = `${isReply ? 'ml-6' : ''} p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900`;

    const author = comment.author?.username || 'User';
    const when = new Date(comment.createdAt).toLocaleString();
    const header = document.createElement('div');
    header.className = 'flex items-center justify-between mb-2';
    header.innerHTML = `
      <div class="text-sm text-gray-700 dark:text-gray-300 font-medium">${author}</div>
      <div class="text-xs text-gray-500 dark:text-gray-400">${when}${comment.isEdited ? ' • edited' : ''}</div>
    `;
    const body = document.createElement('div');
    body.className = 'text-gray-800 dark:text-gray-200 text-sm whitespace-pre-line';
    body.textContent = comment.content;
    wrapper.appendChild(header);
    wrapper.appendChild(body);
    return wrapper;
  }

  function renderComments(list) {
    const container = qs('#commentsContainer');
    if (!container) return;
    container.innerHTML = '';
    if (!list || list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'text-gray-500 dark:text-gray-400 text-sm';
      empty.textContent = 'No comments yet.';
      container.appendChild(empty);
      return;
    }

    list.forEach(c => {
      const block = document.createElement('div');
      block.className = 'space-y-3';
      block.appendChild(commentItem(c));
      (c.replies || []).forEach(r => block.appendChild(commentItem(r, true)));
      container.appendChild(block);
    });
  }

  function setupCommentForm(blogId) {
    const form = qs('#commentForm');
    const textarea = qs('#commentContent');
    const loginPrompt = qs('#loginPrompt');
    const submitBtn = qs('#submitComment');

    const token = localStorage.getItem('authToken');
    const isLoggedIn = !!token;
    if (!isLoggedIn) {
      if (loginPrompt) loginPrompt.classList.remove('hidden');
      if (submitBtn) submitBtn.disabled = true;
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!textarea || !textarea.value.trim()) return;
        try {
          await fetchJSON(`${apiBaseUrl}/comments`, {
            method: 'POST',
            body: JSON.stringify({ content: textarea.value.trim(), blog: blogId })
          });
          textarea.value = '';
          if (window.axiaApp && window.axiaApp.showNotification) {
            window.axiaApp.showNotification('Comment submitted for moderation', 'success');
          }
          // Optimistically prepend pending comment
          const container = qs('#commentsContainer');
          if (container) {
            const pending = document.createElement('div');
            pending.className = 'p-4 rounded-lg border border-yellow-200 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-900/20';
            pending.innerHTML = '<div class="text-sm text-yellow-800 dark:text-yellow-200">Your comment is awaiting moderation.</div>';
            container.prepend(pending);
          }
        } catch (err) {
          if (window.axiaApp && window.axiaApp.showNotification) {
            window.axiaApp.showNotification(err.message || 'Failed to post comment', 'error');
          }
        }
      });
    }
  }

  async function init() {
    const id = getParam('id');
    if (!id) {
      showError('Missing blog id.');
      return;
    }
    showLoading(true);
    try {
      const { blog } = await fetchJSON(`${apiBaseUrl}/blogs/${id}`);
      renderBlog(blog);
      showLoading(false);
      // Load comments
      try {
        const data = await fetchJSON(`${apiBaseUrl}/comments/blog/${id}?status=approved`);
        renderComments(data.comments || []);
      } catch (err) {
        renderComments([]);
      }
      setupCommentForm(id);
    } catch (err) {
      showError(err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();

