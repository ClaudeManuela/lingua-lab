/* ============================================
   NOTES PILLAR — Quote Hub & Declutter
   ============================================ */

let notesCurrentTab = 'journal';
let notesCalendarDate = new Date();
let notesCalendarOpen = false;
let liveSessionInterval = null;
let liveSessionSeconds = 0;


const NOTE_PAPERS = [
  { id: 'ruled', name: 'Ruled (Default)' },
  { id: 'dotted', name: 'Dotted Grid' },
  { id: 'squared', name: 'Squared Grid' },
  { id: 'solid', name: 'Solid White' },
  { id: 'dark', name: 'Solid Dark' }
];

const NOTE_INKS = [
  { id: 'ink-black', color: '#2a2520', name: 'Black' },
  { id: 'ink-white', color: '#ffffff', name: 'White' },
  { id: 'ink-blue', color: '#6fabd0', name: 'Pastel Blue' },
  { id: 'ink-pink', color: '#e8a8c8', name: 'Pastel Pink' },
  { id: 'ink-green', color: '#a8d9a8', name: 'Pastel Green' },
  { id: 'ink-purple', color: '#c8a8d9', name: 'Pastel Purple' },
  { id: 'ink-orange', color: '#e8b8a8', name: 'Pastel Orange' }
];

let zIndexSearchQuery = '';
let zIndexSortBy = 'newest';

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
    
    ${admin ? `
      <button class="notes-fab" onclick="openNewNoteEditor('${notesCurrentTab}')" title="New Note">+</button>
    ` : ''}
  `;
}

function setNotesTab(tab) {
  notesCurrentTab = tab;
  renderNotesPage();
}

function renderNotesTabContent() {
  if (notesCurrentTab === 'journal') return renderNotesJournal();
  if (notesCurrentTab === 'learning') return renderNotesGrid('learning');
  if (notesCurrentTab === 'literature') return renderNotesGrid('literature');
  if (notesCurrentTab === 'z-index') return renderNotesGrid('z-index');
  return '';
}

// ═══ JOURNAL & CALENDAR ═══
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
        
        // Media formatting (Title (Duration · Mode))
        const mediaHtml = media.map(m => `
          <div class="journal-session-row" style="border-left-color: var(--accent-blue);">
            <span>🎬 ${escapeHtml(m.title)} <em>(${m.durationMinutes}m ${m.modeCode ? '· '+m.modeCode : ''})</em></span>
            <span>${escapeHtml(m.whatILearned || 'No notes')}</span>
          </div>
        `).join('');

        // Summary Bar Logic
        let summaryBar = '';
        if (sessions.length > 0 || media.length > 0) {
          summaryBar = `
            <div class="journal-summary-bar" onclick="this.nextElementSibling.classList.toggle('hidden')">
              <span>📖 ${sessions.length} Sessions</span>
              <span>🎬 ${media.length} Media</span>
              <span style="margin-left: auto; font-size: 0.7rem;">▼ Click to Expand</span>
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

