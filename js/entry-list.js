/* ============================================
   PILLAR 1: THE LOGBOOK
   Calendar + Decluttered Timeline
   ============================================ */

let logbookCalendarDate = new Date();
let logbookFilter = 'all'; // 'all' | 'korean' | 'media' | 'physio'

function renderLogbook() {
  const container = document.getElementById('logs-page');
  if (!container) return;
  const admin = isEditable();

  // Build dynamic language filter options
  const activeLangs = new Set();
  (DATA.dailyLogs || []).forEach(log => {
    (log.sessions || []).forEach(s => { if (s.language) activeLangs.add(s.language); });
    (log.mediaConsumed || []).forEach(m => { if (m.language) activeLangs.add(m.language); });
  });
  
  const langFilters = Array.from(activeLangs).map(lang => {
    const meta = LANGUAGES[lang.toLowerCase()] || { flag: '🌍' };
    return `<button class="${logbookFilter === lang ? 'active' : ''}" onclick="setLogbookFilter('${lang}')">${meta.flag} ${lang}</button>`;
  }).join('');

  container.innerHTML = `
    <div class="book-spread">
      
      <!-- LEFT PAGE: CALENDAR -->
      <div class="book-page">
        <h2>The Logbook</h2>
        <p style="font-size: 0.85rem; color: var(--paper-ink-soft); margin-bottom: 1rem;">
          Every day is a page. Click a date to jump to the entry.
        </p>
        
        <div id="logbook-calendar-container">
          ${renderLogbookCalendar()}
        </div>

        ${admin ? `
          <div style="margin-top: 2rem; display: flex; gap: 0.5rem;">
            <button class="save-btn" style="flex: 1;" onclick="openLogForm()">+ Log Today</button>
            <button class="add-btn" style="flex: 1;" onclick="startLiveSession()">+ Live Session</button>
          </div>
        ` : ''}
      </div>

      <!-- RIGHT PAGE: THE TIMELINE -->
      <div class="book-page">
        <div class="logbook-header">
          <h2>Daily Entries</h2>
          <div class="logbook-filters" style="flex-wrap: wrap; gap: 0.3rem;">
            <button class="${logbookFilter === 'all' ? 'active' : ''}" onclick="setLogbookFilter('all')">All</button>
            ${langFilters}
            <button class="${logbookFilter === 'media' ? 'active' : ''}" onclick="setLogbookFilter('media')">Media</button>
            <button class="${logbookFilter === 'physio' ? 'active' : ''}" onclick="setLogbookFilter('physio')">Physio</button>
          </div>
        </div>
        
        <div class="logbook-timeline" id="logbook-timeline">
          ${renderLogbookTimeline()}
        </div>
      </div>

    </div>
  `;
}

