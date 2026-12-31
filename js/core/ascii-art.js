/* ============================================================
   CLAUDE'S LANGUAGE LAB — 3D GLOBE & MULTILINGUAL ASCII ART
   Flow: Globe → Language 1 → Globe → Language 2 ... (8 langs)
   ============================================================ */

const TRANSLATIONS = [
  {
    lang: "en",
    script: "latin",
    text: "Welcome to my\nlanguage lab",
    direction: "ltr"
  },
  {
    lang: "pt",
    script: "latin",
    text: "Bem-vindos ao meu\nlaboratório de línguas",
    direction: "ltr"
  },
  {
    lang: "it",
    script: "latin",
    text: "Benvenuto nel mio\nlab di lingue",
    direction: "ltr"
  },
  {
    lang: "fr",
    script: "latin",
    text: "Bienvenue dans mon\nlaboratoire de langues",
    direction: "ltr"
  },
  {
    lang: "ko",
    script: "hangul",
    text: "제 어학실에 오신\n것을 환영합니다",
    direction: "ltr"
  },
  {
    lang: "ar",
    script: "arabic",
    text: "أهلا وسهلا بمعمل\nاللغات تبعي",
    direction: "rtl"
  },
  {
    lang: "ja",
    script: "japanese",
    text: "ことばの けんきゅ\nうしつへ ようこそ",
    direction: "ltr"
  },
  {
    lang: "es",
    script: "latin",
    text: "¡Bienvenidos a mi\nlab de idiomas!",
    direction: "ltr"
  }
];

/* ---------- SCRIPT CHARACTER POOLS ---------- */
const SCRIPT_POOLS = {
  latin: [
    ..."abcdefghijklmnopqrstuvwxyz",
    ..."áàâäçéèêëíìîïñóòôöõúùûüýÿ",
    "¿", "¡", "ß", "æ", "œ"
  ],
  hangul: [
    "ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅅ", "ㅇ", "ㅈ", "ㅊ",
    "ㅋ", "ㅌ", "ㅍ", "ㅎ",
    "ㅏ", "ㅑ", "ㅓ", "ㅕ", "ㅗ", "ㅛ", "ㅜ", "ㅠ", "ㅡ", "ㅣ",
    "한", "글", "어", "학", "실", "환", "영"
  ],
  arabic: [
    "ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر",
    "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف",
    "ق", "ك", "ل", "م", "ن", "ه", "و", "ي"
  ],
  japanese: [
    "あ", "い", "う", "え", "お", "か", "き", "く", "け", "こ",
    "さ", "し", "す", "せ", "そ", "た", "ち", "つ", "て", "と",
    "な", "に", "ぬ", "ね", "の", "は", "ひ", "ふ", "へ", "ほ",
    "ま", "み", "む", "め", "も", "や", "ゆ", "よ", "ら", "り",
    "る", "れ", "ろ", "わ", "を", "ん",
    "本", "語", "学", "日", "月", "火", "水", "木", "金", "土"
  ]
};

/* Globe pool combines every script */
const GLOBE_POOL = [
  ...SCRIPT_POOLS.hangul,
  ...SCRIPT_POOLS.arabic,
  ...SCRIPT_POOLS.japanese,
  ...SCRIPT_POOLS.latin
];

/* ---------- SIZING & TIMING CONSTANTS ---------- */
const TEXT_CELL_SIZE = 2;
const TEXT_FONT_SIZE = 8;
const BASE_FONT_SIZE = 80;
const LINE_HEIGHT_RATIO = 1.30;
const DURATION_MS = 5000;        // morph duration per language
const GLOBE_DURATION_MS = 3200;  // 3D globe spin before each language
const LOOP_PAUSE_MS = 650;       // pause between phases
const MAX_LOOPS = 8;             // 8 languages then finish

/* ---------- STATE ---------- */
let loopCount = 0;
let looping = false;
let asciiPaused = false;
let generation = 0;
let pauseTimer = null;
let currentStep = 0; // 0..7 for translations
let activeParticles = [];
let globeAngle = 0;