// ═══ Z-INDEX & LITERATURE GRIDS ═══
function renderNotesGrid(type) {
  let notes = [];
  let label = '';
  let isZ = (type === 'z-index');
  let isLit = (type === 'literature');

  if (type === 'learning') { notes = DATA.learningLogs || []; label = 'Learning Log'; }
  if (isLit) { notes = DATA.literatureNotes || []; label = 'Literature'; }
  if (isZ) { notes = DATA.zIndexNotes || []; label = 'Z-Note'; }

  // 1. SEARCH & SORT CONTROLS (Only for Z-Index)
  let controlsHtml = '';
  if (isZ) {
    if (zIndexSearchQuery) {
      notes = notes.filter(n => 
        (n.title || '').toLowerCase().includes(zIndexSearchQuery.toLowerCase()) || 
        (n.body || '').toLowerCase().includes(zIndexSearchQuery.toLowerCase())
      );
    }
    
    if (zIndexSortBy === 'newest') notes.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (zIndexSortBy === 'oldest') notes.sort((a, b) => new Date(a.date) - new Date(b.date));
    if (zIndexSortBy === 'alpha') notes.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    if (zIndexSortBy === 'linked') notes.sort((a, b) => (b.linkedNoteIds?.length || 0) - (a.linkedNoteIds?.length || 0));

        controlsHtml = `
      <div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
        <input type="text" id="z-search-input" placeholder="Search Z-Notes..." value="${zIndexSearchQuery}" 
               oninput="handleZSearch(this.value)" 
               style="flex: 1; padding: 0.5rem; border: 2px solid var(--border-main); background: var(--bg-input); color: var(--text-main);">
        <select onchange="zIndexSortBy = this.value; renderNotesTabContent();" 
                style="padding: 0.5rem; border: 2px solid var(--border-main); background: var(--bg-input);">
          <option value="newest" ${zIndexSortBy === 'newest' ? 'selected' : ''}>Newest</option>
          <option value="oldest" ${zIndexSortBy === 'oldest' ? 'selected' : ''}>Oldest</option>
          <option value="alpha" ${zIndexSortBy === 'alpha' ? 'selected' : ''}>A-Z</option>
          <option value="linked" ${zIndexSortBy === 'linked' ? 'selected' : ''}>Most Linked</option>
        </select>
      </div>
    `;
  }

  if (!notes.length) return controlsHtml + `<div class="notes-empty">No notes found.</div>`;

  // 2. COLOR CODED NOTES
  const renderCard = (n) => {
    let borderColor = 'var(--border-main)';
    if (type === 'z-index') {
      const noteType = n.noteType || 'idea';
      if (noteType === 'quote') borderColor = 'var(--accent-violet)';
      if (noteType === 'summary') borderColor = 'var(--accent-blue)';
    }

       return `
      <div class="note-card" onclick="openNoteView('${n.id}', '${type}')" style="border-left: 6px solid ${borderColor};">
        <div class="note-card-type">${label} · ${n.date}</div>
        <div class="note-card-title">${escapeHtml(n.title || 'Untitled')}</div>
        <div class="note-card-snippet">${escapeHtml((n.body || (n.quotes?.[0]?.text) || '').slice(0, 100))}...</div>
        
        <!-- ADD TAGS HERE -->
        ${(n.tags || []).length ? `<div style="margin-top: 0.5rem; display: flex; flex-wrap: wrap; gap: 0.25rem;">
          ${n.tags.map(t => `<span class="note-tag" style="font-size: 0.6rem; padding: 0.1rem 0.3rem; background: var(--bg-input); border: 1px solid var(--border-soft); border-radius: 4px;">#${escapeHtml(t)}</span>`).join('')}
        </div>` : ''}

        <div class="note-card-footer">
          <span>${n.source ? n.source.type : (n.author ? n.author : 'No source')}</span>
          <span>${n.linkedNoteIds?.length || 0} links</span>
        </div>
      </div>
    `;
  };

  return controlsHtml + `<div class="notes-grid">${notes.map(renderCard).join('')}</div>`;
}

