
function updateDashboard() {
  if (typeof DATA === 'undefined' || !DATA) return;
  
  // 1. Count Words (Safe check)
  const totalWords = (DATA.vocabulary || []).length;
  const wordsEl = document.getElementById('dash-total-words');
  if (wordsEl) wordsEl.textContent = totalWords.toLocaleString();

  // 2. Count Languages (Count keys in languageLevels)
  const langCount = DATA.languageLevels ? Object.keys(DATA.languageLevels).length : 0;
  const langEl = document.getElementById('dash-lang-count');
  if (langEl) langEl.textContent = langCount;

  // 3. Count Hours (Safe check)
  let totalMins = 0;
  (DATA.dailyLogs || []).forEach(log => {
    (log.sessions || []).forEach(s => {
      totalMins += (s.durationMinutes || 0);
    });
  });
  const hoursEl = document.getElementById('dash-total-hours');
  if (hoursEl) hoursEl.textContent = Math.round(totalMins / 60);
}

/* ═══ DASHBOARD THEME ═══ */
function toggleDashboardTheme() {
  const cover = document.getElementById('cover-page');
  cover.classList.toggle('dark-mode');
  cover.classList.toggle('light-mode');
}

/* ═══ BACKGROUND CYCLING ═══ */
let currentBgIndex = 0;
const BG_IMAGES = ["assets/bg/starrynight.jpg", "assets/bg/cityscape.jpg"]; 

function nextBackground() {
  currentBgIndex = (currentBgIndex + 1) % BG_IMAGES.length;
  updateBgImage();
}
function prevBackground() {
  currentBgIndex = (currentBgIndex - 1 + BG_IMAGES.length) % BG_IMAGES.length;
  updateBgImage();
}
function updateBgImage() {
  // We will add the logic to regenerate the ASCII art based on the new image here
  // For now, we will just log it. (Requires integrating with ascii-art.js)
  console.log("Switching to background:", BG_IMAGES[currentBgIndex]);
  // If you have a function in ascii-art.js like renderNewBg(src), call it here:
  if (typeof renderNewBackground === 'function') {
    renderNewBackground(BG_IMAGES[currentBgIndex]);
  }
}

/* ═══ STATS STYLE TOGGLE ═══ */
function setStatsStyle(style) {
  const container = document.getElementById('stats-container');
  const btnOld = document.getElementById('btn-old-school');
  const btnDig = document.getElementById('btn-digital');

  if (style === 'oldschool') {
    container.className = 'stats-oldschool';
    btnOld.classList.add('active');
    btnDig.classList.remove('active');
  } else {
    container.className = 'stats-digital';
    btnDig.classList.add('active');
    btnOld.classList.remove('active');
  }
}
function enterLab() {
   isDashboardVisible = false;
  // 1. Hide the dashboard
  document.getElementById('cover-page').classList.add('hidden');
  
  // 2. Show the notebook
  document.getElementById('notebook-page').classList.remove('hidden');
  
  // 3. Route to the TOC page
  if (typeof showPage === 'function') {
    showPage('toc-page');
  }
  
  // 4. Refresh the data on the TOC
  setTimeout(() => {
    if (typeof updateTOCPage === 'function') updateTOCPage();
    if (typeof renderTOCLanguages === 'function') renderTOCLanguages();
  }, 50);
}

function exitLab() {
  isDashboardVisible = true; 
  showPage('cover-page');
  document.getElementById('cover-page').classList.add('dark-mode');
  document.getElementById('cover-page').classList.remove('light-mode');
}
function setDashTab(tabName) {
  // Hide all tabs
  document.querySelectorAll('.tab-content').forEach(el => el.style.display = 'none');
  document.querySelectorAll('.dash-tab').forEach(el => el.classList.remove('active'));

  // Show selected tab
  document.getElementById(`tab-${tabName}`).style.display = 'block';
  event.target.classList.add('active');

  // If opening levels, render them
  if (tabName === 'levels') renderDashLevels();
  if (tabName === 'terminal') renderDashTerminal();
}

function renderDashLevels() {
  const container = document.getElementById('dash-lang-list');
  if (!container) return;
  
  container.innerHTML = Object.keys(LANGUAGES).map(slug => {
    const meta = LANGUAGES[slug];
    const data = DATA.languageLevels[slug] || {};
    const daysSince = getDaysSinceLastStudied(DATA, slug);
    const lastText = daysSince === null ? 'never' : daysSince === 0 ? 'today' : `${daysSince}d ago`;

    return `
      <div class="dash-lang-row" onclick="openLanguagePage('${slug}')">
        <span>${meta.flag} ${meta.name}</span>
        <strong>${data.official || 'A0'} <span style="font-size:0.7rem; opacity:0.7;">(${lastText})</span></strong>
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
    out.innerHTML = `No data logged for ${today}.`;
    return;
  }

  let mediaCount = (log.mediaConsumed || []).length;
  let sessionCount = (log.sessions || []).length;
  let totalMins = (log.sessions || []).reduce((a, s) => a + (s.durationMinutes||0), 0);

  out.innerHTML = `
    Date: ${today}<br>
    Sessions: ${sessionCount} (${totalMins} mins)<br>
    Media: ${mediaCount} items<br>
    Status: Awaiting input.
  `;
}