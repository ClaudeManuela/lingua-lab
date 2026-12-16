/* ============================================
   NOTES PILLAR — Unified Journal, Literature, Z-Library
   ============================================ */

let notesCurrentTab = 'journal';
let notesCalendarDate = new Date();
let notesCalendarOpen = false;
let liveSessionInterval = null;
let liveSessionSeconds = 0;
let litViewMode = 'list';
let zViewMode = 'sticky';
let currentBookId = null;

const NOTE_PAPERS = [
  { id: 'ruled', name: 'Ruled' },
  { id: 'dotted', name: 'Dotted' },
  { id: 'squared', name: 'Squared' },
  { id: 'solid', name: 'Solid' },
  { id: 'dark', name: 'Dark' }
];

const NOTE_INKS = [
  { id: 'ink-black', color: '#2a2520', name: 'Black' },
  { id: 'ink-white', color: '#ffffff', name: 'White' },
  { id: 'ink-blue', color: '#6fabd0', name: 'Blue' },
  { id: 'ink-pink', color: '#e8a8c8', name: 'Pink' },
  { id: 'ink-green', color: '#a8d9a8', name: 'Green' },
  { id: 'ink-purple', color: '#c8a8d9', name: 'Purple' },
  { id: 'ink-orange', color: '#e8b8a8', name: 'Orange' }
];

let zIndexSearchQuery = '';
let zIndexSortBy = 'newest';
let selectedLitId = null;
let selectedLitQuoteIdx = 0;

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h;
}

function getBookGradient(title) {
  const pastels = [
    ['#ffd1dc', '#ffe4e1'],
    ['#d4e9ff', '#e8f4fd'],
    ['#d9f2d9', '#edf9ed'],
    ['#fff2cc', '#fff9e6'],
    ['#e6d9f2', '#f3ecfa'],
    ['#f2d9e6', '#faeef5'],
    ['#d9f2f2', '#edfafa'],
    ['#f2e6d9', '#faf3ec']
  ];
  const h = hashString(title || 'book');
  const pair = pastels[h % pastels.length];
  return `linear-gradient(135deg, ${pair[0]}, ${pair[1]})`;
}

function calculateBookProgress(book) {
  if (!book.totalPages || !book.pagesRead) return null;
  return Math.min(100, Math.round((book.pagesRead / book.totalPages) * 100));
}

function getBookReadingMinutes(book) {
  return (book.readingHistory || []).reduce((a, r) => a + (r.minutes || 0), 0);
}

