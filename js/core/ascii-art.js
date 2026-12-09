const TRANSLATIONS = [
  { text: "Welcome to my\nlanguage lab", direction: "ltr" },
  { text: "Bem-vindos ao meu\nlaboratório de línguas", direction: "ltr" },
  { text: "Benvenuto nel mio\nlab di lingue", direction: "ltr" },
  { text: "제 어학실에 오신\n것을 환영합니다", direction: "ltr" },
  { text: "أهلا وسهلا بمعمل\nاللغات تبعي", direction: "rtl" },
  { text: "ことばの けんきゅ\nうしつへ ようこそ", direction: "ltr" },
  { text: "¡Bienvenidos a mi\nlab de idiomas!", direction: "ltr" }
];

const IMAGE_SLIDES = ["bg/starrynight.jpg", "bg/cityscape.jpg"];
const TEXT_CHARS = ["¿", "غ", "ò", "本", "õ", "ㅁ", "ي", "ç", "ㅎ", "¡", "ã", "ㄹ", "あ"];
const DENSITY_CHARS = " كلせمやゆよらりるれويءأإآؤㅂㅅㅇㅈèÌìÒòÙùÇçÃãÕõÂâÊêÔ";
const TEXT_CELL_SIZE = 3;
const TEXT_FONT_SIZE = 10;
const BASE_FONT_SIZE = 80;
const LINE_HEIGHT_RATIO = 1.35;
const DURATION_MS = 4000;
const LOOP_PAUSE_MS = 650;

// Prevent crash if canvas is missing
const canvas = document.getElementById("animation");
if (!canvas) {
  console.warn("Animation canvas not found. Skipping text animation.");
}
const context = canvas ? canvas.getContext("2d") : null;
const textOffscreen = document.createElement("canvas");
const textOffCtx = textOffscreen.getContext("2d", { willReadFrequently: true });

let looping = true;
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
  context.fillStyle = "#FF69B4";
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

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else if (looping) {
      pauseTimer = setTimeout(() => {
        if (!looping || runId !== generation) return;
        translationIndex = (translationIndex + 1) % TRANSLATIONS.length;
        startCycle(runId);
      }, LOOP_PAUSE_MS);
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
  if (!isPaused) {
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

// One full-screen renderer: image ASCII background
(function initFullPageBackground() {
  const bg = document.getElementById("bg-canvas");
  if (!bg) return; // Stop if canvas doesn't exist
  
  const ctx = bg.getContext("2d");
  const sampleCanvas = document.createElement("canvas");
  const sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  const DENSITY_CHARS = " كلせمやゆよらりるれويءأإآؤㅂㅅㅇㅈèÌìÒòÙùÇçÃãÕõÂâÊêÔ";
  const BG_CELL_SIZE = 13;
  const BG_FONT_SIZE = 12;

  let imageSlides = [];
  let imageParticles = [];

  function resize() {
    bg.width = window.innerWidth;
    bg.height = window.innerHeight;
    if (imageSlides.length) {
      imageSlides.forEach(slide => { slide.targets = makeImageTargets(slide.img); });
      setParticlesToImage(0);
    }
  }

  function makeImageTargets(img) {
    sampleCanvas.width = bg.width;
    sampleCanvas.height = bg.height;
    sampleCtx.clearRect(0, 0, bg.width, bg.height);
    const scale = Math.max(bg.width / img.width, bg.height / img.height);
    const width = img.width * scale;
    const height = img.height * scale;
    sampleCtx.drawImage(img, (bg.width - width) / 2, (bg.height - height) / 2, width, height);
    const pixels = sampleCtx.getImageData(0, 0, bg.width, bg.height).data;
    const targets = [];

    for (let y = 0; y < bg.height; y += BG_CELL_SIZE) {
      for (let x = 0; x < bg.width; x += BG_CELL_SIZE) {
        const i = (y * bg.width + x) * 4;
        if (pixels[i + 3] < 16) continue;
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const brightness = 0.299 * r + 0.587 * g + 0.114 * b;
        const charIndex = Math.round((brightness / 255) * (DENSITY_CHARS.length - 1));
        targets.push({
          character: DENSITY_CHARS[charIndex],
          color: `rgb(${r}, ${g}, ${b})`,
          x: x + BG_CELL_SIZE / 2,
          y: y + BG_CELL_SIZE / 2
        });
      }
    }
    return targets;
  }

  function setParticlesToImage(index) {
    const targets = imageSlides[index]?.targets || [];
    imageParticles = targets.map(target => ({
      ...target,
      x: target.x,
      y: target.y,
      opacity: 1
    }));
  }

  function drawImageParticles() {
    ctx.font = `bold ${BG_FONT_SIZE}px Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const p of imageParticles) {
      ctx.globalAlpha = p.opacity * 0.9;
      ctx.fillStyle = p.color;
      ctx.fillText(p.character, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

 let isDashboardVisible = true;

function render() {
  if (isDashboardVisible) {
    ctx.clearRect(0, 0, bg.width, bg.height);
    drawImageParticles();
  }
  requestAnimationFrame(render);
}

  async function loadImages() {
    const IMAGE_SLIDES = ["assets/bg/starrynight.jpg", "assets/bg/cityscape.jpg"];
    for (const src of IMAGE_SLIDES) {
      try {
        const img = new Image();
        img.src = src;
        await img.decode();
        imageSlides.push({ src, img, targets: makeImageTargets(img) });
      } catch (error) {
        console.warn(`Could not load background image: ${src}`, error);
      }
    }
    if (imageSlides.length) setParticlesToImage(0);
  }

  resize();
  window.addEventListener("resize", resize);
  loadImages();
  render();
})();

// --- BOOT STRAP ---
document.addEventListener('DOMContentLoaded', () => {
  startCycle(generation);
  loadFrame();
  startAnimation();
  
  // Initialize the dashboard stats
  if (typeof updateDashboard === 'function') updateDashboard();
});