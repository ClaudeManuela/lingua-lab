/* ═══ DASHBOARD STATE ═══ */
let currentDashLang = 'en';
let currentDashTheme = localStorage.getItem('linguaLabMode') === 'dark' ? 'cyber' : 'light';
let currentDashBg = 0;
const dashLangs = ['en', 'pt', 'it', 'ko', 'ar', 'ja', 'es', 'fr'];
const dashCoverBgs = {
  cyber: 'assets/bg/cyberpunk1.jpg',
  light: 'assets/bg/painting1.jpg'
};
const dashSiteBgs = [
  '../assets/bg/lab.png',
  '../assets/bg/cityscape.jpg',
  '../assets/bg/solarpunk.jpg',
  '../assets/bg/starrynight.jpg'
];

function updateDashboardUI() {
  // Update Top Bar Text
  const langDisplay = document.getElementById('dash-lang-display');
  if (langDisplay) langDisplay.textContent = currentDashLang;
  
  const bgDisplay = document.getElementById('dash-bg-display');
  if (bgDisplay) bgDisplay.textContent = currentDashBg + 1;

  // Keep the dashboard cover art separate from the website wallpaper.
  const cover = document.getElementById('cover-page');
  if (!cover) return;
  cover.classList.toggle('dark-mode', currentDashTheme === 'cyber');
  cover.classList.toggle('light-mode', currentDashTheme !== 'cyber');

  const dashboard = document.getElementById('dashboard-bg');
  if (dashboard) {
    dashboard.style.backgroundImage = `url('${dashCoverBgs[currentDashTheme]}')`;
  }
  document.body.style.setProperty('--site-bg-image', `url('${dashSiteBgs[currentDashBg]}')`);
}

function changeDashLang(dir) {
  let idx = dashLangs.indexOf(currentDashLang);
  idx = (idx + dir + dashLangs.length) % dashLangs.length;
  currentDashLang = dashLangs[idx];
  updateDashboardUI();
  // Optional: Trigger the typing animation in the new language here
}

function cycleDashTheme(dir) {
  setDashboardMode(currentDashTheme === 'cyber' ? 'light' : 'dark');
}

function toggleDashboardMode() {
  const isDark = document.body.classList.contains('dark-mode') ||
                 document.getElementById('cover-page').classList.contains('dark-mode');
  setDashboardMode(isDark ? 'light' : 'dark');
}
function setDashboardMode(mode) {
  const isDark = mode === 'dark';
  localStorage.setItem('linguaLabMode', isDark ? 'dark' : 'light');
  document.body.classList.toggle('dark-mode', isDark);

  const cover = document.getElementById('cover-page');
  if (cover) {
    cover.classList.toggle('dark-mode', isDark);
    cover.classList.toggle('light-mode', !isDark);
  }

  const btn = document.getElementById('theme-toggle-btn');
  if (btn) btn.textContent = isDark ? 'DAY MODE' : 'NIGHT MODE';

  currentDashTheme = isDark ? 'cyber' : 'light';
  updateDashboardUI();

  if (typeof refreshAsciiTheme === 'function') refreshAsciiTheme();
}

function cycleDashBg(dir) {
  currentDashBg = (currentDashBg + dir + dashSiteBgs.length) % dashSiteBgs.length;
  updateDashboardUI();
}

