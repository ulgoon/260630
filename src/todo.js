const store = {
  load() { return JSON.parse(localStorage.getItem('tasks-v1') || '[]'); },
  save(tasks) { localStorage.setItem('tasks-v1', JSON.stringify(tasks)); }
};

let tasks     = store.load();
let filter    = 'active';
let editingId = null;

/* ── Actions ── */
function addTask(title, description, dueDate) {
  tasks.unshift({ id: Date.now(), title, description, dueDate, done: false });
  store.save(tasks);
  render();
}

function toggleDone(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;

  if (filter === 'active' && !t.done) {
    const card = document.querySelector(`.task-card[data-id="${id}"]`);
    if (card) {
      card.classList.add('is-removing');
      let called = false;
      const finish = () => {
        if (called) return;
        called = true;
        t.done = true;
        store.save(tasks);
        render();
      };
      card.addEventListener('transitionend', finish, { once: true });
      setTimeout(finish, 400);
      return;
    }
  }

  t.done = !t.done;
  store.save(tasks);
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  store.save(tasks);
  render();
}

function setFilter(btn) {
  filter = btn.dataset.filter;
  document.querySelectorAll('.filter-btn').forEach(b => {
    const sel = b === btn;
    b.classList.toggle('active', sel);
    b.setAttribute('aria-selected', sel);
  });
  const fab = document.getElementById('fab');
  if (filter === 'done') {
    closeSheet();
    fab.classList.add('trash-mode');
    fab.setAttribute('aria-label', '완료된 작업 모두 삭제');
  } else {
    fab.classList.remove('trash-mode');
    fab.setAttribute('aria-label', '새 작업 추가');
  }
  render();
}

/* ── Due date display ── */
function dueMeta(str) {
  if (!str) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const due   = new Date(str + 'T00:00:00');
  const days  = Math.round((due - today) / 86400000);
  if (days < 0)   return { label: `${Math.abs(days)}d overdue`, cls: 'overdue' };
  if (days === 0) return { label: 'Today',    cls: 'today'  };
  if (days === 1) return { label: 'Tomorrow', cls: 'normal' };
  if (days < 8)   return { label: `${days} days`, cls: 'normal' };
  return {
    label: due.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
    cls: 'normal'
  };
}

