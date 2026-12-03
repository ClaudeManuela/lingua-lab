/* ============================================
   BACK-TRANSLATION STUDIO (BTS) - LOGIC
   ============================================ */

let btsCurrentSession = null;
let btsInputMode = 'typing'; // 'typing' or 'wordbank'

// ═══ THE HUB (Entry Point) ═══
function renderBTS(targetId = 'vocab-content') {
  const container = document.getElementById(targetId);
  if (!container) return;

  if (btsCurrentSession) {
    renderBTSStudio(container);
  } else {
    renderBTSHub(container);
  }
}
// Add this missing function at the top of your file
function loadBTSSession(id) {
  const session = DATA.btSessions.find(s => s.id === id);
  if (session) {
    // For now, just show a summary. We could load it into the studio to re-do it.
    alert(`Reviewing Session (${session.date})\n\nOriginal: ${session.originalText}\nYour Translation: ${session.userTranslation}\nAccuracy: ${session.accuracy}%`);
  }
}

function renderBTSStudio(container) {
  const s = btsCurrentSession;
  
    // 1. Prepare Word Bank Data (Show ALL words from the text)
  const sourceWords = s.originalText.split(/[\s,.\?!]+/).filter(w => w);
  const wordBank = [];
  const usedWords = new Set();
  
  sourceWords.forEach(w => {
    // Check if it's already in the garden
    const gardenWord = DATA.vocabulary.find(v => 
      v.word === w || (v.forms && v.forms.some(f => f.text === w))
    );
    
    // Add it to the bank regardless, but keep track of if it's "known"
    if (!usedWords.has(w)) {
      wordBank.push({
        word: w,
        id: gardenWord ? gardenWord.id : null,
        isKnown: !!gardenWord
      });
      usedWords.add(w);
    }
  });

  // 2. Apply Cloze
  const clozeHtml = s.clozeLevel > 0 ? applyCloze(s.originalText, s.clozeLevel) : s.originalText;

  container.innerHTML = `
    <div class="bts-studio-layout">
      <!-- LEFT: THE CANVAS -->
      <div class="bts-canvas">
        <div class="bts-canvas-header">
          <span style="color: var(--warning); font-size: 0.8rem;">Confidence: ${s.confidence}%</span>
          <div style="display: flex; gap: 1rem;">
            <button class="add-btn small" onclick="exitBTSSession()">Exit</button>
            <button class="save-btn small" onclick="checkBTSTranslation()">Check</button>
          </div>
        </div>
        
        <div class="bts-prompt-box">
          <p>${escapeHtml(s.machineTranslation)}</p>
        </div>

        <!-- INPUT MODE TOGGLE -->
        ${btsInputMode === 'typing' ? `
          <div class="bts-input-area">
            <textarea id="bts-user-input" placeholder="Type your Korean translation here..." rows="6">${escapeHtml(s.userTranslation)}</textarea>
          </div>
        ` : `
          <div class="bts-input-area" style="background: var(--paper-bg); border: 2px solid var(--border-main); min-height: 150px; padding: 1rem; display: flex; flex-wrap: wrap; gap: 0.5rem; align-content: flex-start;" id="bts-bank-canvas">
            <span style="color: var(--text-dim); font-size: 0.8rem; font-style: italic;" id="bts-bank-placeholder">Click words from below to build your sentence...</span>
          </div>
        `}

        <div class="bts-controls">
          <label>Cloze Mode: </label>
          <input type="range" min="0" max="2" step="1" value="${s.clozeLevel}" onchange="s.clozeLevel = parseInt(this.value); renderBTSStudio(document.getElementById('vocab-content'));">
          <span style="font-size: 0.8rem; color: var(--text-dim);">${['Off', 'Easy (20%)', 'Medium (50%)', 'Hard (75%)'][s.clozeLevel]}</span>
        </div>
      </div>

      <!-- RIGHT: THE TOOLKIT -->
      <div class="bts-toolkit">
        <div class="bts-toolkit-header">
          <h3>Word Bank</h3>
        </div>
        
               <div class="bts-word-list" id="bts-word-bank">
          ${wordBank.map(w => `
            <span class="bts-word-pill" 
                  style="${w.isKnown ? '' : 'border-style: dashed; opacity: 0.7;'}"
                  onclick="insertBTSWord('${w.id || ''}', '${escapeHtml(w.word)}', this)">
              ${escapeHtml(w.word)} ${w.isKnown ? '' : '(new)'}
            </span>
          `).join('')}
        </div>
        
        <div class="bts-toolkit-footer">
          <button class="add-btn small" style="width: 100%;" onclick="showBTSHint()">💡 Hint (-5%)</button>
        </div>
      </div>
    </div>
  `;

  // Re-apply placeholder if word bank has items
  if (btsInputMode === 'wordbank' && s.userTranslation) {
    document.getElementById('bts-bank-placeholder').style.display = 'none';
  }
}

