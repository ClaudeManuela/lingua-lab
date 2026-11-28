/* ============================================
   AVATAR STATE MACHINE
   Persists last state until new entry saved
   ============================================ */

const SPRITE_FRAMES = {
  idle: 4,
  slouch: 4,
  energetic: 4,
  headache: 4,
  sleepy: 4,
  excited: 4,
  frustrated: 4,
  focused: 4
};

const spriteCache = {};


function decideAvatarState(latestLog) {
  if (!latestLog) return 'idle';

  const phys = latestLog.physiological || {};
  const output = latestLog.koreanOutput || {};

  if ((phys.headacheAfterKorean || 0) >= 7) return 'headache';
  if ((output.intrusions || 0) >= 15) return 'frustrated';
  if ((phys.sleepHours || 8) < 5) return 'sleepy';
  if ((phys.eveningEnergy || 5) >= 8) return 'energetic';
  if ((phys.morningEnergy || 5) <= 3) return 'slouch';
  if ((output.newWords || 0) >= 20) return 'excited';
  if ((phys.motivation || 3) >= 4 ) return 'focused';

  return 'idle';
}

function spriteExists(state) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    // Add a cache-buster to the URL to force the browser to check the file
    img.src = `assets/sprites/avatar-${state}.png?t=${Date.now()}`;
  });
}

async function renderAvatar(latestLog) {
  const avatar = document.getElementById('avatar');
  if (!avatar) return;

  const state = decideAvatarState(latestLog);
  const hasSprite = await spriteExists(state);

  // Clear out the div completely
  avatar.innerHTML = ''; 
  avatar.style.backgroundImage = 'none';
  avatar.dataset.state = state;

  if (hasSprite) {
    // 1. Create a container to act as a "window" for one frame
    const wrapper = document.createElement('div');
    wrapper.style.width = '100%';
    wrapper.style.height = '100%';
    wrapper.style.overflow = 'hidden'; // Hides the other 3 frames
    wrapper.style.position = 'relative';
    wrapper.style.display = 'flex';
    wrapper.style.alignItems = 'center';
    wrapper.style.justifyContent = 'center';

    // 2. Create the actual image
    const img = document.createElement('img');
    img.src = `assets/sprites/avatar-${state}.png`;
    
    // 3. Make the image 400% width so it scales correctly (4 frames)
    const frameCount = SPRITE_FRAMES[state] || 4;
    img.style.width = `${frameCount * 100}%`;
    img.style.height = '100%';
    img.style.objectFit = 'contain';
    img.style.imageRendering = 'pixelated';
    img.style.position = 'absolute';
    img.style.left = '0';
    img.style.transition = 'transform 0.15s steps(1)'; // Switch frames without sliding

    // 4. Animate the frames
    let currentFrame = 0;
    if (window.avatarInterval) clearInterval(window.avatarInterval);
    
    window.avatarInterval = setInterval(() => {
      currentFrame = (currentFrame + 1) % frameCount;
      // Transform percentages use the strip's width: one frame per step.
      img.style.transform = `translateX(-${currentFrame * (100 / frameCount)}%)`;
    }, 300); // 300ms per frame

    wrapper.appendChild(img);
    avatar.appendChild(wrapper);

  } else {
    // CSS Fallback
    avatar.innerHTML = `
      <div class="css-head"></div>
      <div class="css-body"></div>
    `;
  }

  // The cover CSS keeps the avatar hidden until rendering is complete.
  avatar.classList.add('ready');

  const label = document.getElementById('avatar-state-label');
  if (label) {
    label.textContent = state;
  }
}
function refreshCoverAvatar() {
  const latest = DATA.dailyLogs[DATA.dailyLogs.length - 1];
  renderAvatar(latest);
}