/* ============================================
   GOALS MODULE — Todo, Long-Term, Achievements
   Standalone: only reads/writes DATA.goals
   ============================================ */

function ensureGoalsData() {
  if (!DATA.goals) DATA.goals = { todos: [], longTerm: [], achievements: [] };
  if (!Array.isArray(DATA.goals.todos)) DATA.goals.todos = [];
  if (!Array.isArray(DATA.goals.longTerm)) DATA.goals.longTerm = [];
  if (!Array.isArray(DATA.goals.achievements)) DATA.goals.achievements = [];
}

function renderGoalsPage() {
  const container = document.getElementById('goals-page');
  if (!container) return;
  ensureGoalsData();

  container.innerHTML = `
    <div class="book-spread single-page">
      <div class="book-page">
        <h2>Goals &amp; Achievements</h2>
        <div class="goals-tabs" style="display:flex; gap:0.5rem; margin-bottom:1rem; flex-wrap:wrap;">
          <button class="add-btn small active" onclick="setGoalsTab('todo', this)">Todo</button>
          <button class="add-btn small" onclick="setGoalsTab('longterm', this)">Long-term Goals</button>
          <button class="add-btn small" onclick="setGoalsTab('achievements', this)">Achievements</button>
        </div>
        <div id="goals-content"></div>
      </div>
    </div>
  `;

  setGoalsTab('todo');
}

function setGoalsTab(tab, btn) {
  document.querySelectorAll('.goals-tabs button').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const content = document.getElementById('goals-content');
  if (!content) return;

  if (tab === 'todo') renderGoalsTodo(content);
  else if (tab === 'longterm') renderGoalsLongTerm(content);
  else if (tab === 'achievements') renderGoalsAchievements(content);
}

/* ---------- TODO ---------- */
function renderGoalsTodo(content) {
  const admin = isEditable();
  const todos = DATA.goals.todos;

  content.innerHTML = `
    ${admin ? `
      <form onsubmit="addGoalTodo(event)" style="display:flex; gap:0.5rem; margin-bottom:1rem;">
        <input type="text" id="goal-todo-input" placeholder="Add a todo..." style="flex:1; padding:0.45rem; border:2px solid var(--border-main); background:var(--paper-bg); color:var(--paper-ink); font-family:var(--font-pixel);">
        <button type="submit" class="add-btn">+ Add</button>
      </form>
    ` : ''}
    <div class="goals-todo-list">
      ${todos.length ? todos.map(t => `
        <div class="goal-todo-row" style="display:flex; align-items:center; gap:0.5rem; padding:0.4rem 0; border-bottom:1px dashed var(--paper-ruling);">
          <input type="checkbox" ${t.done ? 'checked' : ''} ${admin ? '' : 'disabled'}
                 onchange="toggleGoalTodo('${t.id}')">
          <span style="flex:1; ${t.done ? 'text-decoration:line-through; opacity:0.6;' : ''}">${escapeHtml(t.text)}</span>
          ${admin ? `<button class="remove-btn small" onclick="deleteGoalTodo('${t.id}')">✕</button>` : ''}
        </div>
      `).join('') : '<div class="lang-empty">No todos yet.</div>'}
    </div>
  `;
}

function addGoalTodo(event) {
  event.preventDefault();
  if (!isEditable()) return;
  const input = document.getElementById('goal-todo-input');
  const text = input.value.trim();
  if (!text) return;
  DATA.goals.todos.push({
    id: generateUUID(),
    text,
    done: false,
    createdAt: new Date().toISOString()
  });
  saveData(DATA);
  renderGoalsPage();
  setGoalsTab('todo', document.querySelector('.goals-tabs button'));
}

function toggleGoalTodo(id) {
  if (!isEditable()) return;
  const todo = DATA.goals.todos.find(t => t.id === id);
  if (!todo) return;
  todo.done = !todo.done;
  saveData(DATA);
  renderGoalsPage();
  setGoalsTab('todo', document.querySelector('.goals-tabs button'));
}

function deleteGoalTodo(id) {
  if (!isEditable()) return;
  DATA.goals.todos = DATA.goals.todos.filter(t => t.id !== id);
  saveData(DATA);
  renderGoalsPage();
  setGoalsTab('todo', document.querySelector('.goals-tabs button'));
}