function formatReadingTime(totalMins) {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function renderNotesPage() {
  const container = document.getElementById('notes-page');
  if (!container) return;
  const admin = isEditable();

  container.innerHTML = `
    <div class="book-spread">
      <div class="book-page" style="padding: 2rem; max-width: 100%; display: flex; flex-direction: column;">
        <div class="notes-layout" style="margin: 0;">
          <div class="notes-header">
            <div class="notes-title">The Z-System & Journal</div>
          </div>
          <div class="notes-tabs">
            <button class="notes-tab ${notesCurrentTab === 'journal' ? 'active' : ''}" onclick="setNotesTab('journal')">Journal & Calendar</button>
            <button class="notes-tab ${notesCurrentTab === 'learning' ? 'active' : ''}" onclick="setNotesTab('learning')">Learning Logs</button>
            <button class="notes-tab ${notesCurrentTab === 'literature' ? 'active' : ''}" onclick="setNotesTab('literature')">Literature Hub</button>
            <button class="notes-tab ${notesCurrentTab === 'z-index' ? 'active' : ''}" onclick="setNotesTab('z-index')">Z-Library</button>
          </div>
          <div class="notes-content" id="notes-content">
            ${renderNotesTabContent()}
          </div>
        </div>
      </div>
    </div>
    ${admin ? `<button class="notes-fab" onclick="openNewNoteEditor('${notesCurrentTab}')" title="New Note">+</button>` : ''}
  `;
}

function setNotesTab(tab) {
  notesCurrentTab = tab;
  renderNotesPage();
}

function renderNotesTabContent() {
  if (notesCurrentTab === 'journal') return renderNotesJournal();
  if (notesCurrentTab === 'learning') return renderNotesGrid('learning');
  if (notesCurrentTab === 'literature') return renderLiteratureTwoPane();
  if (notesCurrentTab === 'z-index') return renderStickyWall();
  return '';
}

function refreshNotesContent() {
  const content = document.getElementById('notes-content');
  if (content) content.innerHTML = renderNotesTabContent();
}

function renderNoteMarkdown(source) {
  if (typeof marked === 'undefined') return escapeHtml(source || '');

  const template = document.createElement('template');
  template.innerHTML = marked.parse(source || '');
  const allowedTags = new Set([
    'A', 'BLOCKQUOTE', 'BR', 'CODE', 'DEL', 'EM', 'H1', 'H2', 'H3', 'H4',
    'H5', 'H6', 'HR', 'LI', 'OL', 'P', 'PRE', 'STRONG', 'TABLE', 'TBODY',
    'TD', 'TH', 'THEAD', 'TR', 'UL'
  ]);
  const dropTags = new Set(['IFRAME', 'OBJECT', 'EMBED', 'SCRIPT', 'STYLE', 'SVG', 'MATH', 'FORM']);

  Array.from(template.content.querySelectorAll('*')).reverse().forEach(element => {
    if (!allowedTags.has(element.tagName)) {
      if (dropTags.has(element.tagName)) element.remove();
      else element.replaceWith(...element.childNodes);
      return;
    }

    const href = element.tagName === 'A' ? element.getAttribute('href') : null;
    const title = element.tagName === 'A' ? element.getAttribute('title') : null;
    Array.from(element.attributes).forEach(attribute => element.removeAttribute(attribute.name));

    if (href) {
      try {
        const url = new URL(href, document.baseURI);
        if (['http:', 'https:', 'mailto:'].includes(url.protocol)) element.setAttribute('href', href);
      } catch (_) {
        // Ignore malformed or unsafe links.
      }
    }
    if (title) element.setAttribute('title', title);
  });

  return template.innerHTML;
}

// ═══ JOURNAL ═══
function renderNotesJournal() {
  const events = [];
  (DATA.dailyLogs || []).forEach(log => events.push({ type: 'daily', date: log.date, data: log }));
  (DATA.learningLogs || []).forEach(note => events.push({ type: 'learning', date: note.date, data: note }));
  events.sort((a, b) => new Date(b.date) - new Date(a.date));

  let timelineHtml = '';
  if (!events.length) {
    timelineHtml = `<div class="notes-empty">No events logged yet.</div>`;
  } else {
    timelineHtml = events.map(ev => {
      if (ev.type === 'daily') {
        const log = ev.data;
        const sessions = log.sessions || [];
        const media = log.mediaConsumed || [];
        const mediaHtml = media.map(m => `
          <div class="journal-session-row" style="border-left-color: var(--accent-blue);">
            <span>🎬 ${escapeHtml(m.title)} <em>(${m.durationMinutes}m ${m.modeCode ? '· '+m.modeCode : ''})</em></span>
            <span>${escapeHtml(m.whatILearned || 'No notes')}</span>
          </div>
        `).join('');

        let summaryBar = '';
        if (sessions.length > 0 || media.length > 0) {
          summaryBar = `
            <div class="journal-summary-bar" onclick="this.nextElementSibling.classList.toggle('hidden')">
              <span>📖 ${sessions.length} Sessions</span>
              <span>🎬 ${media.length} Media</span>
              <span style="margin-left: auto; font-size: 0.7rem;">▼ Expand</span>
            </div>
            <div class="journal-details hidden" style="margin-top: 0.5rem;">
              ${sessions.map(s => `
                <div class="journal-session-row">
                  <span>📖 ${escapeHtml(s.activity)}</span>
                  <span>${s.durationMinutes} mins · ${escapeHtml(s.notes || 'No notes')}</span>
                </div>
              `).join('')}
              ${mediaHtml}
            </div>
          `;
        }
        const labNoteHtml = log.labNote ? `<div class="journal-note">"${escapeHtml(log.labNote)}"</div>` : '';
        return `
          <div class="journal-entry" data-date="${log.date}">
            <div class="journal-date">${formatDate(log.date)}</div>
            ${labNoteHtml}
            ${summaryBar}
          </div>
        `;
      } else {
        return `
          <div class="journal-entry learning-entry" data-date="${ev.data.date}">
            <div class="journal-date">${formatDate(ev.data.date)} · Learning Log</div>
            <div class="journal-title">${escapeHtml(ev.data.title)}</div>
            <div class="journal-snippet">${escapeHtml((ev.data.body || '').slice(0, 150))}...</div>
          </div>
        `;
      }
    }).join('');
  }
  return `<div class="journal-timeline">${timelineHtml}</div>`;
}

// ═══ LITERATURE HUB (LIST + TWO-PANE) ═══
function renderLiteratureTwoPane() {
  const notes = DATA.literatureNotes || [];
  if (!notes.length) return `<div class="notes-empty">No literature notes yet. Add a book or article to start.</div>`;

   if (litViewMode === 'list') {
    const cardsHtml = notes.map(book => {
      const quotesCount = (book.quotes || []).length;
      const statusText = book.status ? book.status.toUpperCase() : 'TBR';
      const progress = calculateBookProgress(book);
      const totalMins = getBookReadingMinutes(book);
      const gradient = getBookGradient(book.title);

      return `
        <div class="lit-book-card" onclick="openBookQuotes('${book.id}')" style="background: ${gradient};">
          <div class="lit-book-title">${escapeHtml(book.title)}</div>
          <div class="lit-book-author">${escapeHtml(book.author || 'Unknown')}</div>
          <div class="lit-book-meta">${book.mediaType?.toUpperCase() || 'BOOK'} · ${statusText}</div>
          <div class="lit-book-stats">${quotesCount} quotes</div>
          ${totalMins > 0 ? `<div class="lit-book-time">${formatReadingTime(totalMins)}</div>` : ''}
          ${progress !== null ? `
            <div class="reading-progress"><div class="reading-progress-fill" style="width:${progress}%"></div></div>
            <div class="lit-book-progress-text">${progress}%</div>
          ` : ''}
        </div>
      `;
    }).join('');

    return `<div class="lit-shelf">${cardsHtml}</div>`;
  }

  const activeBook = notes.find(n => n.id === currentBookId) || notes[0];
  const quotes = activeBook.quotes || [];
  quotes.sort((a, b) => new Date(b.dateAdded || 0) - new Date(a.dateAdded || 0));

  const indexHtml = quotes.map((q, i) => `
    <div class="lit-index-item ${i === selectedLitQuoteIdx ? 'active' : ''}" onclick="selectLitQuote('${activeBook.id}', ${i})">
      <div class="lit-index-snippet">"${escapeHtml((q.text || '').slice(0, 40))}..."</div>
      <div class="lit-index-meta">${q.page ? `pg ${q.page}` : '—'}</div>
    </div>
  `).join('');

  const activeQuote = quotes[selectedLitQuoteIdx];
  const thoughtHtml = activeQuote && activeQuote.thought ? renderNoteMarkdown(activeQuote.thought) : '';

  return `
    <div class="lit-two-pane">
      <div class="lit-pane-left">
        <button class="ctrl-btn" style="margin-bottom: 1rem;" onclick="backToLitList()">← All Books</button>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <h3 style="margin:0; font-size: 1rem;">${escapeHtml(activeBook.title)}</h3>
          ${isEditable() ? `<button class="add-btn small" onclick="openNoteView('${activeBook.id}', 'literature')">Edit</button>` : ''}
        </div>
        <div style="font-size: 0.7rem; color: var(--text-dim); margin-bottom: 1rem;">
          ${escapeHtml(activeBook.author || 'Unknown')} · ${activeBook.quotes?.length || 0} quotes
        </div>
                <div style="font-size: 0.7rem; color: var(--text-dim); margin-bottom: 1rem;">
          ${escapeHtml(activeBook.author || 'Unknown')} · ${activeBook.quotes?.length || 0} quotes
        </div>
        <div style="font-size: 0.7rem; color: var(--accent-ink); margin-bottom: 1rem;">
          ${formatReadingTime(getBookReadingMinutes(activeBook))} logged
          ${calculateBookProgress(activeBook) !== null ? `· ${calculateBookProgress(activeBook)}%` : ''}
        </div>
        <div class="lit-index-list">
          ${indexHtml || '<div class="notes-empty">No quotes yet.</div>'}
        </div>
      </div>
      <div class="lit-pane-right">
        ${activeQuote ? `
          <div class="lit-focus-quote">
            <div class="lit-focus-text">"${escapeHtml(activeQuote.text)}" ${activeQuote.page ? `<span class="lit-focus-page">(${activeQuote.page})</span>` : ''}</div>
            <div class="lit-focus-tags">
              ${(activeQuote.tags || []).map(t => `<span class="note-tag">#${escapeHtml(t)}</span>`).join('')}
            </div>
            <div class="lit-focus-thought">
              ${thoughtHtml || '<span style="color: var(--text-dim); font-style: italic;">No thoughts yet.</span>'}
            </div>
            <div style="margin-top: 1rem; display:flex; gap:0.5rem;">
              <button class="ctrl-btn" onclick="openNoteView('${activeBook.id}', 'literature')">Open Full Card</button>
              ${isEditable() ? `<button class="ctrl-btn" onclick="logReadingTime('${activeBook.id}')">+ Log Reading Time</button>` : ''}
            </div>
          </div>
        ` : `<div class="notes-empty">Select a quote from the left.</div>`}
      </div>
    </div>
  `;
}

function openBookQuotes(bookId) {
  currentBookId = bookId;
  selectedLitQuoteIdx = 0;
  litViewMode = 'quotes';
  refreshNotesContent();
}

function backToLitList() {
  litViewMode = 'list';
  refreshNotesContent();
}

function selectLitQuote(bookId, quoteIdx) {
  selectedLitId = bookId;
  selectedLitQuoteIdx = quoteIdx;
  refreshNotesContent();
}

function logReadingTime(bookId) {
  if (!isEditable()) return;
  const mins = parseInt(prompt("How many minutes did you read?"), 10);
  if (!mins || mins <= 0) return;

  const book = DATA.literatureNotes.find(n => n.id === bookId);
  if (!book) return;

  const today = localDateStr();
  let log = DATA.dailyLogs.find(l => l.date === today);
  if (!log) {
    log = { date: today, day: daysBetween(DATA.metadata.experimentStartDate, today) + 1, sessions: [], mediaConsumed: [], physiological: {}, koreanOutput: {} };
    DATA.dailyLogs.push(log);
  }
  log.sessions = log.sessions || [];
  log.sessions.push({
    startTime: '', endTime: '', durationMinutes: mins,
    language: book.language || 'Mixed',
    activity: 'Reading',
    notes: `Read: ${book.title}`
  });
  if (!book.readingHistory) book.readingHistory = [];
  book.readingHistory.push({ date: today, minutes: mins });

  saveData(DATA);
  alert(`Logged ${mins} minutes of reading for "${book.title}"`);
  refreshNotesContent();
}

// ═══ Z-LIBRARY DUAL VIEW ═══
function renderStickyWall() {
  let notes = [...(DATA.zIndexNotes || [])];

  if (zIndexSearchQuery) {
    notes = notes.filter(n => (n.title || '').toLowerCase().includes(zIndexSearchQuery.toLowerCase()) || (n.body || '').toLowerCase().includes(zIndexSearchQuery.toLowerCase()));
  }
  if (zIndexSortBy === 'newest') notes.sort((a, b) => new Date(b.date) - new Date(a.date));
  if (zIndexSortBy === 'oldest') notes.sort((a, b) => new Date(a.date) - new Date(b.date));
  if (zIndexSortBy === 'alpha') notes.sort((a, b) => (a.title || '').localeCompare(b.title || ''));

  const colors = ['#fff9c4', '#ffccbc', '#c8e6c9', '#bbdefb', '#e1bee7', '#f8bbd0'];
  let contentHtml = '';

  if (zViewMode === 'sticky') {
    const stickyHtml = notes.map((n, i) => {
      const bgColor = colors[i % colors.length];
      const thought = n.body ? renderNoteMarkdown(n.body) : '';
      return `
        <div class="sticky-note" style="background: ${bgColor};" onclick="openNoteView('${n.id}', 'z-index')">
          <div class="sticky-title">${escapeHtml(n.title || 'Untitled')}</div>
          <div class="sticky-body">${thought}</div>
          <div class="sticky-tags">
            ${(n.tags || []).map(t => `<span class="sticky-tag">#${escapeHtml(t)}</span>`).join('')}
          </div>
        </div>
      `;
    }).join('');
    contentHtml = `<div class="sticky-wall">${stickyHtml || '<div class="notes-empty">No sticky notes yet.</div>'}</div>`;
  } else {
    const indexHtml = notes.map(n => `
      <div class="z-index-card" onclick="openNoteView('${n.id}', 'z-index')">
        <div class="z-index-title">${escapeHtml(n.title || 'Untitled')}</div>
        <div class="z-index-date">${n.date} · ${(n.noteType || 'idea').toUpperCase()}</div>
        <div class="z-index-snippet">${escapeHtml((n.body || '').slice(0, 100))}...</div>
        <div class="z-index-tags">${(n.tags || []).map(t => `<span class="note-tag">#${escapeHtml(t)}</span>`).join('')}</div>
      </div>
    `).join('');
    contentHtml = `<div class="z-index-list">${indexHtml || '<div class="notes-empty">No notes yet.</div>'}</div>`;
  }

  return `
    <div style="display: flex; gap: 1rem; margin-bottom: 1rem; flex-wrap: wrap;">
      <input type="text" id="z-search-input" placeholder="Search Z-Notes..." value="${escapeHtml(zIndexSearchQuery)}" oninput="handleZSearch(this.value)" style="flex: 1; padding: 0.5rem; border: 2px solid var(--border-main); background: var(--bg-input); color: var(--text-main);">
      <select onchange="zIndexSortBy = this.value; refreshNotesContent();" style="padding: 0.5rem; border: 2px solid var(--border-main); background: var(--bg-input);">
        <option value="newest" ${zIndexSortBy === 'newest' ? 'selected' : ''}>Newest</option>
        <option value="oldest" ${zIndexSortBy === 'oldest' ? 'selected' : ''}>Oldest</option>
        <option value="alpha" ${zIndexSortBy === 'alpha' ? 'selected' : ''}>A-Z</option>
      </select>
      <button class="ctrl-btn ${zViewMode === 'sticky' ? 'active' : ''}" onclick="zViewMode='sticky'; refreshNotesContent();">Sticky Wall</button>
      <button class="ctrl-btn ${zViewMode === 'index' ? 'active' : ''}" onclick="zViewMode='index'; refreshNotesContent();">Index Cards</button>
    </div>
    ${contentHtml}
  `;
}

function handleZSearch(val) {
  zIndexSearchQuery = val;
  refreshNotesContent();
  const input = document.getElementById('z-search-input');
  if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}

// ═══ LEARNING LOGS GRID ═══
function renderNotesGrid(type) {
  let notes = [...(DATA.learningLogs || [])];
  if (!notes.length) return `<div class="notes-empty">No learning logs yet.</div>`;
  notes.sort((a, b) => new Date(b.date) - new Date(a.date));

  return `
    <div class="notes-grid">
      ${notes.map(n => `
        <div class="note-card" onclick="openNoteView('${n.id}', 'learning')">
          <div class="note-card-type">Learning Log · ${n.date}</div>
          <div class="note-card-title">${escapeHtml(n.title || 'Untitled')}</div>
          <div class="note-card-snippet">${escapeHtml((n.body || '').slice(0, 100))}...</div>
        </div>
      `).join('')}
    </div>
  `;
}

// ═══ UNIFIED NOTE EDITOR/MODAL ═══
let currentNoteDraft = null;
let currentNoteType = null;
let currentNoteMode = 'edit';

function openNewNoteEditor(type) {
  if (!isEditable()) return;
  if (type === 'learning') { startLiveSession(); return; }
  currentNoteType = type;
  currentNoteMode = 'edit';
  currentNoteDraft = {
    id: 'note-' + Date.now().toString(36),
    title: '',
    author: '',
    mediaType: 'book',
    status: 'tbr',
    body: '',
    date: localDateStr(),
    tags: [],
    linkedNoteIds: [],
    quotes: [],
    paperStyle: 'ruled',
    inkColor: 'ink-black'
  };
  renderNoteEditorModal();
}

function openNoteView(id, type) {
  // Fallback for older notes missing IDs
  if (!id) {
    alert("Error: This note has no ID. It may have been created before the ID system was added.");
    return;
  }
  const noteList = type === 'learning' ? (DATA.learningLogs || [])
                 : type === 'literature' ? (DATA.literatureNotes || [])
                 : (DATA.zIndexNotes || []);
  const note = noteList.find(n => String(n.id) === String(id));
  if (!note) {
    console.error("Note not found for id:", id, "type:", type);
    return;
  }
  currentNoteDraft = JSON.parse(JSON.stringify(note));
  currentNoteType = type;
  currentNoteMode = 'view';
  renderNoteEditorModal();
}

function renderNoteEditorModal() {
  const existing = document.getElementById('note-editor-modal');
  if (existing) existing.remove();
  const admin = isEditable();
  const isEdit = currentNoteMode === 'edit' && admin;
  const draft = currentNoteDraft;
  const isLit = currentNoteType === 'literature';

  const modalHtml = `
    <div class="modal-overlay" id="note-editor-modal" style="align-items: flex-start; overflow-y: auto; padding-top: 2rem;">
      <div class="note-editor-panel" style="max-height: none; height: auto; min-height: 80vh;">
        <div class="note-editor-tab">
          ${currentNoteType === 'learning' ? '📖 Learning Log' : isLit ? '📚 Literature Hub' : '🗂 Z-Note'}
        </div>
        <div class="note-editor-controls">
          ${isEdit ? `<button class="save-btn small" onclick="saveNoteDraft()">Save</button>` : ''}
          ${admin && !isEdit ? `<button class="add-btn small" onclick="currentNoteMode='edit'; renderNoteEditorModal()">Edit</button>` : ''}
          <button class="cancel-btn small" onclick="closeNoteEditor()">Close</button>
          ${admin && !isEdit ? `<button class="cancel-btn small" style="color: var(--danger);" onclick="deleteCurrentNote()">Delete</button>` : ''}
        </div>
        <div class="note-editor-body">
          ${isEdit ? renderNoteEditMode(draft) : renderNoteViewMode(draft, currentNoteType)}
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function renderNoteEditMode(draft) {
  const isLit = currentNoteType === 'literature';
  return `
    <div class="note-edit-form">
      ${isLit ? `
        <div class="note-field-row">
          <label class="note-field" style="flex: 2;"><span>Title</span><input type="text" id="note-edit-title" value="${escapeHtml(draft.title)}"></label>
          <label class="note-field" style="flex: 1;"><span>Author</span><input type="text" id="note-edit-author" value="${escapeHtml(draft.author || '')}"></label>
        </div>
        <div class="note-field-row">
          <label class="note-field"><span>Type</span>
            <select id="note-edit-mediatype">${['book','research','video','poem','essay','podcast','article'].map(t => `<option value="${t}" ${draft.mediaType === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
          </label>
          <label class="note-field"><span>Status</span>
            <select id="note-edit-status">${['tbr','reading','finished'].map(s => `<option value="${s}" ${draft.status === s ? 'selected' : ''}>${s.toUpperCase()}</option>`).join('')}</select>
          </label>
          <label class="note-field" style="flex: 2;"><span>Date</span><input type="date" id="note-edit-date" value="${draft.date}"></label>
        </div>
        <div class="note-field-row">
          <label class="note-field"><span>Total Pages</span><input type="number" id="note-edit-totalpages" value="${draft.totalPages || ''}" placeholder="e.g. 320"></label>
          <label class="note-field"><span>Pages Read</span><input type="number" id="note-edit-pagesread" value="${draft.pagesRead || ''}" placeholder="e.g. 120"></label>
        </div>
        <div class="note-field"><span>Summary</span><textarea id="note-edit-summary" rows="2">${escapeHtml(draft.body || '')}</textarea></div>

        <!-- READING LOGS TOGGLE -->
        <div class="quote-toggle-header" onclick="this.nextElementSibling.classList.toggle('hidden')">
          <span>📖 Reading Logs (${(draft.readingHistory || []).length})</span>
          <span>▼</span>
        </div>
        <div class="quote-toggle-content hidden" style="margin-bottom: 1rem;">
          ${(draft.readingHistory || []).length ? draft.readingHistory.map(r => `<div class="reading-log-row">${r.date} · ${r.minutes}m</div>`).join('') : '<div style="font-size:0.8rem; color:var(--text-dim);">No reading logs yet.</div>'}
        </div>

        <!-- EXISTING QUOTES TOGGLE -->
        <div class="quote-toggle-header" onclick="this.nextElementSibling.classList.toggle('hidden')">
          <span>📚 Existing Quotes (${(draft.quotes || []).length})</span>
          <span>▼</span>
        </div>
        <div class="quote-toggle-content hidden" style="margin-bottom: 1rem;">
          ${(draft.quotes || []).map((q, i) => `<div class="reading-log-row">"${escapeHtml((q.text || '').slice(0, 60))}..."</div>`).join('')}
        </div>

        <!-- NEW QUOTE EDITOR -->
        <div style="border-top: 2px dashed var(--border-soft); margin: 1rem 0; padding-top: 1rem;">
          <h3 style="display: flex; justify-content: space-between; align-items: center;">
            Quotes & Thoughts
            <span>
              <button class="add-btn small" onclick="addQuoteToDraft(1)">+ Add 1</button>
              <button class="add-btn small" onclick="addQuoteToDraft(5)">+ Add 5</button>
            </span>
          </h3>
          <div id="quote-editor-list">${(draft.quotes || []).map((q, i) => renderQuoteEditorBlock(q, i)).join('')}</div>
        </div>
      ` : `
        <div class="note-field-row">
          <label class="note-field" style="flex: 2;"><span>Title</span><input type="text" id="note-edit-title" value="${escapeHtml(draft.title)}"></label>
          <label class="note-field"><span>Type</span><select id="note-edit-notetype">${['idea','quote','summary'].map(t => `<option value="${t}" ${draft.noteType === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="note-field"><span>Date</span><input type="date" id="note-edit-date" value="${draft.date}"></label>
        </div>
        <div class="note-field"><span>Body</span><textarea id="note-edit-body" rows="5">${escapeHtml(draft.body || '')}</textarea></div>
      `}
      <div class="note-field-row" style="background: rgba(0,0,0,0.03); padding: 0.5rem;">
        <label class="note-field"><span>Paper</span><select id="note-edit-paper">${NOTE_PAPERS.map(p => `<option value="${p.id}" ${draft.paperStyle === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}</select></label>
        <label class="note-field"><span>Ink</span><select id="note-edit-ink">${NOTE_INKS.map(i => `<option value="${i.id}" ${draft.inkColor === i.id ? 'selected' : ''}>${i.name}</option>`).join('')}</select></label>
      </div>
      <div class="note-field"><span>Tags</span><input type="text" id="note-edit-tags" value="${(draft.tags || []).join(', ')}"></div>
    </div>
  `;
}

function renderQuoteEditorBlock(quote, index) {
  return `
    <div class="quote-editor-block" data-date-added="${quote.dateAdded || new Date().toISOString()}" style="border: 2px solid var(--border-main); background: var(--bg-card); padding: 1rem; margin-bottom: 1rem;">
      <div style="display: flex; justify-content: space-between;"><strong>Quote #${index + 1}</strong><button class="remove-btn" onclick="removeQuoteFromDraft(${index})">X</button></div>
      <label class="note-field"><span>Text</span><textarea class="quote-text-input" rows="2">${escapeHtml(quote.text || '')}</textarea></label>
      <label class="note-field"><span>Page/Ch</span><input type="text" class="quote-page-input" value="${escapeHtml(quote.page || '')}"></label>
      <label class="note-field"><span>Thoughts</span><textarea class="quote-thought-input" rows="2">${escapeHtml(quote.thought || '')}</textarea></label>
      <label class="note-field"><span>Tags (comma)</span><input type="text" class="quote-tags-input" value="${(quote.tags || []).join(', ')}"></label>
    </div>
  `;
}
function addQuoteToDraft(count = 1) {
  // 1. Save any unsaved DOM values into the draft first
  const existingBlocks = document.querySelectorAll('.quote-editor-block');
  if (existingBlocks.length > 0) {
    currentNoteDraft.quotes = Array.from(existingBlocks).map(block => ({
      text: block.querySelector('.quote-text-input').value,
      page: block.querySelector('.quote-page-input').value,
      thought: block.querySelector('.quote-thought-input').value,
      tags: block.querySelector('.quote-tags-input').value.split(',').map(t => t.trim()).filter(t => t),
      dateAdded: block.dataset.dateAdded || new Date().toISOString()
    }));
  }

  // 2. Add `count` blank quotes at the top
  if (!currentNoteDraft.quotes) currentNoteDraft.quotes = [];
  const now = new Date().toISOString();
  for (let i = 0; i < count; i++) {
    currentNoteDraft.quotes.unshift({ text: '', page: '', thought: '', tags: [], dateAdded: now });
  }

  // 3. Re-render just the editor list
  document.getElementById('quote-editor-list').innerHTML = currentNoteDraft.quotes.map((q, i) => renderQuoteEditorBlock(q, i)).join('');
}

function removeQuoteFromDraft(index) {
  currentNoteDraft.quotes.splice(index, 1);
  document.getElementById('quote-editor-list').innerHTML = currentNoteDraft.quotes.map((q, i) => renderQuoteEditorBlock(q, i)).join('');
}

function getBacklinks(id, title) {
  const notes = [
    ...(DATA.literatureNotes || []).map(note => ({ ...note, backlinkType: 'literature' })),
    ...(DATA.zIndexNotes || []).map(note => ({ ...note, backlinkType: 'z-index' })),
    ...(DATA.learningLogs || []).map(note => ({ ...note, backlinkType: 'learning' }))
  ];
  const idMarker = `[[${String(id)}]]`.toLowerCase();
  const titleMarker = title ? `[[${title}]]`.toLowerCase() : '';

  return notes.filter(note => {
    if (String(note.id) === String(id)) return false;
    const searchableText = [
      note.title,
      note.body,
      ...(note.quotes || []).flatMap(quote => [quote.text, quote.thought])
    ].filter(Boolean).join('\n').toLowerCase();

    return (note.linkedNoteIds || []).some(linkedId => String(linkedId) === String(id))
      || searchableText.includes(idMarker)
      || Boolean(titleMarker && searchableText.includes(titleMarker));
  });
}

function renderNoteViewMode(draft, type) {
  const isLit = type === 'literature';
  const backlinks = getBacklinks(draft.id, draft.title);
  const paperClass = draft.paperStyle || 'ruled';
  const inkClass = draft.inkColor || 'ink-black';

  const backlinksHtml = backlinks.length ? `
    <div style="margin-top: 2rem; border-top: 2px dashed var(--border-soft); padding-top: 1rem;">
      <h4 style="font-size: 0.8rem; text-transform: uppercase; color: var(--text-dim);">Mentioned In:</h4>
      ${backlinks.map(b => `<div><a href="#" onclick="openNoteView('${b.id}', '${b.backlinkType}'); return false;">${escapeHtml(b.title || 'Untitled')}</a></div>`).join('')}
    </div>
  ` : '';

  if (isLit) {
    return `
      <div class="note-view-content custom-note-style ${paperClass} ${inkClass}">
        <h1>${escapeHtml(draft.title)}</h1>
        <div style="font-style: italic; color: var(--text-dim);">By ${escapeHtml(draft.author || 'Unknown')} · ${draft.mediaType?.toUpperCase()}</div>
        <div style="margin: 1rem 0; padding: 1rem; background: var(--bg-input);">${renderNoteMarkdown(draft.body || '')}</div>
        <h3 style="border-bottom: 2px solid var(--accent-violet);">Quotes & Thoughts</h3>
        ${(draft.quotes || []).map(q => `
          <div style="border-left: 4px solid var(--accent-violet); padding-left: 1rem; margin-bottom: 1rem;">
            <div style="font-family: Georgia; font-style: italic; font-size: 1.1rem;">"${escapeHtml(q.text)}" ${q.page ? `(${q.page})` : ''}</div>
            <div>${q.thought ? renderNoteMarkdown(q.thought) : ''}</div>
            <div>${(q.tags || []).map(t => `<span class="note-tag">#${escapeHtml(t)}</span>`).join('')}</div>
          </div>
        `).join('')}
        ${backlinksHtml}
      </div>
    `;
  } else {
    return `
      <div class="note-view-content custom-note-style ${paperClass} ${inkClass}">
        <h1>${escapeHtml(draft.title)}</h1>
        <div style="font-size: 0.8rem; color: var(--text-dim);">${draft.date} · ${(draft.noteType || 'idea').toUpperCase()}</div>
        <div class="note-view-body">${renderNoteMarkdown(draft.body || '')}</div>
        ${backlinksHtml}
      </div>
    `;
  }
}

function saveNoteDraft() {
  if (!isEditable() || !currentNoteDraft) return;
  const isLit = currentNoteType === 'literature';
  currentNoteDraft.title = document.getElementById('note-edit-title').value.trim() || 'Untitled';
  currentNoteDraft.date = document.getElementById('note-edit-date').value || localDateStr();
  currentNoteDraft.tags = document.getElementById('note-edit-tags').value.split(',').map(t => t.trim()).filter(t => t);
  currentNoteDraft.paperStyle = document.getElementById('note-edit-paper').value;
  currentNoteDraft.inkColor = document.getElementById('note-edit-ink').value;

    if (isLit) {
    currentNoteDraft.author = document.getElementById('note-edit-author').value.trim();
    currentNoteDraft.mediaType = document.getElementById('note-edit-mediatype').value;
    currentNoteDraft.status = document.getElementById('note-edit-status').value;
    currentNoteDraft.body = document.getElementById('note-edit-summary').value;
    currentNoteDraft.totalPages = parseInt(document.getElementById('note-edit-totalpages')?.value) || 0;
    currentNoteDraft.pagesRead = parseInt(document.getElementById('note-edit-pagesread')?.value) || 0;
    
    const quoteBlocks = document.querySelectorAll('.quote-editor-block');
    currentNoteDraft.quotes = Array.from(quoteBlocks).map(block => ({
      text: block.querySelector('.quote-text-input').value,
      page: block.querySelector('.quote-page-input').value,
      thought: block.querySelector('.quote-thought-input').value,
      tags: block.querySelector('.quote-tags-input').value.split(',').map(t => t.trim()).filter(t => t),
      dateAdded: block.dataset.dateAdded || new Date().toISOString()
    })).filter(q => q.text.trim() !== '');
  } else {
    currentNoteDraft.noteType = document.getElementById('note-edit-notetype')?.value || 'idea';
    currentNoteDraft.body = document.getElementById('note-edit-body').value;
  }

  let targetArray = currentNoteType === 'learning' ? DATA.learningLogs : isLit ? DATA.literatureNotes : DATA.zIndexNotes;
  const existingIdx = targetArray.findIndex(n => n.id === currentNoteDraft.id);
  if (existingIdx >= 0) targetArray[existingIdx] = currentNoteDraft;
  else targetArray.push(currentNoteDraft);

  saveData(DATA);
  closeNoteEditor();
  renderNotesPage();
}

function closeNoteEditor() {
  const modal = document.getElementById('note-editor-modal');
  if (modal) modal.remove();
  currentNoteDraft = null;
  currentNoteMode = 'view';
}

function deleteCurrentNote() {
  if (!confirm('Delete this note permanently?')) return;
  let targetArray = currentNoteType === 'learning' ? DATA.learningLogs : currentNoteType === 'literature' ? DATA.literatureNotes : DATA.zIndexNotes;
  DATA[currentNoteType === 'learning' ? 'learningLogs' : currentNoteType === 'literature' ? 'literatureNotes' : 'zIndexNotes'] = targetArray.filter(n => n.id !== currentNoteDraft.id);
  saveData(DATA);
  closeNoteEditor();
  renderNotesPage();
}

// ═══ LIVE SESSION ═══
function startLiveSession() {
  liveSessionSeconds = 0;
  liveSessionMethod = 'App';
  currentNoteDraft = {
    id: 'log-' + Date.now().toString(36),
    type: 'learning',
    title: '', 
    body: '',
    date: localDateStr(),
    tags: [],
    linkedNoteIds: [],
    sessionStats: { time: 0, method: '', language: '' }
  };

  const container = document.getElementById('notes-page');
  container.innerHTML = `
    <div class="live-session-wrap">
      <div class="live-session-header">
        <div class="live-session-title-group">
          <input type="text" id="live-session-title" placeholder="What are you studying today?" class="live-title-input" value="">
        </div>
        <div class="live-session-timer" id="live-timer">00:00:00</div>
        <button class="cancel-btn" onclick="cancelLiveSession()">Exit</button>
      </div>

      <div class="live-session-toolbar">
        <label>Language:
          <select id="live-lang">
            ${Object.keys(LANGUAGES).map(l => `<option value="${l}">${LANGUAGES[l].flag} ${LANGUAGES[l].name}</option>`).join('')}
          </select>
        </label>
        <label>Method:
          <select id="live-method" onchange="toggleCustomMethodInput(this.value)">
            <option value="App">📱 App (Busuu/Hangul/Shadowing)</option>
            <option value="Writing">✍️ Writing</option>
            <option value="Shadowing">🗣 Shadowing</option>
            <option value="Reading">📖 Reading</option>
            <option value="Watching">🎬 Watching</option>
            <option value="Music">🎵 Music</option>
            <option value="Grammar">📐 Grammar</option>
            <option value="Other">Other</option>
          </select>
        </label>
        <input type="text" id="live-custom-method" placeholder="Type custom method..." style="display: none; flex: 1; background: var(--bg-input); border: 2px solid var(--border-main); padding: 0.3rem; font-family: var(--font-pixel);">
      </div>

      <div class="live-session-columns">
        <div class="live-session-col-left">
          <div class="live-session-editor">
            <textarea id="live-session-body" placeholder="Start typing your thoughts, what you're learning, or use [[ to link a note..."></textarea>
            <div id="live-session-preview" class="live-preview"></div>
          </div>
        </div>
        <div class="live-session-col-right">
          <div class="live-tracker-card">
            <h3>Words Learned</h3>
            <label>Words (comma-separated):
              <textarea id="live-words-list" rows="2" placeholder="안녕, 감사"></textarea>
            </label>
            <label>Meanings:
              <textarea id="live-words-meanings" rows="2" placeholder="hello, thanks"></textarea>
            </label>
            <button class="add-btn small" onclick="saveLiveSessionWords()">+ Add to Garden</button>
          </div>
          <div class="live-tracker-card" style="margin-top: 1rem;">
            <h3>Physiological</h3>
            <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.5rem;">
              <label style="display: flex; justify-content: space-between; align-items: center;">Energy (1-10): <input type="number" id="live-energy" min="1" max="10" style="width: 60px;"></label>
              <label style="display: flex; justify-content: space-between; align-items: center;">Stress (1-10): <input type="number" id="live-stress" min="1" max="10" style="width: 60px;"></label>
              <label style="display: flex; justify-content: space-between; align-items: center;">Motivation (1-5): <input type="number" id="live-motivation" min="1" max="5" style="width: 60px;"></label>
              <label style="display: flex; justify-content: space-between; align-items: center;">Headache (1-10): <input type="number" id="live-headache" min="0" max="10" style="width: 60px;"></label>
            </div>
          </div>
        </div>
      </div>
      <div class="live-session-footer">
        <button class="save-btn" onclick="endLiveSession()">End Session & Save</button>
      </div>
    </div>
  `;

  clearInterval(liveSessionInterval);
  liveSessionInterval = setInterval(() => {
    liveSessionSeconds++;
    document.getElementById('live-timer').textContent = formatTime(liveSessionSeconds);
  }, 1000);

  const textarea = document.getElementById('live-session-body');
  textarea.addEventListener('input', (e) => {
    const val = e.target.value;
    if (typeof marked !== 'undefined') {
      document.getElementById('live-session-preview').innerHTML = renderNoteMarkdown(val);
    }
    const match = val.match(/\[\[([^\]]+)$/);
    if (match) showLinkSearch(match[1], textarea);
    else hideLinkSearch();
  });
}

function toggleCustomMethodInput(val) {
  const customInput = document.getElementById('live-custom-method');
  if (customInput) {
    if (val === 'Other') { customInput.style.display = 'block'; customInput.focus(); }
    else { customInput.style.display = 'none'; customInput.value = ''; }
  }
}

function formatTime(sec) {
  const h = Math.floor(sec / 3600).toString().padStart(2, '0');
  const m = Math.floor((sec % 3600) / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function cancelLiveSession() {
  if (!confirm('Cancel session? Data will be lost.')) return;
  clearInterval(liveSessionInterval);
  renderNotesPage();
}

function endLiveSession() {
  clearInterval(liveSessionInterval);
  const title = document.getElementById('live-session-title').value.trim();
  const body = document.getElementById('live-session-body').value;
  const lang = document.getElementById('live-lang').value;
  let method = document.getElementById('live-method').value;
  if (method === 'Other') {
    const customText = document.getElementById('live-custom-method').value.trim();
    if (customText) method = customText;
  }
  if (!title) { alert('Please enter a title for this session.'); return; }

  currentNoteDraft.title = title;
  currentNoteDraft.body = body;
  currentNoteDraft.date = localDateStr();
  currentNoteDraft.tags = [lang, method.toLowerCase()];
  currentNoteDraft.sessionStats = { time: Math.round(liveSessionSeconds / 60), method, language: lang };

  DATA.learningLogs.push(currentNoteDraft);

  const today = currentNoteDraft.date;
  let log = DATA.dailyLogs.find(l => l.date === today);
  if (!log) {
    log = { date: today, day: daysBetween(DATA.metadata.experimentStartDate, today) + 1, sessions: [], mediaConsumed: [], physiological: {}, koreanOutput: {}, otherLanguagesWords: [], labNote: '' };
    DATA.dailyLogs.push(log);
  }
  log.physiological = log.physiological || {};
  const liveEnergy = document.getElementById('live-energy').value;
  const liveStress = document.getElementById('live-stress').value;
  const liveMotivation = document.getElementById('live-motivation').value;
  const liveHeadache = document.getElementById('live-headache').value;
  if (liveEnergy) log.physiological.eveningEnergy = parseInt(liveEnergy);
  if (liveStress) log.physiological.stress = parseInt(liveStress);
  if (liveMotivation) log.physiological.motivation = parseInt(liveMotivation);
  if (liveHeadache) log.physiological.headacheAfterKorean = parseInt(liveHeadache);

  log.sessions = log.sessions || [];
  log.sessions.push({
    startTime: new Date(Date.now() - liveSessionSeconds * 1000).toTimeString().slice(0, 5),
    endTime: new Date().toTimeString().slice(0, 5),
    durationMinutes: Math.max(1, Math.round(liveSessionSeconds / 60)),
    language: LANGUAGES[lang].name,
    activity: method,
    notes: `Learning Log: ${title}`
  });

  if (typeof saveLiveSessionWords === 'function') saveLiveSessionWords();
  saveData(DATA);
  recalculateAll();
  currentNoteDraft = null;
  setNotesTab('learning');
}

function saveLiveSessionWords() {
  const langSlug = document.getElementById('live-lang').value;
  const wordsText = document.getElementById('live-words-list').value;
  const meaningsText = document.getElementById('live-words-meanings').value;
  if (!wordsText.trim()) return;

  const words = parseWordList(wordsText);
  const meanings = parseWordList(meaningsText);
  const today = localDateStr();
  let addedCount = 0;

  words.forEach((w, i) => {
    const meaning = meanings[i] || '';
    const existing = DATA.vocabulary.find(v => v.language === langSlug && v.word.toLowerCase() === w.toLowerCase());
    if (existing) {
      existing.waters = (existing.waters || 0) + 1;
      existing.lastWatered = today;
      updateWordStage(existing);
      if (!existing.meaning && meaning) existing.meaning = meaning;
    } else {
      const pos = findAutoPosition(langSlug);
      DATA.vocabulary.push({
        id: generateUUID(), word: w, meaning, language: langSlug, dateAdded: today,
        waters: 1, lastWatered: today, stage: 'sprout', parentId: null, childIds: [],
        connections: [], favorite: false, notes: '', backlog: false, plantType: 'flowering',
        gardenX: pos.x, gardenY: pos.y
      });
      addedCount++;
    }
  });

  saveData(DATA);
  document.getElementById('live-words-list').value = '';
  document.getElementById('live-words-meanings').value = '';
  if (typeof showPalaceToast === 'function') showPalaceToast(`Added ${addedCount} new words to Garden`);
  else alert(`Added ${addedCount} new words to Garden`);
}

// ═══ LINKING HELPERS (Keep if they exist in your core) ═══
// If you already have showLinkSearch, hideLinkSearch, insertNoteLink in another file, remove these.
// They are placeholders just in case.
if (typeof showLinkSearch === 'undefined') {
  function showLinkSearch() {}
  function hideLinkSearch() {}
  function insertNoteLink() {}
}