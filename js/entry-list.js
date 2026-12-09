/* ============================================
   PILLAR 1: THE LOGBOOK
   Calendar + Decluttered Timeline
   ============================================ */

let logbookCalendarDate = new Date();
let logbookFilter = 'all'; // 'all' | 'korean' | 'media' | 'notes'

function renderLogbook() {
  const container = document.getElementById('logs-page');
  if (!container) return;

  const admin = isEditable();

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

        <div style="margin-top: 2rem;">
          <button class="save-btn" style="width: 100%;" onclick="openLogForm()">+ Log Today</button>
        </div>
      </div>

      <!-- RIGHT PAGE: THE TIMELINE -->
      <div class="book-page">
        <div class="logbook-header">
          <h2>Daily Entries</h2>
          <div class="logbook-filters">
            <button class="${logbookFilter === 'all' ? 'active' : ''}" onclick="setLogbookFilter('all')">All</button>
            <button class="${logbookFilter === 'korean' ? 'active' : ''}" onclick="setLogbookFilter('korean')">Korean Only</button>
            <button class="${logbookFilter === 'media' ? 'active' : ''}" onclick="setLogbookFilter('media')">Media</button>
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
    const hasLog = (DATA.dailyLogs || []).some(l => l.date === dateStr);
    const isToday = dateStr === localDateStr();

    cells += `
      <div class="cal-day ${hasLog ? 'has-data' : ''} ${isToday ? 'today' : ''}"
           onclick="jumpToDate('${dateStr}')">
        ${day}
        ${hasLog ? '<div class="cal-dot"></div>' : ''}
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
    // If no entry exists, open the form for that date
    if (confirm(`No entry for ${dateStr}. Create one?`)) {
      openLogForm(dateStr);
    }
  }
}

// ═══ THE TIMELINE ═══
function renderLogbookTimeline() {
  let logs = [...(DATA.dailyLogs || [])].sort((a, b) => new Date(b.date) - new Date(a.date));

  // Apply Filter
  if (logbookFilter === 'korean') {
    logs = logs.filter(l => (l.sessions || []).some(s => s.language === 'Korean'));
  } else if (logbookFilter === 'media') {
    logs = logs.filter(l => (l.mediaConsumed || []).length > 0);
  }

  if (!logs.length) return `<div class="lang-empty">No entries match this filter.</div>`;

  return logs.map(log => {
    const sessions = log.sessions || [];
    const media = log.mediaConsumed || [];
    
    // Build the Summary Bar text
    const parts = [];
    if (sessions.length) parts.push(`📖 ${sessions.length} Session${sessions.length > 1 ? 's' : ''}`);
    if (media.length) parts.push(`🎬 ${media.length} Media`);
    if (log.labNote) parts.push(`📝 Note`);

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
          
          <div style="margin-top: 1rem; text-align: right;">
            <button class="add-btn small" onclick="openLogForm('${log.date}')">Edit Entry</button>
          </div>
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