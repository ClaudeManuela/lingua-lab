const TRANSLATIONS = [
  { text: "Welcome to my\nlanguage lab", direction: "ltr" },
  { text: "Bem-vindos ao meu\nlaboratório de línguas", direction: "ltr" },
  { text: "Benvenuto nel mio\nlab di lingue", direction: "ltr" },
  { text: "제 어학실에 오신\n것을 환영합니다", direction: "ltr" },
  { text: "أهلا وسهلا بمعمل\nاللغات تبعي", direction: "rtl" },
  { text: "ことばの けんきゅ\nうしつへ ようこそ", direction: "ltr" },
  { text: "¡Bienvenidos a mi\nlab de idiomas!", direction: "ltr" }
];
let loopCount = 0;
const MAX_LOOPS = 7;



function restartAsciiLoop() {
  loopCount = 0;
  looping = true;
  generation += 1;
  startCycle(generation);
  const restartBtn = document.getElementById('restart-ascii-btn');
  if (restartBtn) restartBtn.classList.add('hidden');
}

const TEXT_CHARS = ["ح", "¿", "و", "ò", "本", "õ", "ㅁ", "ي", "ç", "ㅎ", "¡", "ã", "ㄹ", "あ"];
const TEXT_CELL_SIZE = 2;
const TEXT_FONT_SIZE = 8;
const BASE_FONT_SIZE = 80;
const LINE_HEIGHT_RATIO = 1.30;
const DURATION_MS = 5000;
const LOOP_PAUSE_MS = 650;

// Prevent crash if canvas is missing
const canvas = document.getElementById("animation");
if (!canvas) {
  console.warn("Animation canvas not found. Skipping text animation.");
}
const context = canvas ? canvas.getContext("2d") : null;
const textOffscreen = document.createElement("canvas");
const textOffCtx = textOffscreen.getContext("2d", { willReadFrequently: true });

let looping = false;
let generation = 0;
let pauseTimer = null;
let translationIndex = 0;
let activeParticles = [];

function getFontSize() {
  textOffCtx.font = `bold ${BASE_FONT_SIZE}px Consolas, monospace`;
  let widestLine = 0;
  for (const translation of TRANSLATIONS) {
    textOffCtx.direction = translation.direction;
    for (const line of translation.text.split("\n")) {
      widestLine = Math.max(widestLine, textOffCtx.measureText(line).width);
    }
  }
  return Math.min(BASE_FONT_SIZE, (canvas.width - 32) * BASE_FONT_SIZE / widestLine);
}

function getTextTargets(translation) {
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
  for (let y = 0; y < textOffscreen.height; y += TEXT_CELL_SIZE) {
    for (let x = 0; x < textOffscreen.width; x += TEXT_CELL_SIZE) {
      const alpha = pixels[(y * textOffscreen.width + x) * 4 + 3];
      if (alpha > 128) {
        targets.push({
          character: TEXT_CHARS[Math.floor((1 - alpha / 255) * (TEXT_CHARS.length - 1))],
          x: x + TEXT_CELL_SIZE / 2,
          y: y + TEXT_CELL_SIZE / 2
        });
      }
    }
  }
  return targets;
}