// ═══════════════════════════════════════════════
// EDITOR & VIEWING LOGIC
// ═══════════════════════════════════════════════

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
    quotes: [] // NEW: For Literature Hub
  };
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
      
      <!-- LITERATURE HEADER -->
      ${isLit ? `
        <div class="note-field-row">
          <label class="note-field" style="flex: 2;"><span>Title</span><input type="text" id="note-edit-title" value="${escapeHtml(draft.title)}" placeholder="Title..."></label>
          <label class="note-field" style="flex: 1;"><span>Author</span><input type="text" id="note-edit-author" value="${escapeHtml(draft.author || '')}" placeholder="Author..."></label>
        </div>
        <div class="note-field-row">
          <label class="note-field"><span>Type</span>
            <select id="note-edit-mediatype">
              ${['book','research','video','poem','essay','podcast','article'].map(t => `<option value="${t}" ${draft.mediaType === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </label>
          <label class="note-field"><span>Status</span>
            <select id="note-edit-status">
              ${['tbr','reading','finished'].map(s => `<option value="${s}" ${draft.status === s ? 'selected' : ''}>${s.toUpperCase()}</option>`).join('')}
            </select>
          </label>
          <label class="note-field" style="flex: 2;"><span>Date</span><input type="date" id="note-edit-date" value="${draft.date}"></label>
        </div>
        <div class="note-field" style="margin-bottom: 1rem;">
          <span>Summary / Overview</span>
          <textarea id="note-edit-summary" rows="2" placeholder="Brief summary of the source...">${escapeHtml(draft.body || '')}</textarea>
        </div>
        
        <div style="border-top: 2px dashed var(--border-soft); margin: 1rem 0; padding-top: 1rem;">
          <h3 style="font-family: var(--font-pixel); margin-bottom: 1rem; display: flex; justify-content: space-between;">
            Quotes & Thoughts
            <button class="add-btn small" onclick="addQuoteToDraft()">+ Add Quote</button>
          </h3>
          <div id="quote-editor-list">
            ${(draft.quotes || []).map((q, i) => renderQuoteEditorBlock(q, i)).join('')}
          </div>
        </div>
      ` : `
        <!-- Z-INDEX EDITOR -->
        <div class="note-field-row">
          <label class="note-field" style="flex: 2;"><span>Title</span><input type="text" id="note-edit-title" value="${escapeHtml(draft.title)}"></label>
          <label class="note-field" style="flex: 1;">
            <span>Note Type</span>
            <select id="note-edit-notetype">
              <option value="idea" ${draft.noteType === 'idea' ? 'selected' : ''}>💡 Idea</option>
              <option value="quote" ${draft.noteType === 'quote' ? 'selected' : ''}>💬 Quote</option>
              <option value="summary" ${draft.noteType === 'summary' ? 'selected' : ''}>📝 Summary</option>
            </select>
          </label>
          <label class="note-field" style="flex: 1;"><span>Date</span><input type="date" id="note-edit-date" value="${draft.date}"></label>
        </div>
        <div class="note-field" style="flex: 1; display: flex; flex-direction: column; min-height: 200px; margin-bottom: 1rem;">
          <span>Body</span>
          <textarea id="note-edit-body" style="flex: 1;">${escapeHtml(draft.body || '')}</textarea>
        </div>
      `}
            <!-- NOTE STYLE PICKER -->
      <div class="note-field-row" style="background: rgba(0,0,0,0.03); padding: 0.5rem; border: 1px solid var(--border-soft); margin-bottom: 1rem;">
        <label class="note-field">
          <span>Paper Type</span>
          <select id="note-edit-paper">
            ${NOTE_PAPERS.map(p => `<option value="${p.id}" ${draft.paperStyle === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </label>
        <label class="note-field">
          <span>Ink Color</span>
          <select id="note-edit-ink">
            ${NOTE_INKS.map(i => `<option value="${i.id}" ${draft.inkColor === i.id ? 'selected' : ''}>${i.name}</option>`).join('')}
          </select>
        </label>
      </div>

      <!-- SHARED TAGS -->
      <div class="note-field">
        <span>Tags (comma separated)</span>
        <input type="text" id="note-edit-tags" value="${(draft.tags || []).join(', ')}">
      </div>
    </div>
  `;
}

function handleZSearch(val) {
  zIndexSearchQuery = val;
  renderNotesTabContent();
  // Restore focus so typing isn't interrupted
  const input = document.getElementById('z-search-input');
  if (input) {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
}

function renderQuoteEditorBlock(quote, index) {
  return `
    <div class="quote-editor-block" style="border: 2px solid var(--border-main); background: var(--bg-card); padding: 1rem; margin-bottom: 1rem; border-radius: 4px;">
      <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
        <strong style="color: var(--accent-violet);">Quote #${index + 1}</strong>
        <button class="remove-btn" onclick="removeQuoteFromDraft(${index})" style="height: 20px; width: 20px; line-height: 1;">X</button>
      </div>
      
      <label class="note-field" style="margin-bottom: 0.5rem;">
        <span>Quote Text</span>
        <textarea class="quote-text-input" data-index="${index}" rows="2" placeholder="The exact quote...">${escapeHtml(quote.text || '')}</textarea>
      </label>
      
      <div class="note-field-row" style="margin-bottom: 0.5rem;">
        <label class="note-field">
          <span>Page / Chapter</span>
          <input type="text" class="quote-page-input" data-index="${index}" value="${escapeHtml(quote.page || '')}" placeholder="e.g. pg 42">
        </label>
      </div>

      <label class="note-field">
        <span>My Thoughts (Markdown & [[Links]] supported)</span>
        <textarea class="quote-thought-input" data-index="${index}" rows="2" placeholder="Why did this stand out?">${escapeHtml(quote.thought || '')}</textarea>
      </label>
    </div>
  `;
}

function addQuoteToDraft() {
  if (!currentNoteDraft.quotes) currentNoteDraft.quotes = [];
  currentNoteDraft.quotes.push({ text: '', page: '', thought: '' });
  // Re-render just the editor section to avoid losing other inputs
  document.getElementById('quote-editor-list').innerHTML = currentNoteDraft.quotes.map((q, i) => renderQuoteEditorBlock(q, i)).join('');
}

function removeQuoteFromDraft(index) {
  currentNoteDraft.quotes.splice(index, 1);
  document.getElementById('quote-editor-list').innerHTML = currentNoteDraft.quotes.map((q, i) => renderQuoteEditorBlock(q, i)).join('');
}

function renderNoteViewMode(draft, type) {
  const isLit = type === 'literature';
  const backlinks = getBacklinks(draft.id, draft.title);
  
  // --- APPLY STYLES ---
  const paperClass = draft.paperStyle || 'ruled';
  const inkClass = draft.inkColor || 'ink-black';

  // Backlinks HTML
  const backlinksHtml = backlinks.length ? `
    <div style="margin-top: 2rem; border-top: 2px dashed var(--border-soft); padding-top: 1rem;">
      <h4 style="font-size: 0.8rem; text-transform: uppercase; color: var(--text-dim); margin-bottom: 0.5rem;">Mentioned In:</h4>
      ${backlinks.map(b => `<div style="font-size: 0.85rem;">↩ <a href="#" onclick="openNoteView('${b.id}', '${b.quotes ? 'literature' : 'z-index'}')" style="color: var(--accent-blue);">${escapeHtml(b.title)}</a></div>`).join('')}
    </div>
  ` : '';

  if (isLit) {
    // LITERATURE HUB VIEW
    return `
<div class="note-view-content custom-note-style ${paperClass} ${inkClass}">
        <h1 style="margin-bottom: 0.5rem;">${escapeHtml(draft.title)}</h1>
        <div style="font-size: 0.9rem; color: var(--text-dim); margin-bottom: 1rem; font-style: italic;">
          By ${escapeHtml(draft.author || 'Unknown')} · ${draft.mediaType?.toUpperCase()} · Status: ${draft.status?.toUpperCase()}
        </div>
        <div style="background: var(--bg-input); padding: 1rem; border: 2px solid var(--border-main); margin-bottom: 2rem;">
          ${marked.parse(draft.body || '*No summary yet.*')}
        </div>

        <h3 style="font-family: var(--font-pixel); border-bottom: 2px solid var(--accent-violet); padding-bottom: 0.5rem;">Quotes & Thoughts</h3>
        <div style="display: flex; flex-direction: column; gap: 1.5rem; margin-top: 1rem;">
          ${(draft.quotes || []).map(q => `
            <div style="border-left: 4px solid var(--accent-violet); padding-left: 1rem;">
              <div style="font-size: 1.1rem; font-style: italic; color: var(--paper-ink); margin-bottom: 0.5rem; font-family: Georgia, serif;">
                "${escapeHtml(q.text)}" ${q.page ? `<span style="font-size: 0.7rem; color: var(--text-dim);">(${q.page})</span>` : ''}
              </div>
              ${q.thought ? `<div class="note-view-body" style="font-size: 0.9rem; color: var(--text-dim);">${marked.parse(q.thought)}</div>` : ''}
            </div>
          `).join('')}
        </div>
        
        ${backlinksHtml}
      </div>
    `;
  } else {
    // Z-INDEX VIEW
    return `
<div class="note-view-content custom-note-style ${paperClass} ${inkClass}">
        <h1>${escapeHtml(draft.title)}</h1>
        <div style="font-size: 0.8rem; color: var(--text-dim); margin-bottom: 1rem;">
          ${draft.date} · ${(draft.noteType || 'idea').toUpperCase()}
        </div>
        <div class="note-view-body" style="font-size: 1rem; line-height: 1.8;">
          ${marked.parse(draft.body || '')}
        </div>
        ${backlinksHtml}
      </div>
    `;
  }
}

function closeNoteEditor() {
  const modal = document.getElementById('note-editor-modal');
  if (modal) modal.remove();
  currentNoteDraft = null;
  currentNoteMode = 'view';
}

function saveNoteDraft() {
  if (!isEditable() || !currentNoteDraft) return;
  const isLit = currentNoteType === 'literature';

  currentNoteDraft.title = document.getElementById('note-edit-title').value.trim() || 'Untitled';
  currentNoteDraft.date = document.getElementById('note-edit-date').value || localDateStr();
  const tagsRaw = document.getElementById('note-edit-tags').value;
  currentNoteDraft.tags = tagsRaw.split(',').map(t => t.trim()).filter(t => t);
  currentNoteDraft.paperStyle = document.getElementById('note-edit-paper').value;
  currentNoteDraft.inkColor = document.getElementById('note-edit-ink').value;

  if (isLit) {
    currentNoteDraft.author = document.getElementById('note-edit-author').value.trim();
    currentNoteDraft.mediaType = document.getElementById('note-edit-mediatype').value;
    currentNoteDraft.status = document.getElementById('note-edit-status').value;
    currentNoteDraft.body = document.getElementById('note-edit-summary').value;
    
    // Grab quotes from the DOM
    const quoteBlocks = document.querySelectorAll('.quote-editor-block');
    currentNoteDraft.quotes = Array.from(quoteBlocks).map(block => ({
      text: block.querySelector('.quote-text-input').value,
      page: block.querySelector('.quote-page-input').value,
      thought: block.querySelector('.quote-thought-input').value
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

function openNoteView(id, type) {
  let note = type === 'learning' ? DATA.learningLogs.find(n => n.id === id) 
           : type === 'literature' ? DATA.literatureNotes.find(n => n.id === id) 
           : DATA.zIndexNotes.find(n => n.id === id);
  if (!note) return;
  currentNoteDraft = JSON.parse(JSON.stringify(note));
  currentNoteType = type;
  currentNoteMode = 'view';
  renderNoteEditorModal();
}

// start a live study session (learning log) with timer and auto-save
function startLiveSession() {
  liveSessionSeconds = 0;
  liveSessionMethod = 'App';
  
  // Create a draft specifically for the live session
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

  // Take over the screen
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

      <!-- NEW 2-COLUMN LAYOUT -->
      <div class="live-session-columns">
        
        <!-- LEFT: THE NOTE -->
        <div class="live-session-col-left">
          <div class="live-session-editor">
            <textarea id="live-session-body" placeholder="Start typing your thoughts, what you're learning, or use [[ to link a note..."></textarea>
            <div id="live-session-preview" class="live-preview"></div>
          </div>
        </div>

        <!-- RIGHT: THE TRACKER -->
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
              <label style="display: flex; justify-content: space-between; align-items: center;">
                Energy (1-10): 
                <input type="number" id="live-energy" min="1" max="10" style="width: 60px;">
              </label>
              <label style="display: flex; justify-content: space-between; align-items: center;">
                Stress (1-10): 
                <input type="number" id="live-stress" min="1" max="10" style="width: 60px;">
              </label>
              <label style="display: flex; justify-content: space-between; align-items: center;">
                Motivation (1-5): 
                <input type="number" id="live-motivation" min="1" max="5" style="width: 60px;">
              </label>
              <label style="display: flex; justify-content: space-between; align-items: center;">
                Headache (1-10): 
                <input type="number" id="live-headache" min="0" max="10" style="width: 60px;">
              </label>
            </div>
          </div>
        </div>

      </div>

      <div class="live-session-footer">
        <button class="save-btn" onclick="endLiveSession()">End Session & Save</button>
      </div>
    </div>
  `;

  // Start the timer
  clearInterval(liveSessionInterval);
  liveSessionInterval = setInterval(() => {
    liveSessionSeconds++;
    document.getElementById('live-timer').textContent = formatTime(liveSessionSeconds);
  }, 1000);

  // Handle Markdown preview + Note Linking
  const textarea = document.getElementById('live-session-body');
  textarea.addEventListener('input', (e) => {
    const val = e.target.value;
    // Basic Markdown Preview
    if (typeof marked !== 'undefined') {
      document.getElementById('live-session-preview').innerHTML = marked.parse(val);
    }
    
    // Check for [[ linking
    const match = val.match(/\[\[([^\]]+)$/); // Match an unclosed [[
    if (match) {
      showLinkSearch(match[1], textarea);
    } else {
      hideLinkSearch();
    }
  });
}
function toggleCustomMethodInput(val) {
  const customInput = document.getElementById('live-custom-method');
  if (customInput) {
    if (val === 'Other') {
      customInput.style.display = 'block';
      customInput.focus();
    } else {
      customInput.style.display = 'none';
      customInput.value = ''; // Clear it if they switch away
    }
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
  renderNotesPage(); // Reset to normal view
}

function endLiveSession() {
  clearInterval(liveSessionInterval);
  
  const title = document.getElementById('live-session-title').value.trim();
  const body = document.getElementById('live-session-body').value;
  const lang = document.getElementById('live-lang').value;
  
  // Grab the method, checking for custom input
  let method = document.getElementById('live-method').value;
  if (method === 'Other') {
    const customText = document.getElementById('live-custom-method').value.trim();
    if (customText) {
      method = customText; // Override "Other" with the custom text
    }
  }
  
  if (!title) {
    alert('Please enter a title for this session.');
    return;
  }

  // Fill in the draft
  currentNoteDraft.title = title;
  currentNoteDraft.body = body;
  currentNoteDraft.date = localDateStr(); // Use today's date
  currentNoteDraft.tags = [lang, method.toLowerCase()];
  
  currentNoteDraft.sessionStats = {
    time: Math.round(liveSessionSeconds / 60), // Save in minutes
    method: method,
    language: lang
  };

  // Save to Learning Logs
  DATA.learningLogs.push(currentNoteDraft);

  // Push to Daily Log sessions
  const today = currentNoteDraft.date;
  let log = DATA.dailyLogs.find(l => l.date === today);
  if (!log) {
    log = {
      date: today, day: daysBetween(DATA.metadata.experimentStartDate, today) + 1,
      sessions: [], mediaConsumed: [], physiological: {}, koreanOutput: {}, otherLanguagesWords: [], labNote: ''
    };
    DATA.dailyLogs.push(log);
  }
    // Merge Live Tracker inputs into the daily log's physiological data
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

    // Auto-save any words left in the input boxes
  if (typeof saveLiveSessionWords === 'function') {
    saveLiveSessionWords();
  }

  saveData(DATA);
  recalculateAll();
  
  // Reset and show the Library
  currentNoteDraft = null;
  setNotesTab('learning');
}

function saveLiveSessionWords() {
  const langSlug = document.getElementById('live-lang').value;
  const wordsText = document.getElementById('live-words-list').value;
  const meaningsText = document.getElementById('live-words-meanings').value;

  if (!wordsText.trim()) return; // Nothing to save

  const words = parseWordList(wordsText);
  const meanings = parseWordList(meaningsText);
  const today = localDateStr();
  let addedCount = 0;

  words.forEach((w, i) => {
    const meaning = meanings[i] || '';
    const existing = DATA.vocabulary.find(v =>
      v.language === langSlug && v.word.toLowerCase() === w.toLowerCase()
    );

    if (existing) {
      existing.waters = (existing.waters || 0) + 1;
      existing.lastWatered = today;
      updateWordStage(existing);
      if (!existing.meaning && meaning) existing.meaning = meaning;
    } else {
      const pos = findAutoPosition(langSlug);
      DATA.vocabulary.push({
        id: generateUUID(),
        word: w,
        meaning: meaning,
        language: langSlug,
        dateAdded: today,
        waters: 1,
        lastWatered: today,
        stage: 'sprout',
        parentId: null,
        childIds: [],
        connections: [],
        favorite: false,
        notes: '',
        backlog: false,
        plantType: 'flowering',
        gardenX: pos.x,
        gardenY: pos.y
      });
      addedCount++;
    }
  });

  saveData(DATA);
  
  // Clear inputs so you can add more
  document.getElementById('live-words-list').value = '';
  document.getElementById('live-words-meanings').value = '';
  
  // Quick toast notification (reusing the palace toast!)
  if (typeof showPalaceToast === 'function') {
    showPalaceToast(`Added ${addedCount} new words to Garden`);
  } else {
    alert(`Added ${addedCount} new words to Garden`);
  }
}

function deleteCurrentNote() {
  if (!confirm('Delete this note permanently?')) return;
  
  let targetArray;
  if (currentNoteType === 'learning') targetArray = DATA.learningLogs;
  else if (currentNoteType === 'literature') targetArray = DATA.literatureNotes;
  else targetArray = DATA.zIndexNotes;

  DATA[targetArray === DATA.learningLogs ? 'learningLogs' : targetArray === DATA.literatureNotes ? 'literatureNotes' : 'zIndexNotes'] = 
    targetArray.filter(n => n.id !== currentNoteDraft.id);
    
  saveData(DATA);
  closeNoteEditor();
  renderNotesPage();
}