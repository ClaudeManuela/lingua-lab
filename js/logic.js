/* ═══ DASHBOARD STATE ═══ */
let currentDashLang = 'en';
let currentDashTheme = 'cyber';
let currentDashBg = 0;
const dashLangs = ['en', 'pt', 'it', 'ko', 'ar', 'ja', 'es', 'fr'];
const dashBgs = ['assets/bg/painting1.jpg', 'assets/bg/cyberpunk1.jpg'];

function updateDashboardUI() {
  // Update Top Bar Text
  const langDisplay = document.getElementById('dash-lang-display');
  if (langDisplay) langDisplay.textContent = currentDashLang;
  
  const themeDisplay = document.getElementById('dash-theme-display');
  if (themeDisplay) themeDisplay.textContent = currentDashTheme === 'cyber' ? 'dark' : 'light';
  
  const bgDisplay = document.getElementById('dash-bg-display');
  if (bgDisplay) bgDisplay.textContent = currentDashBg + 1;

  // Apply Theme Class & Background
  const cover = document.getElementById('cover-page');
  if (currentDashTheme === 'cyber') {
    cover.classList.remove('light-mode');
    cover.classList.add('dark-mode');
    cover.style.setProperty('--bg-img', `url('${dashBgs[1]}')`);
  } else {
    cover.classList.remove('dark-mode');
    cover.classList.add('light-mode');
    cover.style.setProperty('--bg-img', `url('${dashBgs[0]}')`);
  }
}

function changeDashLang(dir) {
  let idx = dashLangs.indexOf(currentDashLang);
  idx = (idx + dir + dashLangs.length) % dashLangs.length;
  currentDashLang = dashLangs[idx];
  updateDashboardUI();
  // Optional: Trigger the typing animation in the new language here
}

function cycleDashTheme(dir) {
  currentDashTheme = currentDashTheme === 'cyber' ? 'light' : 'cyber';
  updateDashboardUI();
}

function cycleDashBg(dir) {
  // If you want multiple BGs per theme, handle it here. 
  // For now, it just toggles the theme background.
  currentDashBg = (currentDashBg + dir + 2) % 2; 
  updateDashboardUI();
}

/* ═══ TYPING ANIMATION ═══ */
const hiText = "hi, i'm claude";
const goalText = "i'm trying to learn 10 languages to see what it does to my brain.";

function typeText(elementId, text, speed, callback) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = '';
  let i = 0;
  function type() {
    if (i < text.length) {
      el.textContent += text.charAt(i);
      i++;
      setTimeout(type, speed);
    } else if (callback) {
      callback();
    }
  }
  type();
}

function triggerGoalTyping() {
  typeText('typewriter-goal', goalText, 50);
}

/* ═══ TABS & CONTENT ═══ */
function setDashTab(tabName) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.dash-tab').forEach(el => el.classList.remove('active'));

  document.getElementById(`tab-${tabName}`).classList.add('active');
  event.target.classList.add('active');

  if (tabName === 'levels') renderDashLevels();
  if (tabName === 'terminal') renderDashTerminal();
}

function renderDashLevels() {
  const container = document.getElementById('dash-lang-list');
  if (!container) return;
  
  const sizeMap = { 'A0': 50, 'A1': 60, 'A2': 70, 'B1': 90, 'B2': 110, 'C1': 130, 'C2': 150 };

  container.innerHTML = Object.keys(LANGUAGES).map(slug => {
    const meta = LANGUAGES[slug];
    const data = DATA.languageLevels[slug] || {};
    const level = data.official || 'A0';
    const baseLevel = level.substring(0, 2);
    const size = sizeMap[baseLevel] || 50;

    return `
      <div class="brain-circle" onclick="openLanguagePage('${slug}')" 
           style="width: ${size}px; height: ${size}px; background: ${meta.accent};">
        <span class="flag">${meta.flag}</span>
        <span class="level">${level}</span>
      </div>
    `;
  }).join('');
}