function drawTextParticles() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = `bold ${TEXT_FONT_SIZE}px Consolas, monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#c06ad8";
  for (const particle of activeParticles) {
    if (particle.opacity <= 0.01) continue;
    context.globalAlpha = particle.opacity;
    context.fillText(particle.character, particle.x, particle.y);
  }
  context.globalAlpha = 1;
}

function startCycle(runId) {
  if (runId !== generation) return;
  clearTimeout(pauseTimer);

  const targets = getTextTargets(TRANSLATIONS[translationIndex]);
  const count = Math.max(activeParticles.length, targets.length);
  const particles = Array.from({ length: count }, (_, index) => {
    const previous = activeParticles[index];
    const target = targets[index];
    if (!target) {
      return {
        ...previous,
        startX: previous.x,
        startY: previous.y,
        targetX: previous.x + (Math.random() - 0.5) * 40,
        targetY: previous.y + (Math.random() - 0.5) * 40,
        startOpacity: previous.opacity,
        targetOpacity: 0,
        opacity: previous.opacity
      };
    }
    return {
      character: target.character,
      startX: previous ? previous.x : Math.random() * canvas.width,
      startY: previous ? previous.y : Math.random() * canvas.height,
      targetX: target.x,
      targetY: target.y,
      startOpacity: previous ? previous.opacity : 0,
      targetOpacity: 1,
      opacity: previous ? previous.opacity : 0
    };
  });

  activeParticles = particles.filter(p => p.targetOpacity > 0 || p.opacity > 0.01);
  const startTime = performance.now();
  function animate(now) {
    if (runId !== generation) return;
    const progress = Math.min((now - startTime) / DURATION_MS, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    for (const particle of activeParticles) {
      particle.x = particle.startX + (particle.targetX - particle.startX) * eased;
      particle.y = particle.startY + (particle.targetY - particle.startY) * eased;
      particle.opacity = particle.startOpacity + (particle.targetOpacity - particle.startOpacity) * eased;
    }
    drawTextParticles();

   // ... inside startCycle ...

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else if (looping && loopCount < MAX_LOOPS) {
      loopCount++;
      pauseTimer = setTimeout(() => {
        if (!looping || runId !== generation) return;
        translationIndex = (translationIndex + 1) % TRANSLATIONS.length;
        startCycle(runId);
      }, LOOP_PAUSE_MS);
    } else {
      // Stop looping, show restart button
      looping = false;
      const restartBtn = document.getElementById('restart-ascii-btn');
      if (restartBtn) restartBtn.classList.remove('hidden');
    }
}
  requestAnimationFrame(animate);
}


// Initialize Avatar Animation
const animations = [
  { name: "Lost", frames: 10, path: "assets/lost/frame" },
  { name: "Glasses", frames: 8, path: "assets/glasses/frame" },
  { name: "Artsy", frames: 8, path: "assets/artsy/frame" },
  { name: "Howdy", frames: 7, path: "assets/howdy/frame" }
];
let currentAnim = 0;
let currentFrame = 0;
let animInterval = null;
let isPaused = false;
let frameDelay = 150;
let dashboardAnimationsEnabled = true;

function loadFrame() {
  const anim = animations[currentAnim];
  const frameNum = (currentFrame % anim.frames) + 1;
  const imgElement = document.getElementById("spriteImage");
  if (imgElement) imgElement.src = `${anim.path}${frameNum}.png`;
}

function stopAnimation() {
  if (animInterval) {
    clearInterval(animInterval);
    animInterval = null;
  }
}

function startAnimation() {
  stopAnimation();
  if (!isPaused && dashboardAnimationsEnabled && !document.hidden) {
    animInterval = setInterval(() => {
      currentFrame = (currentFrame + 1) % animations[currentAnim].frames;
      loadFrame();
    }, frameDelay);
  }
}

function cycleAnim(dir) {
  stopAnimation();
  currentAnim = (currentAnim + dir + animations.length) % animations.length;
  currentFrame = 0;
  loadFrame();
  if (!isPaused) startAnimation();
}

function togglePause() {
  isPaused = !isPaused;
  const btn = document.getElementById("pauseBtn");
  if (btn) btn.textContent = isPaused ? "▶" : "⏸";
  if (isPaused) stopAnimation();
  else startAnimation();
}

function setDashboardAnimationsActive(active) {
  dashboardAnimationsEnabled = active;
  const shouldRun = active && !document.hidden;

  if (!shouldRun) {
    if (looping) {
      looping = false;
      generation++;
      clearTimeout(pauseTimer);
      pauseTimer = null;
    }
    stopAnimation();
    return;
  }

  if (!looping) {
    looping = true;
    generation++;
    startCycle(generation);
  }

  if (!isPaused && !animInterval) startAnimation();
}

document.addEventListener('visibilitychange', () => {
  setDashboardAnimationsActive(dashboardAnimationsEnabled);
});

// --- BOOT STRAP ---
document.addEventListener('DOMContentLoaded', () => {
  loadFrame();
  setDashboardAnimationsActive(true);
  
  // Initialize the dashboard stats
  if (typeof updateDashboard === 'function') updateDashboard();
});