function insertBTSWord(id, word, el) {
  const s = btsCurrentSession;
  s.userTranslation += word + ' ';
  
  // Hide placeholder
  const placeholder = document.getElementById('bts-bank-placeholder');
  if (placeholder) placeholder.style.display = 'none';

  // Add to canvas
  const canvas = document.getElementById('bts-bank-canvas');
  if (canvas) {
    const span = document.createElement('span');
    span.className = 'bts-word-pill';
    span.textContent = word;
    canvas.appendChild(span);
  }

  // Hide from bank
  if (el) el.style.display = 'none';
}

function checkBTSTranslation() {
  const s = btsCurrentSession;
  
  if (btsInputMode === 'typing') {
    s.userTranslation = document.getElementById('bts-user-input').value;
  } else {
    // For wordbank, read from the built canvas
    const canvas = document.getElementById('bts-bank-canvas');
    if (canvas) {
      s.userTranslation = Array.from(canvas.querySelectorAll('.bts-word-pill')).map(el => el.textContent).join(' ');
    }
  }

  if (!s.userTranslation.trim()) {
    alert("Please enter a translation first.");
    return;
  }

  // Simple accuracy calculation (Levenshtein)
  const dist = levenshtein(s.originalText, s.userTranslation);
  const maxLen = Math.max(s.originalText.length, s.userTranslation.length);
  s.accuracy = Math.round((1 - (dist / maxLen)) * 100);
  if (s.accuracy < 0) s.accuracy = 0;

  // Water the plants!
  const waterCount = waterPlantsFromText(s.originalText);
  
  alert(`Accuracy: ${s.accuracy}%\nYou watered ${waterCount} plants!`);

  // Save to Database
  if (!DATA.btSessions) DATA.btSessions = [];
  DATA.btSessions.push({...s});
  saveData(DATA);

  // Exit back to hub
  btsCurrentSession = null;
  renderBTS();
}

function renderBTSHub(container) {
  const sessions = DATA.btSessions || [];
  
  container.innerHTML = `
    <div class="bts-container">
      <div class="bts-header" style="display: flex; justify-content: space-between; align-items: center;">
        <h2>Back-Translation Studio</h2>
        <div style="display: flex; gap: 1rem; align-items: center;">
          <button class="add-btn small" onclick="document.getElementById('bts-memo').classList.toggle('hidden')">📌 How it Works</button>
          <button class="save-btn" onclick="openBTSSetupModal()">+ New Session</button>
        </div>
      </div>

      <!-- MEMO PAD -->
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

      <div class="bts-filter-bar" style="margin-top: 1rem;">
        <button class="bts-filter active">All</button>
        <button class="bts-filter">Poems</button>
        <button class="bts-filter">Songs</button>
        <button class="bts-filter">Excerpts</button>
      </div>

      <div class="bts-session-grid">
        ${sessions.length ? sessions.map(s => `
          <div class="bts-session-card" onclick="loadBTSSession('${s.id}')">
            <div class="bts-card-header">
              <span>${s.sourceType.toUpperCase()} · ${s.date}</span>
              <span style="color: ${s.accuracy >= 80 ? 'var(--success)' : 'var(--warning)'}">${s.accuracy}% Accuracy</span>
            </div>
            <div class="bts-card-snippet">${escapeHtml(s.originalText.slice(0, 60))}...</div>
          </div>
        `).join('') : `<div class="lang-empty" style="grid-column: 1 / -1;">No sessions yet. Start your first translation!</div>`}
      </div>
    </div>
  `;
}