function renderDashTerminal() {
  const out = document.getElementById('terminal-daily-summary');
  if (!out) return;
  
  const today = localDateStr();
  const log = DATA.dailyLogs.find(l => l.date === today);
  
  if (!log) {
    out.innerHTML = `> status: No log found for ${today}.`;
    return;
  }

  const phys = log.physiological || {};
  const mood = phys.mood || '—';
  const feeling = phys.feeling || '—'; // Assuming you add a 'feeling' input to the log form
  const energy = phys.eveningEnergy || phys.morningEnergy || '—';

  let statusMsg = "Awaiting input.";
  if (mood >= 8) statusMsg = "doing fantastic. do your best.";
  else if (mood >= 5) statusMsg = "doing ok. do what you can.";
  else if (mood > 0) statusMsg = "doing pretty bad. just rest.";

  // Study methods summary
  const methods = {};
  (log.sessions || []).forEach(s => {
    if (s.activity) methods[s.activity] = (methods[s.activity] || 0) + s.durationMinutes;
  });
  const methodStr = Object.keys(methods).map(k => `${k} (${methods[k]}m)`).join(', ') || 'None';

  // Media summary (Toggleable)
  const mediaCount = (log.mediaConsumed || []).length;
  let mediaHtml = `<span>${mediaCount} items</span>`;
  if (mediaCount > 0) {
    mediaHtml = `
      <span onclick="this.nextElementSibling.classList.toggle('hidden')" style="cursor:pointer; text-decoration: underline;">
        ${mediaCount} items
      </span>
      <div class="hidden" style="margin-top: 0.5rem; font-size: 0.8rem; border-left: 2px solid #555; padding-left: 0.5rem;">
        ${(log.mediaConsumed || []).map(m => `- ${m.title} (${m.durationMinutes}m)`).join('<br>')}
      </div>
    `;
  }

  out.innerHTML = `
    > status: <span style="color: var(--accent-ink);">${statusMsg}</span><br>
    > mood: ${mood}/10<br>
    > feeling: ${feeling}<br>
    > energy: ${energy}/10<br>
    > methods: ${methodStr}<br>
    > media: ${mediaHtml}
  `;
}

/* ═══ ROUTING ═══ */
function enterLab() {
  document.getElementById('cover-page').classList.add('hidden');
  document.getElementById('notebook-page').classList.remove('hidden');
  
  setTimeout(() => {
    if (typeof updateTOCPage === 'function') updateTOCPage();
    if (typeof renderTOCLanguages === 'function') renderTOCLanguages();
    if (typeof showPage === 'function') showPage('toc-page');
  }, 50);
}

function exitLab() {
  document.getElementById('notebook-page').classList.add('hidden');
  document.getElementById('cover-page').classList.remove('hidden');
  updateDashboardUI();
}

function updateDashboard() {
  if (typeof DATA === 'undefined' || !DATA) return;
  const totalWords = (DATA.vocabulary || []).length;
  const wordsEl = document.getElementById('dash-total-words');
  if (wordsEl) wordsEl.textContent = totalWords.toLocaleString();

  const langCount = DATA.languageLevels ? Object.keys(DATA.languageLevels).length : 0;
  const langEl = document.getElementById('dash-lang-count');
  if (langEl) langEl.textContent = langCount;

  let totalMins = 0;
  (DATA.dailyLogs || []).forEach(log => {
    (log.sessions || []).forEach(s => {
      totalMins += (s.durationMinutes || 0);
    });
  });
  const hoursEl = document.getElementById('dash-total-hours');
  if (hoursEl) hoursEl.textContent = Math.round(totalMins / 60);
}
function openTutorial() {
  alert("Tutorial content coming soon!");
}

/* ═══ BOOT ═══ */
document.addEventListener('DOMContentLoaded', () => {
  updateDashboardUI();
  typeText('typewriter-hi', hiText, 50);
});
