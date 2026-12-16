import { listRows, request } from './api.js';

const byId = id => document.getElementById(id);
const taskForm = byId('task-form');
const titleInput = byId('task-title');
const descriptionInput = byId('task-description');
const categoryInput = byId('task-category');
const colorInput = byId('task-color');
const colorSort = byId('color-sort');
const taskColors = { none: 'No color', red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green', blue: 'Blue', purple: 'Purple' };
const colorOrder = Object.keys(taskColors);
const taskColor = task => Object.hasOwn(taskColors, task.color) ? task.color : 'none';
const categoryForm = byId('category-form');
const categoryName = byId('category-name');
const categoryFilter = byId('category-filter');
const statusFilter = byId('status-filter');
const taskList = byId('task-list');
const status = byId('status-message');
let tasks = [];
let categories = [];
let editingId = null;
let busy = false;
let ready = false;

function showStatus(message, error = false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}

function setBusy(value) {
  busy = value;
  taskForm.querySelectorAll('input, textarea, select, button').forEach(el => { el.disabled = value || !ready || !categories.length; });
  categoryForm.querySelectorAll('input, button').forEach(el => { el.disabled = value || !ready; });
  taskList.querySelectorAll('button').forEach(el => { el.disabled = value; });
  categoryFilter.disabled = value || !ready;
  statusFilter.disabled = value || !ready;
  colorSort.disabled = value || !ready;
  byId('refresh-tasks').disabled = value;
}

function fillCategories(select, includeAll) {
  const previous = select.value;
  select.replaceChildren();
  if (includeAll) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'All categories';
    select.append(option);
  }
  for (const category of categories) {
    const option = document.createElement('option');
    option.value = String(category.id);
    option.textContent = category.name;
    select.append(option);
  }
  if ([...select.options].some(option => option.value === previous)) select.value = previous;
}

function renderCategories() {
  fillCategories(categoryInput, false);
  fillCategories(categoryFilter, true);
  const list = byId('category-list');
  list.replaceChildren();
  for (const category of categories) {
    const item = document.createElement('li');
    item.textContent = category.name;
    list.append(item);
  }
  if (!categories.length) {
    const item = document.createElement('li');
    item.textContent = 'Add a category before creating tasks.';
    list.append(item);
  }
}