const canvas = document.getElementById("animation");
const context = canvas ? canvas.getContext("2d") : null;
const textOffscreen = document.createElement("canvas");
const textOffCtx = textOffscreen.getContext("2d", { willReadFrequently: true });

/* ---------- THEME HELPERS ---------- */
function isDarkTheme() {
  const cover = document.getElementById("cover-page");
  if (cover) {
    if (cover.classList.contains("light-mode")) return false;
    if (cover.classList.contains("dark-mode")) return true;
  }
  return document.body.classList.contains("dark-mode");
}

function getInkColor() {
  return isDarkTheme() ? "#f4f7f8" : "#183036";
}

function getCanvasScale() {
  if (!canvas) return 1;
  return Math.max(0.65, Math.min(1, canvas.width / 600));
}

/* ---------- SCRIPT MATCHING ---------- */
function pickRandomChar(pool, seed) {
  const idx = Math.abs(Math.floor(Math.sin(seed * 12.9898) * 43758.5453)) % pool.length;
  return pool[idx];
}

/* ---------- GLOBE 3D TARGETS ---------- */
function getGlobeTargets(count) {
  const radius = Math.min(canvas.width, canvas.height) * 0.34;
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const targets = [];

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const latRadius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i + globeAngle;

    const x3d = Math.cos(theta) * latRadius;
    const z3d = Math.sin(theta) * latRadius;

    const perspective = 1 + z3d * 0.35;
    const x = cx + x3d * radius * perspective;
    const y2d = cy + y * radius * perspective;

    targets.push({
      character: GLOBE_POOL[i % GLOBE_POOL.length],
      x,
      y: y2d,
      depth: z3d
    });
  }
  return targets;
}

/* ---------- TEXT RASTER TARGETS ---------- */
function getFontSize() {
  textOffCtx.font = `bold ${BASE_FONT_SIZE}px Consolas, monospace`;
  let widestLine = 0;
  for (const translation of TRANSLATIONS) {
    textOffCtx.direction = translation.direction;
    for (const line of translation.text.split("\n")) {
      widestLine = Math.max(widestLine, textOffCtx.measureText(line).width);
    }
  }
  return Math.min(BASE_FONT_SIZE, (canvas.width - 32) * BASE_FONT_SIZE / Math.max(1, widestLine));
}

function getTextTargets(translation) {
  const scale = getCanvasScale();
  const cell = Math.max(1, TEXT_CELL_SIZE * scale);
  const pool = SCRIPT_POOLS[translation.script] || SCRIPT_POOLS.latin;

  textOffscreen.width = canvas.width;
  textOffscreen.height = canvas.height;
  textOffCtx.clearRect(0, 0, textOffscreen.width, textOffscreen.height);

  const fontSize = getFontSize();
  const lineHeight = fontSize * LINE_HEIGHT_RATIO;
  textOffCtx.font = `bold ${fontSize}px Consolas, monospace`;
  textOffCtx.textAlign = "center";
  textOffCtx.textBaseline = "middle";
  textOffCtx.fillStyle = "#fff";
  textOffCtx.direction = translation.direction;

  const lines = translation.text.split("\n");
  const startY = (textOffscreen.height - lines.length * lineHeight) / 2 + lineHeight / 2;
  lines.forEach((line, row) => {
    textOffCtx.fillText(line, textOffscreen.width / 2, startY + row * lineHeight);
  });

  const pixels = textOffCtx.getImageData(0, 0, textOffscreen.width, textOffscreen.height).data;
  const targets = [];
  let counter = 0;
  for (let y = 0; y < textOffscreen.height; y += cell) {
    for (let x = 0; x < textOffscreen.width; x += cell) {
      const alpha = pixels[(Math.floor(y) * textOffscreen.width + Math.floor(x)) * 4 + 3];
      if (alpha > 128) {
        targets.push({
          character: pickRandomChar(pool, counter + 1),
          x: x + cell / 2,
          y: y + cell / 2,
          depth: 1
        });
        counter++;
      }
    }
  }
  return targets;
}

