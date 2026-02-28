const API = 'http://localhost:4005/api/v1';

let posts = [];
let activePostId = null;
let activePostTitle = '';

// ── DOM ──
const postsFeed    = document.getElementById('postsFeed');
const loadingState = document.getElementById('loadingState');
const emptyState   = document.getElementById('emptyState');
const postCount    = document.getElementById('postCount');
const statusDot    = document.getElementById('statusDot');
const postTitle    = document.getElementById('postTitle');
const postBody     = document.getElementById('postBody');
const publishBtn   = document.getElementById('publishBtn');
const publishText  = document.getElementById('publishText');
const publishSpinner = document.getElementById('publishSpinner');
const postError    = document.getElementById('postError');
const toast        = document.getElementById('toast');

// Comment modal
const commentModal      = document.getElementById('commentModal');
const commentModalTitle = document.getElementById('commentModalTitle');
const commentUser       = document.getElementById('commentUser');
const commentBody       = document.getElementById('commentBody');
const commentBtn        = document.getElementById('commentBtn');
const commentText       = document.getElementById('commentText');
const commentSpinner    = document.getElementById('commentSpinner');
const commentError      = document.getElementById('commentError');
const commentsList      = document.getElementById('commentsList');

// Like modal
const likeModal = document.getElementById('likeModal');
const likeUser  = document.getElementById('likeUser');
const likeError = document.getElementById('likeError');

// ── Init ──
document.addEventListener('DOMContentLoaded', fetchPosts);

// Close modals on overlay click
commentModal.addEventListener('click', e => { if (e.target === commentModal) closeCommentModal(); });
likeModal.addEventListener('click',    e => { if (e.target === likeModal)    closeLikeModal(); });

