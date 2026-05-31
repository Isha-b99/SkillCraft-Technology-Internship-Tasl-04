// ===== State =====
let tasks = JSON.parse(localStorage.getItem('todo-tasks') || '[]');
let currentFilter = 'all';
let editingId = null;

// ===== DOM Refs =====
const taskInput    = document.getElementById('task-input');
const taskDate     = document.getElementById('task-date');
const taskTime     = document.getElementById('task-time');
const taskPriority = document.getElementById('task-priority');
const addBtn       = document.getElementById('add-btn');
const taskList     = document.getElementById('task-list');
const emptyState   = document.getElementById('empty-state');
const totalCount   = document.getElementById('total-count');
const doneCount    = document.getElementById('done-count');
const filterBtns   = document.querySelectorAll('.filter-btn');

// Modal
const modalOverlay  = document.getElementById('modal-overlay');
const editInput     = document.getElementById('edit-input');
const editDate      = document.getElementById('edit-date');
const editTime      = document.getElementById('edit-time');
const editPriority  = document.getElementById('edit-priority');
const modalCancel   = document.getElementById('modal-cancel');
const modalSave     = document.getElementById('modal-save');

// ===== Helpers =====
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function save() {
  localStorage.setItem('todo-tasks', JSON.stringify(tasks));
}

function formatDateTime(date, time) {
  const parts = [];
  if (date) {
    const d = new Date(date + 'T00:00:00');
    parts.push(d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }));
  }
  if (time) {
    const [h, m] = time.split(':');
    const ampm = +h >= 12 ? 'PM' : 'AM';
    parts.push(`${(+h % 12 || 12)}:${m} ${ampm}`);
  }
  return parts.join(' · ');
}

function updateStats() {
  totalCount.textContent = tasks.length;
  doneCount.textContent  = tasks.filter(t => t.completed).length;
}

// ===== Render =====
function render() {
  const filtered = tasks.filter(t => {
    if (currentFilter === 'pending')   return !t.completed;
    if (currentFilter === 'completed') return t.completed;
    return true;
  });

  // Clear tasks (keep empty state node)
  Array.from(taskList.children).forEach(c => {
    if (c.id !== 'empty-state') c.remove();
  });

  if (filtered.length === 0) {
    emptyState.style.display = 'block';
    updateStats();
    return;
  }

  emptyState.style.display = 'none';

  filtered.forEach(task => {
    const item = document.createElement('div');
    item.className = 'task-item' + (task.completed ? ' completed' : '');
    item.dataset.id = task.id;

    const dt = formatDateTime(task.date, task.time);

    item.innerHTML = `
      <div class="task-check" onclick="toggleComplete('${task.id}')" title="Mark complete">
        ${task.completed ? '✓' : ''}
      </div>
      <div class="task-content">
        <div class="task-name">${escapeHtml(task.name)}</div>
        <div class="task-meta">
          ${dt ? `<span class="task-date-time">📅 ${dt}</span>` : ''}
          <span class="priority-badge ${task.priority}">${task.priority}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-icon edit" onclick="openEdit('${task.id}')" title="Edit">✏️</button>
        <button class="btn-icon delete" onclick="deleteTask('${task.id}')" title="Delete">🗑️</button>
      </div>
    `;

    taskList.appendChild(item);
  });

  updateStats();
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ===== Add Task =====
function addTask() {
  const name = taskInput.value.trim();
  if (!name) {
    taskInput.focus();
    taskInput.style.borderColor = 'var(--danger)';
    setTimeout(() => taskInput.style.borderColor = '', 800);
    return;
  }

  const task = {
    id:        genId(),
    name,
    date:      taskDate.value,
    time:      taskTime.value,
    priority:  taskPriority.value,
    completed: false,
    createdAt: Date.now()
  };

  tasks.unshift(task);
  save();

  // Reset form
  taskInput.value    = '';
  taskDate.value     = '';
  taskTime.value     = '';
  taskPriority.value = 'medium';

  render();
}

addBtn.addEventListener('click', addTask);

taskInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addTask();
});

// ===== Toggle Complete =====
function toggleComplete(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  t.completed = !t.completed;
  save();
  render();
}

// ===== Delete =====
function deleteTask(id) {
  const item = taskList.querySelector(`[data-id="${id}"]`);
  if (item) {
    item.style.transition = 'opacity 0.25s, transform 0.25s';
    item.style.opacity = '0';
    item.style.transform = 'translateX(20px)';
    setTimeout(() => {
      tasks = tasks.filter(t => t.id !== id);
      save();
      render();
    }, 250);
  }
}

// ===== Edit =====
function openEdit(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;

  editingId           = id;
  editInput.value     = t.name;
  editDate.value      = t.date  || '';
  editTime.value      = t.time  || '';
  editPriority.value  = t.priority;

  modalOverlay.classList.add('show');
  editInput.focus();
}

modalCancel.addEventListener('click', () => {
  modalOverlay.classList.remove('show');
  editingId = null;
});

modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) {
    modalOverlay.classList.remove('show');
    editingId = null;
  }
});

modalSave.addEventListener('click', () => {
  if (!editingId) return;
  const name = editInput.value.trim();
  if (!name) { editInput.focus(); return; }

  const t = tasks.find(t => t.id === editingId);
  if (t) {
    t.name     = name;
    t.date     = editDate.value;
    t.time     = editTime.value;
    t.priority = editPriority.value;
    save();
    render();
  }

  modalOverlay.classList.remove('show');
  editingId = null;
});

// ===== Filters =====
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

// ===== Init =====
render();