/* ---------- DRAW ---------- */
function drawParticles() {
  if (!context || !canvas) return;
  const scale = getCanvasScale();
  const baseFont = Math.max(5, TEXT_FONT_SIZE * scale);
  const ink = getInkColor();

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = ink;

  for (const p of activeParticles) {
    if (p.opacity <= 0.01) continue;

    // 3D depth affects size & opacity during globe, locked to 1 during text settle
    const depthNorm = typeof p.depth === "number" ? Math.max(-1, Math.min(1, p.depth)) : 1;
    const depthScale = 0.62 + (depthNorm + 1) * 0.21;
    const fontSize = Math.max(4, baseFont * depthScale);

    context.font = `bold ${fontSize.toFixed(1)}px Consolas, monospace`;
    context.globalAlpha = p.opacity * (0.48 + (depthNorm + 1) * 0.26);
    context.fillText(p.character, p.x, p.y);
  }
  context.globalAlpha = 1;
}

/* ---------- EASING ---------- */
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/* ---------- PHASE 1: GLOBE SPIN ---------- */
function runGlobePhase(runId, onComplete) {
  if (runId !== generation) return;
  const targetCount = 240;
  const particles = Array.from({ length: targetCount }, (_, i) => {
    const prev = activeParticles[i];
    return {
      character: GLOBE_POOL[i % GLOBE_POOL.length],
      x: prev ? prev.x : canvas.width / 2 + (Math.random() - 0.5) * canvas.width * 0.5,
      y: prev ? prev.y : canvas.height / 2 + (Math.random() - 0.5) * canvas.height * 0.5,
      depth: prev ? prev.depth : 0,
      opacity: prev ? prev.opacity : 0
    };
  });
  activeParticles = particles;

  const start = performance.now();

  function frame(now) {
    if (runId !== generation) return;
    if (asciiPaused) {
      requestAnimationFrame(frame);
      return;
    }

    const elapsed = now - start;
    const t = Math.min(elapsed / GLOBE_DURATION_MS, 1);
    // gentle continuous 3D spin
    globeAngle += 0.010;

    const globeTargets = getGlobeTargets(targetCount);
    const pull = 0.14 + t * 0.16;

    for (let i = 0; i < targetCount; i++) {
      const p = activeParticles[i];
      const g = globeTargets[i];
      p.character = g.character;
      p.x += (g.x - p.x) * pull;
      p.y += (g.y - p.y) * pull;
      p.depth += (g.depth - p.depth) * pull;
      p.opacity = Math.min(1, p.opacity + 0.09);
    }

    drawParticles();

    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      onComplete();
    }
  }
  requestAnimationFrame(frame);
}

