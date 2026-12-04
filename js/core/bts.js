/* ============================================
   BACK-TRANSLATION STUDIO (BTS) - FINAL FIX
   ============================================ */

let btsCurrentSession = null;
let btsInputMode = 'typing'; 

function renderBTS(targetId = 'vocab-content') {
  const container = document.getElementById(targetId);
  if (!container) return;

  if (btsCurrentSession) {
    renderBTSStudio(container);
  } else {
    renderBTSHub(container);
  }
}

// ═══ THE HUB ═══
function renderBTSHub(container) {
  const sessions = DATA.btSessions || [];
  const groupedByTitle = {};
  
  sessions.forEach(s => {
    const key = s.title || 'Untitled Text';
    if (!groupedByTitle[key]) groupedByTitle[key] = [];
    groupedByTitle[key].push(s);
  });

  const cards = Object.keys(groupedByTitle).map(title => {
    const attempts = groupedByTitle[title];
    const latest = attempts[attempts.length - 1]; 
    
    return `
      <div class="bts-session-card" onclick="openBTSHistoryModal('${title.replace(/'/g, "\\'")}')">
        <div class="bts-card-header">
          <span>${latest.sourceType ? latest.sourceType.toUpperCase() : 'TEXT'} ${latest.author ? '· '+latest.author : ''}</span>
          <span style="color: ${latest.accuracy >= 80 ? 'var(--success)' : 'var(--warning)'}">${latest.accuracy}% Acc</span>
        </div>
        <div class="bts-card-title" style="font-weight: bold; font-size: 1.1rem; margin-bottom: 0.5rem;">${escapeHtml(title)}</div>
        <div style="font-size: 0.8rem; color: var(--text-dim);">Attempts: ${attempts.length}</div>
        ${latest.sourceLink ? `<a href="${latest.sourceLink}" target="_blank" class="bts-link-pill" onclick="event.stopPropagation()">🔗 Source</a>` : ''}
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="bts-container">
      <div class="bts-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
        <h2>Back-Translation Studio</h2>
        <div style="display: flex; gap: 1rem; align-items: center;">
          <button class="add-btn small" onclick="document.getElementById('bts-memo').classList.toggle('hidden')">📌 How it Works</button>
          <button class="save-btn" onclick="openBTSSetupModal()">+ New Session</button>
        </div>
      </div>

      <div id="bts-memo" class="bts-memo-pad hidden" style="position: fixed; top: 100px; right: 50px; z-index: 1000; width: 300px;">
        <div class="bts-memo-pin">📌</div>
        <h3>How it Works</h3>
        <ul class="bts-memo-list">
          <li><strong>1. Pick a text:</strong> Paste a Korean poem, song, or excerpt.</li>
          <li><strong>2. Get the prompt:</strong> We translate it to literal English.</li>
          <li><strong>3. Translate back:</strong> Type or use the Word Bank to rebuild the Korean.</li>
          <li><strong>4. Check & Water:</strong> Compare your version, get a score, and water your plants!</li>
        </ul>
        <button class="cancel-btn small" style="width: 100%; margin-top: 1rem;" onclick="document.getElementById('bts-memo').classList.add('hidden')">Close</button>
      </div>

      <div class="bts-session-grid">
        ${cards || `<div class="lang-empty">No sessions yet. Start your first translation!</div>`}
      </div>
    </div>
  `;
}

// ═══ HISTORY MODAL ═══
function openBTSHistoryModal(title) {
  const sessions = (DATA.btSessions || [])
    .map((session, index) => ({ session, index }))
    .filter(item => item.session.title === title);
  if (!sessions.length) return;
  const latest = sessions[sessions.length - 1].session;

  const accuracyHtml = renderBTSAccuracyText(latest.originalText || '', latest.userTranslation || '');

  const modalHtml = `
    <div class="modal-overlay" id="bts-history-modal">
      <div class="modal-box" style="max-width: 800px; max-height: 90vh; overflow-y: auto;">
        <div class="modal-header">
          <h2>${escapeHtml(title)}</h2>
          <button class="remove-btn" onclick="document.getElementById('bts-history-modal').remove()">X</button>
        </div>
        <div class="modal-body">
          ${latest.sourceLink ? `<div style="margin-bottom: 1rem;"><a href="${latest.sourceLink}" target="_blank" class="bts-link-pill">🔗 View Source</a></div>` : ''}
          
          <div style="display: flex; gap: 2rem; margin-bottom: 1rem;">
            <div><strong>Latest Accuracy:</strong> <span style="color: var(--accent-ink); font-size: 1.2rem;">${latest.accuracy}%</span></div>
            <div><strong>Time:</strong> ${latest.durationMinutes || 0} mins</div>
          </div>

          <div style="background: var(--bg-input); padding: 1rem; border: 2px solid var(--border-main); margin-bottom: 1rem;">
            <p style="font-size: 0.8rem; color: var(--text-dim); margin-bottom: 0.5rem;">Back-translation (Latest Attempt):</p>
            <p class="bts-accuracy-text">${accuracyHtml}</p>
            <div class="bts-accuracy-legend">
              <span><i class="bts-accuracy-correct"></i>Right word, right spot</span>
              <span><i class="bts-accuracy-misplaced"></i>Right word, wrong spot</span>
              <span><i class="bts-accuracy-incorrect"></i>Wrong word</span>
            </div>
          </div>

          <div style="display: flex; gap: 1rem; border-top: 2px dashed var(--border-main); padding-top: 1rem;">
            <button class="save-btn" onclick="retranslateBTS('${title.replace(/'/g, "\\'")}')">Retranslate Text</button>
          </div>

          <div style="margin-top: 1.5rem;">
            <button class="cancel-btn small" onclick="document.getElementById('bts-history-details').classList.toggle('hidden')">Toggle Past Attempts (${sessions.length})</button>
            <div id="bts-history-details" class="hidden" style="margin-top: 1rem; font-size: 0.8rem;">
              ${sessions.map(({ session, index }, i) => `
                <div class="bts-history-attempt">
                  <span>Attempt ${i + 1} · ${escapeHtml(session.date || 'Unknown date')} · ${Number(session.accuracy) || 0}%</span>
                  <button class="remove-btn small" title="Delete this attempt" aria-label="Delete attempt ${i + 1}" onclick="deleteBTSSession(${index})">Delete</button>
                </div>
              `).join('')}
            </div>
          </div>
          ${latest.scratchpadNotes ? `
            <section class="bts-summary-text bts-history-notes">
              <h3>Scratchpad notes</h3>
              <p>${escapeHtml(latest.scratchpadNotes).replace(/\r?\n/g, '<br>')}</p>
            </section>
          ` : ''}
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function deleteBTSSession(index) {
  const session = DATA.btSessions?.[index];
  if (!session) return;
  if (!confirm(`Delete the attempt "${session.title || 'Untitled'}" from ${session.date || 'an unknown date'}? This cannot be undone.`)) return;

  const title = session.title;
  DATA.btSessions.splice(index, 1);
  saveData(DATA);
  document.getElementById('bts-history-modal')?.remove();
  renderBTS();
  if (DATA.btSessions.some(item => item.title === title)) openBTSHistoryModal(title);
}

function retranslateBTS(title) {
  const sessions = DATA.btSessions.filter(s => s.title === title);
  const latest = sessions[sessions.length - 1];
  document.getElementById('bts-history-modal').remove();
  
  btsCurrentSession = {
    id: 'bts-' + Date.now(),
    date: localDateStr(),
    title: latest.title,
    author: latest.author,
    originalText: latest.originalText,
    sourceType: latest.sourceType,
    sourceLink: latest.sourceLink,
    machineTranslation: latest.machineTranslation,
    translatedLines: latest.translatedLines,
    lines: latest.originalText.split(/\r?\n/).map(l => l.trim()).filter(Boolean),
    scratchpadNotes: '',
    scratchpadOpen: false,
    currentLineIndex: 0,
    userTranslations: {},
    accuracy: 0,
    inputMode: btsInputMode,
    startTime: Date.now()
  };
  renderBTS();
}

// ═══ SETUP MODAL ═══
function openBTSSetupModal() {
  const modalHtml = `
    <div class="modal-overlay" id="bts-setup-modal">
      <div class="modal-box" style="max-width: 700px;">
        <div class="modal-header">
          <h2>New Translation Session</h2>
          <button class="remove-btn" onclick="document.getElementById('bts-setup-modal').remove()">X</button>
        </div>
        <div class="modal-body">
          <div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
            <label class="note-field" style="flex: 1;"><span>Title</span><input type="text" id="bts-title" placeholder="e.g. Snowy Night"></label>
            <label class="note-field" style="flex: 1;"><span>Author (optional)</span><input type="text" id="bts-author" placeholder="e.g. Kim Sowol"></label>
          </div>
          <label class="note-field">
            <span>Original Korean Text</span>
            <textarea id="bts-original-text" rows="6" placeholder="Paste the Korean text here. Use Enter for line breaks..."></textarea>
          </label>
          <div style="display: flex; gap: 1rem; margin-top: 1rem;">
            <label class="note-field" style="flex: 1;">
              <span>Source Type</span>
              <select id="bts-source-type"><option>Poem</option><option>Song</option><option>Excerpt</option><option>Other</option></select>
            </label>
            <label class="note-field" style="flex: 1;">
              <span>Input Mode</span>
              <select id="bts-input-mode" onchange="btsInputMode = this.value">
                <option value="typing">Typing Mode</option>
                <option value="wordbank">Word Bank Mode</option>
              </select>
            </label>
          </div>
          <label class="note-field" style="margin-top: 1rem;">
            <span>Source Link (optional)</span>
            <input type="url" id="bts-source-link" placeholder="https://...">
          </label>
        </div>
        <div class="modal-footer">
          <button class="save-btn" id="bts-fetch-btn" onclick="fetchBTSTranslation()">Fetch Translation & Start</button>
          <button class="cancel-btn" onclick="document.getElementById('bts-setup-modal').remove()">Cancel</button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

// MyMemory accepts short requests; keep long source lines in smaller chunks.
function splitBTSApiChunks(text, maxLength = 450) {
  const chars = Array.from(text.trim());
  const chunks = [];

  while (chars.length) {
    let end = Math.min(maxLength, chars.length);
    if (end < chars.length) {
      const boundary = chars.lastIndexOf(' ', end);
      if (boundary > 0) end = boundary;
    }
    const chunk = chars.splice(0, end).join('').trim();
    if (chunk) chunks.push(chunk);
    while (chars[0] === ' ') chars.shift();
  }

  return chunks;
}

async function translateBTSLine(text) {
  const params = new URLSearchParams({ q: text, langpair: 'ko|en' });
  const response = await fetch(`https://api.mymemory.translated.net/get?${params}`);
  if (!response.ok) throw new Error(`MyMemory returned HTTP ${response.status}`);

  const data = await response.json();
  const translated = data.responseData?.translatedText?.trim();
  if (Number(data.responseStatus) !== 200 || !translated || /MYMEMORY WARNING/i.test(translated)) {
    throw new Error(data.responseDetails || 'MyMemory did not return a translation.');
  }
  return translated;
}

// ═══ FETCH API ═══
async function fetchBTSTranslation() {
  const text = document.getElementById('bts-original-text').value.trim();
  const type = document.getElementById('bts-source-type').value;
  const title = document.getElementById('bts-title').value.trim();
  const author = document.getElementById('bts-author').value.trim();
  const link = document.getElementById('bts-source-link').value.trim();
  const btn = document.getElementById('bts-fetch-btn');

  if (!text) { alert("Please paste some text."); return; }
  btn.textContent = "Fetching...";
  btn.disabled = true;

  try {
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const translatedLines = [];

    // Keep source and translated lines aligned for the line-by-line exercise.
    for (const line of lines) {
      const chunks = splitBTSApiChunks(line);
      const translatedChunks = [];
      for (const chunk of chunks) {
        translatedChunks.push(await translateBTSLine(chunk));
      }
      translatedLines.push(translatedChunks.join(' '));
    }

    btsCurrentSession = {
      id: 'bts-' + Date.now(),
      date: localDateStr(),
      title: title || 'Untitled',
      author: author,
      sourceLink: link,
      originalText: text,
      sourceType: type,
      machineTranslation: translatedLines.join('\n'),
      translatedLines,
      lines: lines,
      scratchpadNotes: '',
      scratchpadOpen: false,
      currentLineIndex: 0,
      userTranslations: {}, 
      accuracy: 0,
      inputMode: btsInputMode,
      startTime: Date.now()
    };

    document.getElementById('bts-setup-modal').remove();
    renderBTS();

  } catch (err) {
    alert(`Translation failed: ${err.message || 'Check your connection and try again.'}`);
    btn.textContent = "Fetch Translation & Start";
    btn.disabled = false;
  }
}

// ═══ STUDIO UI ═══
function renderBTSStudio(container) {
  const s = btsCurrentSession;
  if (!s.lines) s.lines = s.originalText.split('\n').filter(l => l.trim());
  
  const currentLine = s.lines[s.currentLineIndex];
  const promptLines = Array.isArray(s.translatedLines) && s.translatedLines.length === s.lines.length
    ? s.translatedLines
    : s.lines;
  const currentPrompt = promptLines[s.currentLineIndex] || currentLine;
  
  // Shuffle Word Bank
  const wordBank = getBTSWordList(s.originalText).map(word => {
    const gardenWord = findBTSGardenWord(word);
    return { word, id: gardenWord ? gardenWord.id : null, isKnown: !!gardenWord };
  });
  if (typeof shuffle === 'function') shuffle(wordBank);

  container.innerHTML = `
    <div class="bts-studio-layout">
      <div class="bts-canvas">
        <div class="bts-canvas-header">
          <h3 style="font-family: var(--font-pixel);">${escapeHtml(s.title)}</h3>
          <div style="display: flex; gap: 1rem;">
            <button class="add-btn small" onclick="toggleScratchpad()">📝 Scratchpad</button>
            <button class="cancel-btn small" onclick="exitBTSSession()">Exit</button>
          </div>
        </div>

        <div id="bts-scratchpad" style="display: ${s.scratchpadOpen ? 'block' : 'none'}; margin-bottom: 1rem;">
          <textarea placeholder="Jot down fragments..." oninput="saveBTSScratchpad(this.value)" style="width: 100%; height: 80px; background: #fff9c4; border: 2px solid #fbc02d; padding: 0.5rem;">${escapeHtml(s.scratchpadNotes || '')}</textarea>
        </div>

        <div style="opacity: 0.4; font-size: 0.9rem; margin-bottom: 1rem; font-style: italic;">
          ${s.lines.slice(0, s.currentLineIndex).map(l => `<div>${escapeHtml(l)}</div>`).join('')}
        </div>

        <div class="bts-prompt-box">
          <p style="font-size: 0.8rem; color: var(--warning); text-transform: uppercase; margin-bottom: 0.5rem;">Translate this English line back into Korean:</p>
          <p><strong>${escapeHtml(currentPrompt)}</strong></p>
        </div>

        ${btsInputMode === 'typing' ? `
          <div class="bts-input-area">
            <textarea id="bts-user-input" placeholder="Type your translation..." rows="3">${escapeHtml(s.userTranslations[s.currentLineIndex] || '')}</textarea>
          </div>
        ` : `
          <div class="bts-input-area" style="background: var(--paper-bg); border: 2px solid var(--border-main); min-height: 100px; padding: 1rem; display: flex; flex-wrap: wrap; gap: 0.5rem;" id="bts-bank-canvas">
            ${(s.userTranslations[s.currentLineIndex] || '').split(' ').filter(w=>w).map((w, index) => `<span class="bts-word-pill bts-answer-word" draggable="true" data-answer-index="${index}">${escapeHtml(w)}</span>`).join('')}
          </div>
        `}

        <div style="display: flex; justify-content: space-between; margin-top: 1rem;">
          <button class="add-btn" onclick="prevBTSLine()" ${s.currentLineIndex === 0 ? 'disabled' : ''}>← Prev Line</button>
          <button class="save-btn" onclick="checkBTSLine()">Check Line & Next</button>
        </div>
      </div>

      <div class="bts-toolkit">
        <h3>Word Bank</h3>
        <div class="bts-word-list" id="bts-word-bank">
          ${wordBank.map((w, index) => `<span class="bts-word-pill bts-bank-word ${w.isKnown ? '' : 'bts-word-unfamiliar'}" draggable="true" data-bank-index="${index}" title="Click or drag into your answer">${escapeHtml(w.word)}</span>`).join('')}
        </div>
      </div>
    </div>
  `;

  setupBTSWordBank(wordBank);
}

function getBTSWordList(text) {
  return [...new Set(text.split(/[\s,.:;!?…·()[\]{}"“”‘’「」『』]+/).filter(Boolean))];
}

function findBTSGardenWord(word) {
  const normalized = word.trim().toLocaleLowerCase();
  return (DATA.vocabulary || []).find(item =>
    (item.language || '').toLowerCase() === 'korean' && (
      item.word.trim().toLocaleLowerCase() === normalized ||
      (item.forms || []).some(form => form.text?.trim().toLocaleLowerCase() === normalized)
    )
  );
}

function setupBTSWordBank(wordBank) {
  const bank = document.getElementById('bts-word-bank');
  const canvas = document.getElementById('bts-bank-canvas');
  if (!bank || !canvas) return;

  bank.querySelectorAll('[data-bank-index]').forEach(pill => {
    const word = wordBank[Number(pill.dataset.bankIndex)]?.word;
    pill.addEventListener('click', () => insertBTSWord(word, pill));
    pill.addEventListener('dragstart', event => {
      event.dataTransfer.setData('text/plain', word);
      event.dataTransfer.effectAllowed = 'copy';
    });
  });

  canvas.addEventListener('dragover', event => event.preventDefault());
  canvas.addEventListener('drop', event => {
    event.preventDefault();
    const answerWord = event.target.closest('[data-answer-index]');
    const sourceIndex = event.dataTransfer.getData('application/x-bts-answer-index');
    if (sourceIndex !== '') {
      moveBTSAnswerWord(Number(sourceIndex), answerWord ? Number(answerWord.dataset.answerIndex) : null);
      return;
    }
    const word = event.dataTransfer.getData('text/plain');
    if (word) insertBTSWord(word, bank.querySelector(`[data-bank-index="${wordBank.findIndex(item => item.word === word)}"]`));
  });

  canvas.querySelectorAll('[data-answer-index]').forEach(pill => {
    pill.addEventListener('dragstart', event => {
      event.dataTransfer.setData('application/x-bts-answer-index', pill.dataset.answerIndex);
      event.dataTransfer.effectAllowed = 'move';
    });
    pill.addEventListener('dragover', event => event.preventDefault());
    pill.addEventListener('drop', event => event.preventDefault());
  });
}

function moveBTSAnswerWord(fromIndex, toIndex) {
  const canvas = document.getElementById('bts-bank-canvas');
  if (!canvas || fromIndex === toIndex) return;
  const words = Array.from(canvas.querySelectorAll('.bts-answer-word'));
  const moved = words[fromIndex];
  if (!moved) return;
  if (toIndex === null || !words[toIndex]) canvas.appendChild(moved);
  else canvas.insertBefore(moved, fromIndex < toIndex ? words[toIndex].nextSibling : words[toIndex]);
  syncBTSAnswerWords(canvas);
}

function syncBTSAnswerWords(canvas) {
  const words = Array.from(canvas.querySelectorAll('.bts-answer-word'));
  btsCurrentSession.userTranslations[btsCurrentSession.currentLineIndex] = words.map(word => word.textContent).join(' ');
  words.forEach((word, index) => { word.dataset.answerIndex = index; });
}

function toggleScratchpad() {
  const el = document.getElementById('bts-scratchpad');
  btsCurrentSession.scratchpadOpen = el.style.display === 'none';
  el.style.display = btsCurrentSession.scratchpadOpen ? 'block' : 'none';
}

function saveBTSScratchpad(notes) {
  if (btsCurrentSession) btsCurrentSession.scratchpadNotes = notes;
}

function prevBTSLine() {
  if (btsCurrentSession.currentLineIndex > 0) {
    btsCurrentSession.currentLineIndex--;
    renderBTSStudio(document.getElementById('vocab-content'));
  }
}

function insertBTSWord(word, el) {
  const s = btsCurrentSession;
  s.userTranslations[s.currentLineIndex] = (s.userTranslations[s.currentLineIndex] || '') + word + ' ';
  
  const canvas = document.getElementById('bts-bank-canvas');
  if (canvas) {
    const span = document.createElement('span');
    span.className = 'bts-word-pill bts-answer-word';
    span.textContent = word;
    span.draggable = true;
    span.dataset.answerIndex = canvas.querySelectorAll('.bts-answer-word').length;
    span.addEventListener('dragstart', event => {
      event.dataTransfer.setData('application/x-bts-answer-index', span.dataset.answerIndex);
      event.dataTransfer.effectAllowed = 'move';
    });
    span.addEventListener('dragover', event => event.preventDefault());
    span.addEventListener('drop', event => event.preventDefault());
    canvas.appendChild(span);
  }
  if (el) el.style.display = 'none';
}

function checkBTSLine() {
  const s = btsCurrentSession;
  let userText = btsInputMode === 'typing' ? document.getElementById('bts-user-input').value.trim() : Array.from(document.getElementById('bts-bank-canvas').querySelectorAll('.bts-word-pill')).map(el => el.textContent).join(' ');

  if (!userText) { alert("Please translate the line first."); return; }
  s.userTranslations[s.currentLineIndex] = userText;
  s.currentLineIndex++;

  if (s.currentLineIndex >= s.lines.length) finishBTSSession();
  else renderBTSStudio(document.getElementById('vocab-content'));
}

// ═══ FINISH MODAL (Replaces Alert) ═══
function finishBTSSession() {
  const s = btsCurrentSession;
  const fullUserText = s.lines.map((line, index) => s.userTranslations[index] || '').join('\n');
  
  const dist = levenshtein(s.originalText, fullUserText);
  const maxLen = Math.max(s.originalText.length, fullUserText.length);
  s.accuracy = Math.max(0, Math.round((1 - (dist / maxLen)) * 100));
  s.userTranslation = fullUserText; 
  s.durationMinutes = Math.round((Date.now() - s.startTime) / 60000) || 1;
  s.newWords = getBTSWordList(s.originalText)
    .filter(word => !findBTSGardenWord(word));
  s.gardenAddedWords = [];
  const accuracyHtml = renderBTSAccuracyText(s.originalText, fullUserText);

  const modalHtml = `
    <div class="modal-overlay" id="bts-summary-modal">
      <div class="modal-box" style="max-width: 600px;">
        <div class="modal-header">
          <h2>Session Complete</h2>
        </div>
        <div class="modal-body">
          <h3 style="text-align: center; font-size: 2rem; color: var(--accent-ink); margin-bottom: 1rem;">${s.accuracy}% Accuracy</h3>

          <section class="bts-summary-text">
            <h3>Original Korean</h3>
            <p>${escapeHtml(s.originalText).replace(/\r?\n/g, '<br>')}</p>
          </section>
          
          <div style="background: var(--bg-input); padding: 1rem; border: 2px solid var(--border-main); margin-bottom: 1rem;">
            <p style="margin-bottom: 0.5rem; font-size: 0.8rem; color: var(--text-dim);">Your back-translation:</p>
            <p class="bts-accuracy-text">${accuracyHtml}</p>
          </div>
          <div class="bts-accuracy-legend">
            <span><i class="bts-accuracy-correct"></i>Right word, right spot</span>
            <span><i class="bts-accuracy-misplaced"></i>Right word, wrong spot</span>
            <span><i class="bts-accuracy-incorrect"></i>Wrong word</span>
          </div>

          ${s.scratchpadNotes ? `
            <section class="bts-summary-text bts-summary-notes">
              <h3>Scratchpad notes</h3>
              <p>${escapeHtml(s.scratchpadNotes).replace(/\r?\n/g, '<br>')}</p>
            </section>
          ` : ''}

          <section class="bts-summary-vocabulary">
            <div class="bts-summary-vocabulary-header">
              <h3>New words</h3>
              <button class="add-btn small" onclick="addAllBTSWordsToGarden()" ${s.newWords.length ? '' : 'disabled'}>Add all words</button>
            </div>
            <div id="bts-summary-word-list"></div>
          </section>

          <section class="bts-summary-text bts-summary-translation">
            <h3>English machine translation</h3>
            <p>${escapeHtml(s.machineTranslation || '').replace(/\r?\n/g, '<br>')}</p>
          </section>

          <div style="display: flex; gap: 1rem;">
            <button class="save-btn" onclick="saveBTSSession()" style="flex: 1;">Save & Water Plants</button>
            <button class="cancel-btn" onclick="document.getElementById('bts-summary-modal').remove()" style="flex: 1;">Discard</button>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHtml);
  renderBTSSummaryWordList();
}

function renderBTSAccuracyText(originalText, userText) {
  const originalWords = originalText.split(/\s+/).filter(Boolean);
  let wordIndex = 0;
  return userText.split(/(\s+)/).map(token => {
    if (!token.trim()) return token.replace(/\r?\n/g, '<br>');
    const expectedWord = originalWords[wordIndex];
    const className = token === expectedWord
      ? 'bts-accuracy-correct'
      : originalWords.includes(token) ? 'bts-accuracy-misplaced' : 'bts-accuracy-incorrect';
    wordIndex++;
    return `<span class="${className}">${escapeHtml(token)}</span>`;
  }).join('');
}

function renderBTSSummaryWordList() {
  const list = document.getElementById('bts-summary-word-list');
  if (!list || !btsCurrentSession) return;
  const session = btsCurrentSession;
  if (!session.newWords.length) {
    list.innerHTML = '<p class="bts-summary-empty">All words from this text are already in your garden.</p>';
    return;
  }

  list.innerHTML = session.newWords.map((word, index) => {
    const added = session.gardenAddedWords.includes(word);
    const exists = !!findBTSGardenWord(word);
    const status = added ? 'Added to garden' : exists ? 'Already in garden' : '';
    return `<div class="bts-summary-word-row">
      <span>${escapeHtml(word)}</span>
      ${status
        ? `<span class="bts-summary-word-status">${status}</span>`
        : `<button class="bts-add-word-btn" title="Add ${escapeHtml(word)} to garden" aria-label="Add ${escapeHtml(word)} to garden" onclick="addBTSWordToGarden(${index})">+</button>`}
    </div>`;
  }).join('');

  const addAllButton = document.querySelector('#bts-summary-modal .bts-summary-vocabulary-header button');
  if (addAllButton) addAllButton.disabled = session.newWords.every(word => session.gardenAddedWords.includes(word) || findBTSGardenWord(word));
}

function addBTSWordToGarden(index) {
  const session = btsCurrentSession;
  if (!session || !isEditable()) return;
  const word = session.newWords[index];
  if (!word) return;
  if (!findBTSGardenWord(word)) addWordsToGarden('korean', word, '', localDateStr(), false);
  if (!session.gardenAddedWords.includes(word)) session.gardenAddedWords.push(word);
  renderBTSSummaryWordList();
}

function addAllBTSWordsToGarden() {
  const session = btsCurrentSession;
  if (!session || !isEditable()) return;
  const wordsToAdd = session.newWords.filter(word => !findBTSGardenWord(word));
  if (wordsToAdd.length) addWordsToGarden('korean', wordsToAdd.join(','), '', localDateStr(), false);
  session.newWords.forEach(word => {
    if (!session.gardenAddedWords.includes(word)) session.gardenAddedWords.push(word);
  });
  renderBTSSummaryWordList();
}

function saveBTSSession() {
  const s = btsCurrentSession;
  
  // Water the plants
  let waterCount = 0;
  s.originalText.split(/[\s,.\?!]+/).forEach(w => {
    const gw = DATA.vocabulary.find(v => v.word === w);
    if (gw) {
      gw.waters = (gw.waters || 0) + 1;
      updateWordStage(gw);
      waterCount++;
    }
  });

  if (!DATA.btSessions) DATA.btSessions = [];
  DATA.btSessions.push({...s});
  saveData(DATA);

  document.getElementById('bts-summary-modal').remove();
  btsCurrentSession = null;
  renderBTS();
  
  // Show a subtle toast instead of an alert
  if (typeof showPalaceToast === 'function') {
    showPalaceToast(`Session Saved! Watered ${waterCount} plants.`);
  }
}

function exitBTSSession() {
  if(confirm("Exit? Progress will be lost.")) {
    btsCurrentSession = null;
    renderBTS();
  }
}