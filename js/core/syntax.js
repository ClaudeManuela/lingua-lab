function renderSyntaxHub() {
  const container = document.getElementById('syntax-page');
  if (!container) return;

  container.innerHTML = `
    <div class="book-spread single-page">
      <div class="book-page">
        <h2>Syntax &amp; Structure</h2>
        <p style="font-size:0.85rem; color:var(--paper-ink-soft); margin-bottom:1rem;">
          Where words work together: translation, grammar, patterns.
        </p>

        <div class="syntax-tabs" style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:1rem;">
          <button class="add-btn small active" onclick="setSyntaxTab('bts', this)">BTS Studio</button>
          <button class="add-btn small" onclick="setSyntaxTab('grammar', this)">Grammar Drills</button>
          <button class="add-btn small" onclick="setSyntaxTab('interpreter', this)">Interpreter Mode</button>
        </div>

        <div id="syntax-content"></div>
      </div>
    </div>
  `;

  setSyntaxTab('bts');
}

function setSyntaxTab(tab, btn) {
  document.querySelectorAll('.syntax-tabs button').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const content = document.getElementById('syntax-content');
  if (!content) return;

  if (tab === 'bts') {
    if (typeof renderBTS === 'function') renderBTS('syntax-content');
  } else if (tab === 'grammar') {
    content.innerHTML = `<div class="lang-empty">Grammar Drills coming soon.</div>`;
  } else if (tab === 'interpreter') {
    content.innerHTML = `<div class="lang-empty">Interpreter Mode coming soon.</div>`;
  }
}