/* ---------- PHASE 2: MORPH GLOBE → LANGUAGE TEXT ---------- */
function runMorphPhase(runId, translation, onComplete) {
  if (runId !== generation) return;
  const textTargets = getTextTargets(translation);
  const targetCount = Math.max(activeParticles.length, textTargets.length);

  // Ensure activeParticles has enough slots
  while (activeParticles.length < targetCount) {
    const fallback = textTargets[activeParticles.length % Math.max(1, textTargets.length)];
    activeParticles.push({
      character: fallback ? fallback.character : "a",
      x: canvas.width / 2,
      y: canvas.height / 2,
      depth: 0,
      opacity: 0.4
    });
  }

  const morphParticles = activeParticles.map((p, i) => {
    const target = textTargets[i];
    if (target) {
      return {
        character: target.character,
        startX: p.x,
        startY: p.y,
        startDepth: p.depth,
        startOpacity: p.opacity,
        targetX: target.x,
        targetY: target.y,
        targetDepth: 1,
        targetOpacity: 1,
        x: p.x,
        y: p.y,
        depth: p.depth,
        opacity: p.opacity,
        isExcess: false
      };
    }
    // Excess particles fade out quickly and drift gently
    return {
      character: p.character,
      startX: p.x,
      startY: p.y,
      startDepth: p.depth,
      startOpacity: p.opacity,
      targetX: p.x + (Math.random() - 0.5) * 30,
      targetY: p.y + (Math.random() - 0.5) * 30,
      targetDepth: 0,
      targetOpacity: 0,
      x: p.x,
      y: p.y,
      depth: p.depth,
      opacity: p.opacity,
      isExcess: true
    };
  });

  activeParticles = morphParticles;
  const start = performance.now();

  function frame(now) {
    if (runId !== generation) return;
    if (asciiPaused) {
      requestAnimationFrame(frame);
      return;
    }

    const elapsed = now - start;
    const t = Math.min(elapsed / DURATION_MS, 1);
    const eased = easeOutCubic(t);

    // Excess particles fade out in first 25% of morph so no ghosting
    const excessFade = Math.min(1, t / 0.25);

    for (const p of activeParticles) {
      p.x = p.startX + (p.targetX - p.startX) * eased;
      p.y = p.startY + (p.targetY - p.startY) * eased;
      if (p.isExcess) {
        p.depth = p.startDepth * (1 - excessFade);
        p.opacity = p.startOpacity * (1 - excessFade);
      } else {
        p.depth = p.startDepth + (p.targetDepth - p.startDepth) * eased;
        p.opacity = p.startOpacity + (p.targetOpacity - p.startOpacity) * eased;
      }
    }

    // In final 15% lock perfectly to settled state
    if (t > 0.85) {
      for (const p of activeParticles) {
        if (!p.isExcess) {
          p.x = p.targetX;
          p.y = p.targetY;
          p.depth = 1;
          p.opacity = 1;
        } else {
          p.opacity = 0;
        }
      }
    }

    drawParticles();

    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      // Clean up fully faded excess particles
      activeParticles = activeParticles.filter(p => !p.isExcess && p.opacity > 0.05);
      onComplete();
    }
  }
  requestAnimationFrame(frame);
}

/* ---------- MAIN SEQUENCE DRIVER ---------- */
function runSequence(runId) {
  if (runId !== generation) return;

  // If we've completed all 8 loops, stop and wait for restart
  if (loopCount >= MAX_LOOPS) {
    looping = false;
    return;
  }

  const translation = TRANSLATIONS[loopCount];

  // 1. Spin globe first
  runGlobePhase(runId, () => {
    if (runId !== generation) return;
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => {
      if (runId !== generation || asciiPaused) return;

      // 2. Morph globe into this language's phrase
      runMorphPhase(runId, translation, () => {
        if (runId !== generation) return;
        loopCount++;

        if (loopCount >= MAX_LOOPS) {
          looping = false;
          return;
        }

        // Pause and start next cycle (globe again before next language)
        pauseTimer = setTimeout(() => {
          if (runId !== generation || asciiPaused) return;
          runSequence(runId);
        }, LOOP_PAUSE_MS);
      });
    }, LOOP_PAUSE_MS);
  });
}

/* ---------- PUBLIC CONTROLS ---------- */
function startAsciiLoop() {
  if (!canvas || !context) return;
  looping = true;
  asciiPaused = false;
  generation += 1;
  runSequence(generation);
}

function restartAsciiLoop() {
  if (!canvas || !context) return;
  clearTimeout(pauseTimer);
  pauseTimer = null;
  loopCount = 0;
  currentStep = 0;
  globeAngle = 0;
  asciiPaused = false;
  activeParticles = [];
  generation += 1;

  const pauseBtn = document.getElementById("ascii-pause-btn");
  if (pauseBtn) pauseBtn.textContent = "⏸";

  looping = true;
  runSequence(generation);
}

function toggleAsciiPause() {
  asciiPaused = !asciiPaused;
  const btn = document.getElementById("ascii-pause-btn");
  if (btn) btn.textContent = asciiPaused ? "▶" : "⏸";
}

function refreshAsciiTheme() {
  drawParticles();
}

function setDashboardAnimationsActive(active) {
  if (!active) {
    looping = false;
    generation++;
    clearTimeout(pauseTimer);
    pauseTimer = null;
  } else if (!looping && canvas) {
    startAsciiLoop();
  }
}

document.addEventListener("visibilitychange", () => {
  setDashboardAnimationsActive(!document.hidden);
});

document.addEventListener("DOMContentLoaded", () => {
  if (canvas) startAsciiLoop();
});