/* ── Render ── */
function esc(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function render() {
  const visible = tasks.filter(t =>
    filter === 'active' ? !t.done :
    filter === 'done'   ?  t.done : true
  );

  const activeCount = tasks.filter(t => !t.done).length;
  const totalCount  = tasks.length;
  const countEl     = document.getElementById('count');
  if (totalCount === 0) {
    countEl.textContent = '';
    countEl.classList.remove('all-done');
  } else if (activeCount === 0) {
    countEl.textContent = `0 / ${totalCount}`;
    countEl.classList.add('all-done');
  } else {
    countEl.textContent = `${activeCount} / ${totalCount} remaining`;
    countEl.classList.remove('all-done');
  }

  const list = document.getElementById('list');

  if (visible.length === 0) {
    const msgs = {
      active: ['Nothing active', 'Tap + to add your first task'],
      done:   ['No completed tasks', 'Finish something!'],
      all:    ['No tasks yet', 'Tap + to get started']
    };
    const [t, s] = msgs[filter];
    list.innerHTML = `
      <div class="empty" role="status">
        <div class="empty-ring" aria-hidden="true"></div>
        <p class="empty-title">${t}</p>
        <p class="empty-sub">${s}</p>
      </div>`;
    return;
  }

  list.innerHTML = visible.map(t => {
    const meta = !t.done ? dueMeta(t.dueDate) : null;
    const chip = meta ? `
      <div class="task-meta">
        <span class="due-chip ${meta.cls}" aria-label="Due: ${meta.label}">
          <svg width="9" height="9" viewBox="0 0 9 9" fill="none" aria-hidden="true">
            <circle cx="4.5" cy="4.5" r="3.8" stroke="currentColor" stroke-width="1.2"/>
            <path d="M4.5 2.4V4.5L6 5.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
          </svg>
          ${esc(meta.label)}
        </span>
      </div>` : '';

    return `
      <article class="task-card${t.done ? ' is-done' : ''}" data-id="${t.id}">
        <div class="task-check"
             onclick="toggleDone(${t.id})"
             role="checkbox"
             aria-checked="${t.done}"
             aria-label="Mark ${esc(t.title)} as ${t.done ? 'not done' : 'done'}"
             tabindex="0"
             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleDone(${t.id})}">
          <div class="check-ring">
            <svg class="check-mark" width="11" height="9" viewBox="0 0 11 9" fill="none" aria-hidden="true">
              <path d="M1 4L4.5 7.5L10 1" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </div>

        <div class="task-body">
          <div class="task-title">${esc(t.title)}</div>
          ${t.description ? `<div class="task-desc">${esc(t.description)}</div>` : ''}
          ${chip}
        </div>

        <div class="task-actions">
          <button class="action-btn edit" onclick="openSheet(${t.id})" aria-label="Edit task: ${esc(t.title)}">
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
              <path d="M9 2L11 4L4.5 10.5H2.5V8.5L9 2Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <button class="action-btn del" onclick="deleteTask(${t.id})" aria-label="Delete task: ${esc(t.title)}">
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
              <path d="M2 2L11 11M2 11L11 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      </article>`;
  }).join('');
}

/* ── FAB routing ── */
function onFabClick() {
  if (filter === 'done') promptClearDone();
  else openSheet();
}

/* ── Clear done ── */
function promptClearDone() {
  const count = tasks.filter(t => t.done).length;
  if (count === 0) return;
  document.getElementById('confirm-body').textContent =
    `완료된 작업 ${count}개를 삭제할까요? 이 작업은 되돌릴 수 없습니다.`;
  document.getElementById('confirm-overlay').classList.add('is-open');
  document.getElementById('confirm-modal').classList.add('is-open');
}

function closeConfirm() {
  document.getElementById('confirm-overlay').classList.remove('is-open');
  document.getElementById('confirm-modal').classList.remove('is-open');
}

function clearDone() {
  tasks = tasks.filter(t => !t.done);
  store.save(tasks);
  closeConfirm();
  render();
}

/* ── Sheet ── */
function openSheet(id) {
  editingId = id || null;

  if (editingId) {
    const t = tasks.find(t => t.id === editingId);
    if (!t) return;
    document.getElementById('f-title').value = t.title;
    document.getElementById('f-desc').value  = t.description || '';
    document.getElementById('f-due').value   = t.dueDate || '';
    document.getElementById('sheet-title').textContent = 'Edit Task';
    document.getElementById('submit-btn').textContent  = 'Save Changes';
  } else {
    document.getElementById('form').reset();
    document.getElementById('sheet-title').textContent = 'New Task';
    document.getElementById('submit-btn').textContent  = 'Add Task';
  }

  document.getElementById('sheet').classList.add('is-open');
  document.getElementById('overlay').classList.add('is-open');
  document.getElementById('fab').classList.add('is-open');
  document.getElementById('fab').setAttribute('aria-expanded', 'true');
  setTimeout(() => document.getElementById('f-title').focus(), 100);
}

function closeSheet() {
  editingId = null;
  document.getElementById('sheet').classList.remove('is-open');
  document.getElementById('overlay').classList.remove('is-open');
  document.getElementById('fab').classList.remove('is-open');
  document.getElementById('fab').setAttribute('aria-expanded', 'false');
  document.getElementById('form').reset();
  document.getElementById('sheet-title').textContent = 'New Task';
  document.getElementById('submit-btn').textContent  = 'Add Task';
}

function handleSubmit(e) {
  e.preventDefault();
  const title = document.getElementById('f-title').value.trim();
  if (!title) { document.getElementById('f-title').focus(); return; }

  const description = document.getElementById('f-desc').value.trim();
  const dueDate     = document.getElementById('f-due').value;

  if (editingId) {
    const t = tasks.find(t => t.id === editingId);
    if (t) { t.title = title; t.description = description; t.dueDate = dueDate; }
    store.save(tasks);
  } else {
    tasks.unshift({ id: Date.now(), title, description, dueDate, done: false });
    store.save(tasks);
  }

  closeSheet();
  render();
}

/* ── Keyboard ── */
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (document.getElementById('confirm-modal').classList.contains('is-open')) closeConfirm();
  else if (document.getElementById('sheet').classList.contains('is-open')) closeSheet();
});

render();