/* ═══ TYPING ANIMATION ═══ */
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
function setDashTab(tabName, button) {
  const tab = document.getElementById(`tab-${tabName}`);
  if (!tab) {
    console.warn(`Tab content #tab-${tabName} not found`);
    return;
  }

  document.querySelectorAll('#cover-page .tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('#cover-page .dash-tab').forEach(el => el.classList.remove('active'));

  tab.classList.add('active');
  if (button) button.classList.add('active');

  if (tabName === 'levels') renderDashLevels();
  if (tabName === 'today') renderDashTerminal();
  if (tabName === 'stats') updateDashboard(); 
}

function renderDashLevels() {
  const container = document.getElementById('dash-lang-list');
  if (!container) return;

  container.innerHTML = LANGUAGE_ORDER.map(slug => {
    const meta = LANGUAGES[slug];
    const data = DATA.languageLevels?.[slug] || {};
    const official = data.official || meta.defaultOfficial || 'A0 Low';
    const pct = Math.round(getLevelProgressForLang(slug, official));
    const summary = getLanguageSummary(DATA, slug);
    const hoursText = formatHoursShort(summary.totalMinutes);

    // Words filtered from DATA.vocabulary
    const targetName = meta.name.toLowerCase();
    const wordsCount = (DATA.vocabulary || []).filter(w => {
      const wl = (w.language || '').toLowerCase();
      return wl === slug || wl === targetName;
    }).length;

    const daysSince = getDaysSinceLastStudied(DATA, slug);
    const lastText = daysSince === null ? 'never'
      : daysSince === 0 ? 'today'
      : daysSince === 1 ? '1d ago'
      : `${daysSince}d ago`;
    const recColor = getRecencyColor(daysSince);

    const fw = getLanguageFramework(slug);
    const fwLabel = LEVEL_FRAMEWORKS[fw]?.label || 'CEFR';

    return `
      <div class="dash-lang-card" role="button" tabindex="0"
     style="--lang-accent: ${meta.accent}; --lang-accent-soft: ${meta.accentSoft}; --pct: ${pct}%;"
     onclick="openLanguageFromDash('${slug}')"
     onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openLanguageFromDash('${slug}');}">

  <div class="dash-lang-card-top">
    <span class="dash-lang-name">${meta.flag} ${meta.name}</span>
    <span class="dash-lang-level">${official}</span>
  </div>

  <div class="dash-lang-visual">
    <div class="dash-brain" aria-hidden="true">
      <div class="dash-brain-empty"></div>
      <div class="dash-brain-fill" style="height: ${pct}%;"></div>
    </div>

    <div class="dash-lang-bars">
      <div class="dash-lang-bar">
        <div class="dash-lang-fill" style="width: ${pct}%; background: ${meta.accent};"></div>
      </div>
      <div class="dash-lang-pct">${pct}%</div>
    </div>
  </div>

  <div class="dash-lang-meta">
    <span>${hoursText} · ${wordsCount}w · ${lastText}</span>
    <span class="dash-lang-arrow" style="color: ${meta.accent};">→</span>
  </div>
</div>
    `;
  }).join('');
}

function openLanguageFromDash(slug) {
  if (typeof enterLab === 'function') enterLab();
  if (typeof openLanguagePage === 'function') {
    setTimeout(() => openLanguagePage(slug), 80);
  }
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

   // Currently Reading Widget (max 3 books)
  const readingBooks = (DATA.literatureNotes || []).filter(b => b.status === 'reading');
  let readingHtml = '';
  if (readingBooks.length) {
    const shown = readingBooks.slice(0, 3);
    const bookLines = shown.map(book => {
      const pct = calculateBookProgress(book);
      const mins = getBookReadingMinutes(book);
      const pctStr = pct !== null ? ` · ${pct}%` : '';
      return `  - ${escapeHtml(book.title)} (${formatReadingTime(mins)}${pctStr})`;
    }).join('<br>');
    
    readingHtml = `
      > currently_reading: <span onclick="this.nextElementSibling.classList.toggle('hidden')" style="cursor:pointer; text-decoration: underline; color: var(--accent-ink);">${readingBooks.length} book${readingBooks.length > 1 ? 's' : ''}</span>
      <div class="hidden" style="margin-top: 0.5rem; font-size: 0.8rem; border-left: 2px solid #555; padding-left: 0.5rem;">
        ${bookLines}
        ${readingBooks.length > 3 ? `<br><span onclick="goToLiteratureHub()" style="cursor:pointer; text-decoration: underline; color: var(--accent-blue);">View All (${readingBooks.length}) →</span>` : ''}
      </div><br>
    `;
  }

  out.innerHTML = `
    > status: <span style="color: var(--accent-ink);">${statusMsg}</span><br>
    > mood: ${mood}/10<br>
    > feeling: ${feeling}<br>
    > energy: ${energy}/10<br>
    > methods: ${methodStr}<br>
    > media: ${mediaHtml}<br>
    ${readingHtml}
  `;
}

/* ═══ ROUTING ═══ */
function enterLab() {
  document.getElementById('cover-page').classList.add('hidden');
  document.getElementById('notebook-page').classList.remove('hidden');
  document.querySelector('.close-book-control')?.classList.remove('hidden');
  
  setTimeout(() => {
    if (typeof updateTOCPage === 'function') updateTOCPage();
    if (typeof renderTOCLanguages === 'function') renderTOCLanguages();
    if (typeof showPage === 'function') showPage('toc-page');
  }, 50);
}

function exitLab() {
  document.querySelector('.close-book-control')?.classList.add('hidden');
  if (typeof showPage === 'function') {
    showPage('cover-page');
  } else {
    document.getElementById('notebook-page').classList.add('hidden');
    document.getElementById('cover-page').classList.remove('hidden');
    document.getElementById('cover-page').classList.add('active');
  }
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
function renderCurrentlyReading() {
  const reading = (DATA.literatureNotes || []).filter(b => b.status === 'reading');
  if (!reading.length) return '<div class="currently-reading-empty">No books currently reading.</div>';

  const shown = reading.slice(0, 3);
  const cards = shown.map(book => {
    const pct = calculateBookProgress(book);
    const mins = getBookReadingMinutes(book);
    return `
      <div class="currently-reading-item" onclick="openBookFromCover('${book.id}')">
        <div class="currently-reading-title">${escapeHtml(book.title)}</div>
        <div class="currently-reading-author">${escapeHtml(book.author || 'Unknown')}</div>
        ${pct !== null ? `<div class="reading-progress"><div class="reading-progress-fill" style="width:${pct}%"></div></div><div class="currently-reading-pct">${pct}%</div>` : ''}
        <div class="currently-reading-time">${formatReadingTime(mins)} logged</div>
      </div>
    `;
  }).join('');

  return `
    <div class="currently-reading-section">
      <h4>Currently Reading</h4>
      ${cards}
      ${reading.length > 3 ? `<div class="view-all-link" onclick="goToLiteratureHub()">View All →</div>` : ''}
    </div>
  `;
}

function openBookFromCover(bookId) {
  // Exit lab if needed, go to notes, literature, open quotes
  if (typeof enterLab === 'function') enterLab();
  if (typeof setNotesTab === 'function') setNotesTab('literature');
  if (typeof openBookQuotes === 'function') {
    setTimeout(() => openBookQuotes(bookId), 150);
  }
}

function goToLiteratureHub() {
  if (typeof enterLab === 'function') enterLab();
  if (typeof setNotesTab === 'function') setNotesTab('literature');
}

/* ═══ BOOT ═══ */
document.addEventListener('DOMContentLoaded', () => {
  updateDashboardUI();
  typeText('typewriter-hi', 50);
});