/* ---------- LONG-TERM GOALS ---------- */
function renderGoalsLongTerm(content) {
  const admin = isEditable();
  const goals = DATA.goals.longTerm;

  content.innerHTML = `
    ${admin ? `
      <form onsubmit="addLongTermGoal(event)" style="display:grid; gap:0.5rem; margin-bottom:1rem; padding:0.75rem; border:2px dashed var(--border-main);">
        <input type="text" id="ltg-title" placeholder="Goal title (e.g. Reach TOPIK 3)" required style="padding:0.45rem;">
        <div style="display:flex; gap:0.5rem;">
          <input type="number" id="ltg-progress" min="0" max="100" value="0" placeholder="Progress %" style="width:120px; padding:0.45rem;">
          <input type="date" id="ltg-target" style="padding:0.45rem;">
        </div>
        <input type="text" id="ltg-notes" placeholder="Notes (optional)" style="padding:0.45rem;">
        <button type="submit" class="add-btn">+ Add Long-term Goal</button>
      </form>
    ` : ''}
    <div class="goals-longterm-list">
      ${goals.length ? goals.map(g => `
        <div class="goal-longterm-card" style="border:2px solid var(--border-main); padding:0.75rem; margin-bottom:0.75rem; background:var(--paper-bg);">
          <div style="display:flex; justify-content:space-between; align-items:baseline; gap:0.5rem;">
            <strong>${escapeHtml(g.title)}</strong>
            <span style="font-size:0.75rem; color:var(--paper-ink-soft);">${g.targetDate ? 'target ' + g.targetDate : ''}</span>
          </div>
          <div style="margin:0.5rem 0; height:12px; border:2px solid var(--border-main); background:rgba(0,0,0,0.08);">
            <div style="height:100%; width:${Math.max(0,Math.min(100,g.progress||0))}%; background:var(--accent-violet);"></div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.75rem;">
            <span>${g.progress || 0}%</span>
            ${admin ? `
              <span style="display:flex; gap:0.4rem;">
                <button class="add-btn small" onclick="completeLongTermGoal('${g.id}')">Complete</button>
                <button class="remove-btn small" onclick="deleteLongTermGoal('${g.id}')">✕</button>
              </span>
            ` : ''}
          </div>
          ${g.notes ? `<div style="font-size:0.75rem; margin-top:0.4rem; color:var(--paper-ink-soft);">${escapeHtml(g.notes)}</div>` : ''}
        </div>
      `).join('') : '<div class="lang-empty">No long-term goals yet.</div>'}
    </div>
  `;
}

function addLongTermGoal(event) {
  event.preventDefault();
  if (!isEditable()) return;
  const title = document.getElementById('ltg-title').value.trim();
  if (!title) return;
  DATA.goals.longTerm.push({
    id: generateUUID(),
    title,
    progress: parseInt(document.getElementById('ltg-progress').value) || 0,
    targetDate: document.getElementById('ltg-target').value || '',
    notes: document.getElementById('ltg-notes').value.trim(),
    completed: false
  });
  saveData(DATA);
  renderGoalsPage();
  setGoalsTab('longterm', document.querySelectorAll('.goals-tabs button')[1]);
}

function completeLongTermGoal(id) {
  if (!isEditable()) return;
  const idx = DATA.goals.longTerm.findIndex(g => g.id === id);
  if (idx < 0) return;
  const [goal] = DATA.goals.longTerm.splice(idx, 1);
  goal.progress = 100;
  goal.completedAt = new Date().toISOString().slice(0, 10);
  DATA.goals.achievements.unshift(goal);
  saveData(DATA);
  renderGoalsPage();
  setGoalsTab('longterm', document.querySelectorAll('.goals-tabs button')[1]);
}

function deleteLongTermGoal(id) {
  if (!isEditable()) return;
  DATA.goals.longTerm = DATA.goals.longTerm.filter(g => g.id !== id);
  saveData(DATA);
  renderGoalsPage();
  setGoalsTab('longterm', document.querySelectorAll('.goals-tabs button')[1]);
}

/* ---------- ACHIEVEMENTS ---------- */
function renderGoalsAchievements(content) {
  const admin = isEditable();
  const achievements = DATA.goals.achievements;

  content.innerHTML = `
    <div class="goals-achievements-list">
      ${achievements.length ? achievements.map(a => `
        <div class="goal-achievement-card" style="border-left:4px solid var(--accent-violet); padding:0.6rem 0.75rem; margin-bottom:0.6rem; background:var(--paper-bg); border-top:2px solid var(--border-main); border-right:2px solid var(--border-main); border-bottom:2px solid var(--border-main);">
          <div style="display:flex; justify-content:space-between; align-items:baseline;">
            <strong>🏆 ${escapeHtml(a.title)}</strong>
            <span style="font-size:0.7rem; color:var(--paper-ink-soft);">${a.completedAt || ''}</span>
          </div>
          ${a.notes ? `<div style="font-size:0.75rem; margin-top:0.35rem; color:var(--paper-ink-soft);">${escapeHtml(a.notes)}</div>` : ''}
          ${admin ? `<button class="remove-btn small" style="margin-top:0.35rem;" onclick="deleteAchievement('${a.id}')">Remove</button>` : ''}
        </div>
      `).join('') : '<div class="lang-empty">No achievements yet. Complete a long-term goal to see it here.</div>'}
    </div>
  `;
}

function deleteAchievement(id) {
  if (!isEditable()) return;
  DATA.goals.achievements = DATA.goals.achievements.filter(a => a.id !== id);
  saveData(DATA);
  renderGoalsPage();
  setGoalsTab('achievements', document.querySelectorAll('.goals-tabs button')[2]);
}