// ═══ THE CALENDAR ═══
function renderLogbookCalendar() {
  const d = logbookCalendarDate;
  const year = d.getFullYear();
  const month = d.getMonth();
  
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const dayNames = ["S", "M", "T", "W", "T", "F", "S"];

  let cells = '';
  for (let i = 0; i < startingDayOfWeek; i++) {
    cells += `<div class="cal-day empty"></div>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const log = (DATA.dailyLogs || []).find(l => l.date === dateStr);
    const isToday = dateStr === localDateStr();

    // Determine Dots (Languages studied)
    let dotsHtml = '';
    if (log) {
      const langsStudied = new Set();
      (log.sessions || []).forEach(s => { if (s.language) langsStudied.add(s.language.toLowerCase()); });
      (log.mediaConsumed || []).forEach(m => { if (m.language) langsStudied.add(m.language.toLowerCase()); });
      
      dotsHtml = `<div class="cal-dots">${Array.from(langsStudied).map(slug => {
        const meta = LANGUAGES[slug] || { accent: '#888' };
        return `<span class="cal-dot" style="background: ${meta.accent};"></span>`;
      }).join('')}</div>`;
    }

    cells += `
      <div class="cal-day ${log ? 'has-data' : ''} ${isToday ? 'today' : ''}"
           onclick="jumpToDate('${dateStr}')">
        ${day}
        ${dotsHtml}
      </div>
    `;
  }

  return `
    <div class="logbook-calendar">
      <div class="cal-header">
        <button onclick="shiftLogbookMonth(-1)">◀</button>
        <span>${monthNames[month]} ${year}</span>
        <button onclick="shiftLogbookMonth(1)">▶</button>
      </div>
      <div class="cal-grid">
        ${dayNames.map(dn => `<div class="cal-day-label">${dn}</div>`).join('')}
        ${cells}
      </div>
    </div>
  `;
}

function shiftLogbookMonth(dir) {
  logbookCalendarDate.setMonth(logbookCalendarDate.getMonth() + dir);
  renderLogbook();
}

function jumpToDate(dateStr) {
  const el = document.getElementById(`entry-${dateStr}`);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.style.border = '3px solid var(--accent-violet)';
    setTimeout(() => el.style.border = '', 2000);
  } else {
    if (isEditable() && confirm(`No entry for ${dateStr}. Create one?`)) {
      openLogForm(dateStr);
    }
  }
}

// ═══ THE TIMELINE ═══
function renderLogbookTimeline() {
  let logs = [...(DATA.dailyLogs || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
  const admin = isEditable();

  // Apply Filter
  if (logbookFilter === 'media') {
    logs = logs.filter(l => (l.mediaConsumed || []).length > 0);
  } else if (logbookFilter === 'physio') {
    logs = logs.filter(l => l.physiological && Object.values(l.physiological).some(v => v !== '' && v !== 0 && v !== null));
  } else if (logbookFilter !== 'all') {
    // Filter by specific language
    logs = logs.filter(l => 
      (l.sessions || []).some(s => s.language === logbookFilter) || 
      (l.mediaConsumed || []).some(m => m.language === logbookFilter)
    );
  }

  if (!logs.length) return `<div class="lang-empty">No entries match this filter.</div>`;

  return logs.map(log => {
    const sessions = log.sessions || [];
    const media = log.mediaConsumed || [];
    const phys = log.physiological || {};
    
    // Build the Summary Bar text
    const parts = [];
    if (sessions.length) parts.push(`📖 ${sessions.length} Session${sessions.length > 1 ? 's' : ''}`);
    if (media.length) parts.push(`🎬 ${media.length} Media`);
    if (log.labNote) parts.push(`📝 Note`);
    if (phys.headacheAfterKorean || phys.mood) parts.push(`🧠 Physio`);

    return `
      <div class="logbook-entry" id="entry-${log.date}">
        
        <div class="logbook-date-header">
          <span class="logbook-date">${formatDate(log.date)}</span>
          <span class="logbook-day-badge">Day ${log.day || '—'}</span>
        </div>

        ${log.labNote ? `<div class="logbook-lab-note">"${escapeHtml(log.labNote)}"</div>` : ''}

        <div class="logbook-summary-bar" onclick="this.nextElementSibling.classList.toggle('hidden')">
          <div style="display: flex; gap: 1rem;">
            ${parts.join(' · ') || 'No details logged'}
          </div>
          <span style="font-size: 0.7rem; opacity: 0.7;">▼ Expand</span>
        </div>

        <div class="logbook-details hidden">
          
          <!-- Sessions -->
          ${sessions.length ? `
            <div class="logbook-section-title">Sessions</div>
            ${sessions.map(s => `
              <div class="logbook-session-row">
                <span style="font-weight: bold; color: var(--accent-ink);">${escapeHtml(s.activity)}</span>
                <span>${s.language} (${s.durationMinutes}m)</span>
                ${s.notes ? `<span style="font-size: 0.75rem; color: var(--text-dim);">${escapeHtml(s.notes)}</span>` : ''}
              </div>
            `).join('')}
          ` : ''}

          <!-- Media -->
          ${media.length ? `
            <div class="logbook-section-title">Media Consumed</div>
            ${media.map(m => `
              <div class="logbook-session-row" style="border-left-color: var(--accent-blue);">
                <span style="font-weight: bold;">${escapeHtml(m.title)}</span>
                <span>${m.language} (${m.durationMinutes}m · ${m.modeCode || 'N/A'})</span>
                ${m.whatILearned ? `<span style="font-size: 0.75rem; color: var(--text-dim); font-style: italic;">${escapeHtml(m.whatILearned)}</span>` : ''}
              </div>
            `).join('')}
          ` : ''}

          <!-- Physiological -->
          ${(phys.mood || phys.stress || phys.headacheAfterKorean) ? `
            <div class="logbook-section-title">Physiological</div>
            <div class="logbook-physio-row">
              ${phys.sleepHours ? `<span>💤 ${phys.sleepHours}h sleep</span>` : ''}
              ${phys.mood ? `<span>🙂 Mood: ${phys.mood}/10</span>` : ''}
              ${phys.stress ? `<span>⚡ Stress: ${phys.stress}/10</span>` : ''}
              ${phys.headacheAfterKorean ? `<span>🤕 Headache: ${phys.headacheAfterKorean}/10</span>` : ''}
            </div>
          ` : ''}
          
          ${admin ? `
            <div style="margin-top: 1rem; text-align: right;">
              <button class="add-btn small" onclick="openLogForm('${log.date}')">Edit Entry</button>
            </div>
          ` : ''}
        </div>

      </div>
    `;
  }).join('');
}

function setLogbookFilter(filter) {
  logbookFilter = filter;
  renderLogbook();
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  return `${days[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}