// ── API Helper ──
async function api(endpoint, options = {}) {
  const res = await fetch(`${API}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// ── Fetch Posts ──
async function fetchPosts() {
  showLoading(true);
  try {
    const data = await api('/posts');
    posts = data.posts || [];
    setStatus('online');
    updateCount();
    renderPosts();
  } catch (err) {
    setStatus('offline');
    showEmpty('Could not connect to server.');
  } finally {
    showLoading(false);
  }
}

// ── Create Post ──
async function createPost() {
  const title = postTitle.value.trim();
  const body  = postBody.value.trim();
  if (!title) { showPostError('Title is required.'); return; }
  if (!body)  { showPostError('Body is required.'); return; }
  hidePostError();
  setPublishLoading(true);
  try {
    await api('/posts/create', {
      method: 'POST',
      body: JSON.stringify({ title, body }),
    });
    postTitle.value = '';
    postBody.value = '';
    showToast('Post published! ✦', 'success');
    await fetchPosts();
  } catch (err) {
    showPostError(err.message || 'Failed to publish.');
  } finally {
    setPublishLoading(false);
  }
}

// ── Render Posts ──
function renderPosts() {
  postsFeed.innerHTML = '';
  if (!posts.length) { showEmpty('No posts yet. Be the first to write!'); return; }
  emptyState.classList.add('hidden');

  posts.forEach((post, i) => {
    const card = document.createElement('div');
    card.className = 'post-card';
    card.style.animationDelay = `${i * 50}ms`;

    const likesCount    = post.likes?.length    || 0;
    const commentsCount = post.comments?.length || 0;

    card.innerHTML = `
      <div class="post-meta-top">
        <span class="post-num">Post #${String(i + 1).padStart(2, '0')}</span>
      </div>
      <h2 class="post-title">${escHtml(post.title)}</h2>
      <p class="post-body">${escHtml(post.body)}</p>
      <div class="post-actions">
        <button class="action-btn" onclick="openLikeModal('${post._id}')">
          ❤ <span class="count">${likesCount}</span> Like${likesCount !== 1 ? 's' : ''}
        </button>
        <button class="action-btn" onclick="openCommentModal('${post._id}', \`${escHtml(post.title)}\`)">
          💬 <span class="count">${commentsCount}</span> Comment${commentsCount !== 1 ? 's' : ''}
        </button>
      </div>
    `;
    postsFeed.appendChild(card);
  });
}

// ── Comment Modal ──
function openCommentModal(postId, title) {
  activePostId = postId;
  activePostTitle = title;
  commentModalTitle.textContent = `Comments on "${title.slice(0, 40)}${title.length > 40 ? '…' : ''}"`;
  commentUser.value = '';
  commentBody.value = '';
  hideCommentError();
  renderComments(postId);
  commentModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeCommentModal() {
  commentModal.classList.add('hidden');
  document.body.style.overflow = '';
  activePostId = null;
}

function renderComments(postId) {
  const post = posts.find(p => p._id === postId);
  const comments = post?.comments || [];
  if (!comments.length) {
    commentsList.innerHTML = '<p class="no-comments">No comments yet. Be the first!</p>';
    return;
  }
  commentsList.innerHTML = `<div class="comments-title">Comments (${comments.length})</div>` +
    comments.map(c => `
      <div class="comment-item">
        <div class="comment-user">${escHtml(c.user || 'Anonymous')}</div>
        <div class="comment-body">${escHtml(c.body)}</div>
      </div>
    `).join('');
}

async function submitComment() {
  const user = commentUser.value.trim();
  const body = commentBody.value.trim();
  if (!user) { showCommentError('Please enter your name.'); return; }
  if (!body) { showCommentError('Comment cannot be empty.'); return; }
  hideCommentError();
  setCommentLoading(true);
  try {
    await api('/comments/create', {
      method: 'POST',
      body: JSON.stringify({ post: activePostId, user, body }),
    });
    commentUser.value = '';
    commentBody.value = '';
    showToast('Comment posted!', 'success');
    await fetchPosts();
    renderComments(activePostId);
  } catch (err) {
    showCommentError(err.message || 'Failed to post comment.');
  } finally {
    setCommentLoading(false);
  }
}

// ── Like Modal ──
function openLikeModal(postId) {
  activePostId = postId;
  likeUser.value = '';
  hideLikeError();
  likeModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeLikeModal() {
  likeModal.classList.add('hidden');
  document.body.style.overflow = '';
  activePostId = null;
}

async function submitLike() {
  const user = likeUser.value.trim();
  if (!user) { showLikeError('Please enter your name.'); return; }
  hideLikeError();
  try {
    await api('/likes/like', {
      method: 'POST',
      body: JSON.stringify({ post: activePostId, user }),
    });
    showToast('Liked! ❤', 'success');
    closeLikeModal();
    await fetchPosts();
  } catch (err) {
    showLikeError(err.message || 'Failed to like.');
  }
}

// ── Helpers ──
function showLoading(show) {
  loadingState.classList.toggle('hidden', !show);
  if (show) postsFeed.innerHTML = '';
}

function showEmpty(msg) {
  emptyState.classList.remove('hidden');
  emptyState.querySelector('p').textContent = msg;
}

function setStatus(s) { statusDot.className = `status-dot ${s}`; }

function updateCount() {
  const n = posts.length;
  postCount.textContent = `${n} post${n !== 1 ? 's' : ''}`;
}

function setPublishLoading(on) {
  publishBtn.disabled = on;
  publishText.classList.toggle('hidden', on);
  publishSpinner.classList.toggle('hidden', !on);
}

function setCommentLoading(on) {
  commentBtn.disabled = on;
  commentText.classList.toggle('hidden', on);
  commentSpinner.classList.toggle('hidden', !on);
}

function showPostError(msg)   { postError.textContent = msg; postError.classList.remove('hidden'); }
function hidePostError()      { postError.classList.add('hidden'); }
function showCommentError(m)  { commentError.textContent = m; commentError.classList.remove('hidden'); }
function hideCommentError()   { commentError.classList.add('hidden'); }
function showLikeError(m)     { likeError.textContent = m; likeError.classList.remove('hidden'); }
function hideLikeError()      { likeError.classList.add('hidden'); }

let toastT;
function showToast(msg, type = 'success') {
  clearTimeout(toastT);
  toast.textContent = msg;
  toast.className = `toast ${type}`;
  setTimeout(() => toast.classList.add('show'), 10);
  toastT = setTimeout(() => toast.classList.remove('show'), 3000);
}

function escHtml(str) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