function openBTSSetupModal() {
  const modalHtml = `
    <div class="modal-overlay" id="bts-setup-modal">
      <div class="modal-box" style="max-width: 600px;">
        <div class="modal-header">
          <h2>New Translation Session</h2>
          <button class="remove-btn" onclick="document.getElementById('bts-setup-modal').remove()">X</button>
        </div>
        <div class="modal-body">
          <label class="note-field">
            <span>Original Target Language Text</span>
            <textarea id="bts-original-text" rows="4" placeholder="Paste the Korean text here..."></textarea>
          </label>
          <div style="display: flex; gap: 1rem; margin-top: 1rem;">
            <label class="note-field" style="flex: 1;">
              <span>Source Type</span>
              <select id="bts-source-type"><option>Poem</option><option>Song</option><option>Excerpt</option><option>Other</option></select>
            </label>
                <label class="note-field" style="flex: 1;">
              <span>Input Mode</span>
              <select id="bts-input-mode" onchange="btsInputMode = this.value">
                <option value="typing" selected>Typing Mode</option>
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

// ═══ API FETCH ═══

async function fetchBTSTranslation() {
  const text = document.getElementById('bts-original-text').value.trim();
  const type = document.getElementById('bts-source-type').value;
  const link = document.getElementById('bts-source-link').value;
  const btn = document.getElementById('bts-fetch-btn');

  if (!text) { alert("Please paste some text."); return; }

  btn.textContent = "Fetching...";
  btn.disabled = true;

  try {
    // MyMemory API: Korean (ko) to English (en)
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=ko|en`;
    const res = await fetch(url);
    const data = await res.json();

    const translatedText = data.responseData.translatedText;

    btsCurrentSession = {
      id: 'bts-' + Date.now(),
      date: localDateStr(),
      originalText: text,
      sourceType: type,
      sourceLink: link,
      machineTranslation: translatedText,
      confidence: 85, // Placeholder
      userTranslation: '',
      accuracy: 0,
      inputMode: btsInputMode,
      clozeLevel: 0
    };

    document.getElementById('bts-setup-modal').remove();
    renderBTS();

  } catch (err) {
    alert("Translation failed. Trying a mock translation.");
    // Fallback mock so you can still test
    btsCurrentSession = {
      id: 'bts-' + Date.now(),
      date: localDateStr(),
      originalText: text,
      sourceType: type,
      sourceLink: link,
      machineTranslation: "[Mock] " + text.split(' ').reverse().join(' '), 
      confidence: 50,
      userTranslation: '',
      accuracy: 0,
      inputMode: btsInputMode,
      clozeLevel: 0
    };
    document.getElementById('bts-setup-modal').remove();
    renderBTS();
  }
}


function exitBTSSession() {
  if(confirm("Exit? Progress will be lost.")) {
    btsCurrentSession = null;
    renderBTS();
  }
}


function applyCloze(text, level) {
  const words = text.split(' ');
  let blankCount = Math.floor(words.length * (level === 1 ? 0.2 : level === 2 ? 0.5 : 0.75));
  
  for (let i = 0; i < blankCount; i++) {
    // Pick a random word to blank
    const idx = Math.floor(Math.random() * words.length);
    // Don't blank already blanked words or punctuation
    if (words[idx] !== '_' && words[idx].length > 1) {
      words[idx] = '_'.repeat(words[idx].length);
    }
  }
  return words.join(' ');
}

function showBTSHint() {
  // Just reveal the first word of the original text for now
  alert("Hint: " + btsCurrentSession.originalText.split(' ')[0]);
  btsCurrentSession.accuracy = Math.max(0, btsCurrentSession.accuracy - 5);
}

function waterPlantsFromText(text) {
  let count = 0;
  const words = text.split(/[\s,.\?!]+/);
  words.forEach(w => {
    const gardenWord = DATA.vocabulary.find(v => v.word === w);
    if (gardenWord) {
      gardenWord.waters = (gardenWord.waters || 0) + 1;
      gardenWord.lastWatered = localDateStr();
      updateWordStage(gardenWord);
      count++;
    }
  });
  saveData(DATA);
  return count;
}