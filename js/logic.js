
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
const BIO_TRANSLATIONS = {
  en: `
    <strong>hi, I'm claude</strong><hr>
    i'm trying to learn 10 languages to see what it does to my brain
    <hr>
    <small>click the buttons to change my animation</small>
    <small>you can customize the website, animation and site language anyways welcome</small>
  `,
  pt: `
    <strong>oi, eu sou a claude</strong><hr>
    estou tentando aprender 10 idiomas para ver o que isso faz com meu cérebro
    <hr>
    <small>clique nos botões para mudar minha animação</small>
    <small>você pode personalizar o site, a animação e o idioma do site, de qualquer forma, bem-vindo</small>
  `,
  it: `
    <strong>ciao, sono claude</strong><hr>
    sto cercando di imparare 10 lingue per vedere cosa fa al mio cervello
    <hr>
    <small>clicca i pulsanti per cambiare la mia animazione</small>
    <small>puoi personalizzare il sito, l'animazione e la lingua del sito, comunque benvenuto</small>
  `,
  ko: `
    <strong>안녕하세요, 클로드입니다</strong><hr>
    제 뇌에 어떤 영향을 미치는지 보기 위해 10개 국어를 배우려고 합니다
    <hr>
    <small>버튼을 클릭하여 애니메이션을 변경하세요</small>
    <small>웹사이트, 애니메이션 및 사이트 언어를 사용자 정의할 수 있습니다. 어쨌든 환영합니다</small>
  `,
  ar: `
    <strong>مرحبا، أنا كلود</strong><hr>
    أحاول تعلم 10 لغات لأرى ما تفعله بعقلي
    <hr>
    <small>انقر على الأزرار لتغيير الرسوم المتحركة الخاصة بي</small>
    <small>يمكنك تخصيص الموقع والرسوم المتحركة ولغة الموقع، على أي حال مرحبا</small>
  `,
  ja: `
    <strong>こんにちは、クロードです</strong><hr>
    脳にどのような影響を与えるかを知るために、10言語を学ぼうとしています
    <hr>
    <small>ボタンをクリックしてアニメーションを変更します</small>
    <small>ウェブサイト、アニメーション、サイトの言語をカスタマイズできます。とにかくようこそ</small>
  `,
  es: `
    <strong>hola, soy claude</strong><hr>
    estoy tratando de aprender 10 idiomas para ver qué le hace a mi cerebro
    <hr>
    <small>haz clic en los botones para cambiar mi animación</small>
    <small>puedes personalizar el sitio web, la animación y el idioma del sitio, de todos modos bienvenido</small>
  `,
  fr: `
    <strong>salut, c'est claude</strong><hr>
    j'essaie d'apprendre 10 langues pour voir ce que cela fait à mon cerveau
    <hr>
    <small>cliquez sur les boutons pour changer mon animation</small>
    <small>vous pouvez personnaliser le site, l'animation et la langue du site, quoi qu'il en soit bienvenue</small>
  `
};

function updateBio(langCode) {
  const bioEl = document.getElementById('avatar-bio-text');
  if (bioEl && BIO_TRANSLATIONS[langCode]) {
    bioEl.innerHTML = BIO_TRANSLATIONS[langCode];
    
    // Flip text direction for Arabic
    if (langCode === 'ar') {
      bioEl.setAttribute('dir', 'rtl');
    } else {
      bioEl.removeAttribute('dir');
    }
  }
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
  const background = document.getElementById('cover-background');
  if (!background) return;
  background.style.backgroundImage = `url("${BG_IMAGES[currentBgIndex]}")`;
}

updateBgImage();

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
    out.innerHTML = `
      Date: ${today}<br>
      Status: <span style="color: var(--danger);">No log found.</span> Awaiting input.
    `;
    return;
  }

  let mediaCount = (log.mediaConsumed || []).length;
  let sessionCount = (log.sessions || []).length;
  let totalMins = (log.sessions || []).reduce((a, s) => a + (s.durationMinutes||0), 0);

  out.innerHTML = `
    Date: ${today}<br>
    Sessions: ${sessionCount} (${totalMins} mins)<br>
    Media: ${mediaCount} items<br>
    Status: <span style="color: var(--success);">Data logged.</span> Ready for review.
  `;
}