function renderTasks() {
  taskList.replaceChildren();
  if (!tasks.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'No tasks match these filters.';
    taskList.append(empty);
  }
  const sortedTasks = [...tasks];
  if (colorSort.value === 'color') {
    sortedTasks.sort((a, b) => colorOrder.indexOf(taskColor(a)) - colorOrder.indexOf(taskColor(b)));
  }
  for (const task of sortedTasks) {
    const item = document.createElement('article');
    item.className = 'task-item';
    item.dataset.id = String(task.id);
    item.dataset.color = taskColor(task);
    item.classList.toggle('completed', task.completed);
    for (const [tag, className, value] of [
      ['h3', 'task-title', task.title],
      ['p', 'task-description', task.description || ''],
      ['p', 'task-category', `Category: ${task.category?.name || categories.find(category => String(category.id) === String(task.category_id))?.name || 'Unavailable'}`],
      ['p', 'task-color', `Color: ${taskColors[taskColor(task)]}`],
      ['span', 'task-status', task.completed ? 'Completed' : 'Incomplete']
    ]) {
      const el = document.createElement(tag);
      el.className = className;
      el.textContent = value;
      item.append(el);
    }
    const actions = document.createElement('div');
    actions.className = 'actions';
    for (const [action, label] of [['edit', 'Edit'], ['toggle', task.completed ? 'Mark incomplete' : 'Mark completed'], ['delete', 'Delete']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `${action}-task secondary`;
      button.dataset.action = action;
      button.textContent = label;
      actions.append(button);
    }
    item.append(actions);
    taskList.append(item);
  }
}

function resetForm() {
  editingId = null;
  taskForm.reset();
  byId('form-heading').textContent = 'New task';
  byId('task-submit').textContent = 'Add task';
  byId('cancel-edit').hidden = true;
}

function currentFilters() {
  const filters = {};
  if (categoryFilter.value) filters.category_id = `eq.${categoryFilter.value}`;
  if (statusFilter.value) filters.completed = `eq.${statusFilter.value}`;
  return filters;
}

async function loadData() {
  const [nextCategories, nextTasks] = await Promise.all([
    listRows('extended_categories', 'id,name'),
    listRows('extended_tasks', 'id,title,description,completed,category_id,color,category:extended_categories(name)', currentFilters())
  ]);
  categories = nextCategories;
  tasks = nextTasks;
  ready = true;
  renderCategories();
  renderTasks();
}

async function operation(action, success) {
  if (busy) return;
  setBusy(true);
  showStatus('Working…');
  try {
    await action();
    showStatus(success);
  } catch (error) {
    showStatus(error.name === 'TimeoutError' ? 'The request timed out. Please try Refresh again.' : error.message, true);
  } finally { setBusy(false); }
}

async function reloadAfterChange() {
  try { await loadData(); }
  catch (error) { throw new Error(`Change saved, but the list could not be refreshed: ${error.message}`); }
}

taskForm.addEventListener('submit', event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) { showStatus('Please enter a task title.', true); titleInput.focus(); return; }
  if (!categories.some(category => String(category.id) === categoryInput.value)) { showStatus('Please select a category.', true); return; }
  const id = editingId;
  const body = { title, description: descriptionInput.value.trim(), category_id: categoryInput.value, color: colorInput.value };
  return operation(async () => {
    const changed = await request('extended_tasks', {
      method: id === null ? 'POST' : 'PATCH',
      query: id === null ? {} : { id: `eq.${id}` },
      body: id === null ? { ...body, completed: false } : body
    });
    if (!changed.length) throw new Error('This task is no longer available. Refresh the list.');
    resetForm();
    await reloadAfterChange();
  }, 'Task saved.');
});

categoryForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = categoryName.value.trim();
  if (!name) { showStatus('Please enter a category name.', true); categoryName.focus(); return; }
  return operation(async () => {
    await request('extended_categories', { method: 'POST', body: { name } });
    categoryForm.reset();
    await reloadAfterChange();
  }, 'Category added.');
});

taskList.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || busy) return;
  const id = button.closest('.task-item').dataset.id;
  const task = tasks.find(candidate => String(candidate.id) === id);
  if (!task) return;
  if (button.dataset.action === 'edit') {
    editingId = id;
    titleInput.value = task.title;
    descriptionInput.value = task.description || '';
    categoryInput.value = String(task.category_id);
    colorInput.value = taskColor(task);
    byId('form-heading').textContent = 'Edit task';
    byId('task-submit').textContent = 'Save changes';
    byId('cancel-edit').hidden = false;
    titleInput.focus();
    showStatus('Editing task. Save changes or cancel.');
    return;
  }
  const deleting = button.dataset.action === 'delete';
  return operation(async () => {
    const changed = await request('extended_tasks', {
      method: deleting ? 'DELETE' : 'PATCH', query: { id: `eq.${id}` },
      ...(deleting ? {} : { body: { completed: !task.completed } })
    });
    if (!changed.length) throw new Error('This task is no longer available. Refresh the list.');
    if (deleting && editingId === id) resetForm();
    await reloadAfterChange();
  }, deleting ? 'Task deleted.' : 'Task status updated.');
});

colorSort.addEventListener('change', renderTasks);
byId('cancel-edit').addEventListener('click', () => { resetForm(); showStatus('Editing cancelled.'); });
for (const filter of [categoryFilter, statusFilter]) filter.addEventListener('change', () => operation(loadData, 'Filters applied.'));
byId('refresh-tasks').addEventListener('click', () => operation(loadData, 'Tasks and categories refreshed.'));
operation(loadData, 'Tasks and categories loaded.');
