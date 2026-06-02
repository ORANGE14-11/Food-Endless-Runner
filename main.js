/**
 * NEON RUNNER 3D - Arcade Edition
 */

// ============================================
// STATE
// ============================================
const State = {
  screen: 'start',
  score: 0,
  best: 0,
  speed: 0.22,
  speedMax: 0.9,
  speedInc: 0.00008,
  lane: 0,
  laneWidth: 3,
  isJumping: false,
  jumpVel: 0,
  jumpForce: 0.22,
  gravity: 0.011,
  groundY: 0.5,
  spawnTimer: 0,
  spawnInterval: 70,
  spawnIntervalMin: 28,
  collectibleTimer: 0,
  collectibleInterval: 110,
  collectibleIntervalMin: 44,
  bonus: 1,
  comboTimer: 0,
  invincible: false,
  invTimer: 0,
  slowMo: 0
};

// ============================================
// THREE.JS SETUP
// ============================================
const canvas = document.getElementById('gameCanvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0b1a);
scene.fog = new THREE.FogExp2(0x0b0b1a, 0.028);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const ambient = new THREE.AmbientLight(0x303060, 0.7);
scene.add(ambient);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
dirLight.position.set(4, 10, 6);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 50;
dirLight.shadow.camera.left = -12;
dirLight.shadow.camera.right = 12;
dirLight.shadow.camera.top = 12;
dirLight.shadow.camera.bottom = -12;
scene.add(dirLight);

const playerGlow = new THREE.PointLight(0x00d4ff, 1.8, 10);
scene.add(playerGlow);

const speedValEl = document.getElementById('speedVal');
const comboValEl = document.getElementById('comboVal');
const popupText = document.getElementById('popupText');
const hudPopup = document.getElementById('hudPopup');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const continueBtn = document.getElementById('continueBtn');
const leftBtn = document.getElementById('leftBtn');
const rightBtn = document.getElementById('rightBtn');
const jumpBtn = document.getElementById('jumpBtn');

let playerMesh, playerGroup;
let obstacles = [];
let collectibles = [];
let trackSegments = [];
let particles = [];
let popupTimeout;

// ============================================
// GRID TEXTURE
// ============================================
function makeGridTexture() {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#141428';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = 'rgba(0,212,255,0.16)';
  ctx.lineWidth = 2;
  const step = 64;

  for (let x = 0; x <= s; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, s);
    ctx.stroke();
  }

  for (let y = 0; y <= s; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s, y);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0,212,255,0.22)';
  for (let x = 0; x <= s; x += step) {
    for (let y = 0; y <= s; y += step) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 10);
  return tex;
}

// ============================================
// OBJECTS
// ============================================
function createPlayer() {
  playerGroup = new THREE.Group();

  const bunMat = new THREE.MeshStandardMaterial({
    color: 0xe7b57d,
    roughness: 0.5,
    metalness: 0.1,
    emissive: 0x5a3b19,
    emissiveIntensity: 0.04
  });
  const pattyMat = new THREE.MeshStandardMaterial({
    color: 0x6b3f1f,
    roughness: 0.7,
    metalness: 0.1
  });
  const cheeseMat = new THREE.MeshStandardMaterial({
    color: 0xffc94d,
    roughness: 0.4,
    metalness: 0.2
  });
  const lettuceMat = new THREE.MeshStandardMaterial({
    color: 0x4ba63f,
    roughness: 0.6,
    metalness: 0.05
  });

  const bottomBun = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 24), bunMat);
  bottomBun.position.y = 0.09;
  bottomBun.castShadow = true;
  bottomBun.receiveShadow = true;
  playerGroup.add(bottomBun);

  const patty = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 24), pattyMat);
  patty.position.y = 0.24;
  patty.castShadow = true;
  patty.receiveShadow = true;
  playerGroup.add(patty);

  const lettuce = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.08, 24), lettuceMat);
  lettuce.position.y = 0.34;
  lettuce.castShadow = true;
  lettuce.receiveShadow = true;
  playerGroup.add(lettuce);

  const cheese = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.78), cheeseMat);
  cheese.position.y = 0.43;
  cheese.castShadow = true;
  cheese.receiveShadow = true;
  playerGroup.add(cheese);

  const tomatoMat = new THREE.MeshStandardMaterial({
    color: 0xff5c5c,
    roughness: 0.35,
    metalness: 0.08
  });
  const tomato = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.06, 24), tomatoMat);
  tomato.position.y = 0.29;
  tomato.castShadow = true;
  tomato.receiveShadow = true;
  playerGroup.add(tomato);

  const topBunMat = new THREE.MeshStandardMaterial({
    color: 0xe7b57d,
    roughness: 0.34,
    metalness: 0.1,
    emissive: 0x4f3618,
    emissiveIntensity: 0.04
  });
  const topBun = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.24, 24), topBunMat);
  topBun.position.y = 0.58;
  topBun.castShadow = true;
  topBun.receiveShadow = true;
  playerGroup.add(topBun);
  playerMesh = topBun;

  const seedMat = new THREE.MeshStandardMaterial({ color: 0xf8e2c4, roughness: 0.18, metalness: 0.05 });
  for (let i = 0; i < 10; i++) {
    const seed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.015), seedMat);
    const angle = (Math.PI * 2 * i) / 10;
    const radius = 0.25 + Math.sin(i * 0.7) * 0.05;
    seed.position.set(Math.cos(angle) * radius, 0.66, Math.sin(angle) * radius);
    seed.rotation.x = Math.PI / 2;
    seed.rotation.z = angle * 0.3;
    seed.castShadow = true;
    seed.receiveShadow = true;
    playerGroup.add(seed);
  }

  const eyeGeo = new THREE.BoxGeometry(0.1, 0.1, 0.02);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.16, 0.52, 0.38);
  playerGroup.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.16, 0.52, 0.38);
  playerGroup.add(rightEye);

  const pupilGeo = new THREE.BoxGeometry(0.04, 0.04, 0.02);
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
  leftPupil.position.set(-0.16, 0.52, 0.44);
  playerGroup.add(leftPupil);

  const rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
  rightPupil.position.set(0.16, 0.52, 0.44);
  playerGroup.add(rightPupil);

  playerGroup.position.set(0, State.groundY, 0);
  scene.add(playerGroup);
}

function createTrack() {
  const tex = makeGridTexture();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x141428,
    map: tex,
    roughness: 0.9,
    metalness: 0.1
  });

  for (let i = 0; i < 6; i++) {
    const geo = new THREE.PlaneGeometry(12, 40);
    const seg = new THREE.Mesh(geo, mat);
    seg.rotation.x = -Math.PI / 2;
    seg.position.set(0, 0, -i * 40);
    seg.receiveShadow = true;
    scene.add(seg);
    trackSegments.push(seg);
  }

  const wallGeo = new THREE.BoxGeometry(0.6, 3, 200);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x080818 });
  const leftWall = new THREE.Mesh(wallGeo, wallMat);
  leftWall.position.set(-6.3, 1.5, -80);
  scene.add(leftWall);
  const rightWall = new THREE.Mesh(wallGeo, wallMat);
  rightWall.position.set(6.3, 1.5, -80);
  scene.add(rightWall);
}

function createObstacle() {
  const lane = Math.floor(Math.random() * 3) - 1;
  const obs = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.65,
      emissive: 0xffffff,
      emissiveIntensity: 0.18
    })
  );
  ball.castShadow = true;
  ball.receiveShadow = true;
  obs.add(ball);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.44, 0.06, 16, 40),
    new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.25, metalness: 0.4 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  ring.castShadow = true;
  ring.receiveShadow = true;
  obs.add(ring);

  obs.position.set(lane * State.laneWidth, 0.7, -45 - Math.random() * 8);
  obs.userData = { type: 'hazard', lane, passed: false };
  scene.add(obs);
  obstacles.push(obs);
}

function createCollectible() {
  const lane = Math.floor(Math.random() * 3) - 1;
  const collectible = new THREE.Group();
  const type = Math.floor(Math.random() * 6);
  let color = new THREE.Color(0xffdd55);

  if (type === 0) {
    // Donut
    color = new THREE.Color(0xff8fb3);
    const donut = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.12, 16, 32),
      new THREE.MeshStandardMaterial({ color: 0xff8fb3, roughness: 0.35, metalness: 0.08, emissive: 0xffc8db, emissiveIntensity: 0.08 })
    );
    donut.rotation.x = Math.PI / 2;
    donut.castShadow = true;
    donut.receiveShadow = true;
    collectible.add(donut);

    const sprinkleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.1 });
    for (let i = 0; i < 10; i++) {
      const sprinkle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.02), sprinkleMat);
      const angle = (Math.PI * 2 * i) / 10;
      sprinkle.position.set(Math.cos(angle) * 0.28, 0.08, Math.sin(angle) * 0.28);
      sprinkle.rotation.y = angle;
      collectible.add(sprinkle);
    }
  } else if (type === 1) {
    // Ice cream
    color = new THREE.Color(0xa6f3ff);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.5, 18),
      new THREE.MeshStandardMaterial({ color: 0xd09d5c, roughness: 0.6, metalness: 0.05 })
    );
    cone.rotation.x = Math.PI;
    cone.position.y = -0.07;
    cone.castShadow = true;
    cone.receiveShadow = true;
    collectible.add(cone);

    const scoop = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 18, 14),
      new THREE.MeshStandardMaterial({ color: 0xa6f3ff, roughness: 0.28, metalness: 0.05, emissive: 0x6fe8ff, emissiveIntensity: 0.06 })
    );
    scoop.position.y = 0.28;
    scoop.castShadow = true;
    scoop.receiveShadow = true;
    collectible.add(scoop);
  } else if (type === 2) {
    // Sushi roll
    color = new THREE.Color(0xe4ff8e);
    const rice = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.35, 20),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.02 })
    );
    rice.rotation.x = Math.PI / 2;
    rice.castShadow = true;
    rice.receiveShadow = true;
    collectible.add(rice);

    const seaweed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.22, 20),
      new THREE.MeshStandardMaterial({ color: 0x114d29, roughness: 0.65, metalness: 0.02 })
    );
    seaweed.rotation.x = Math.PI / 2;
    seaweed.position.y = 0.04;
    seaweed.castShadow = true;
    seaweed.receiveShadow = true;
    collectible.add(seaweed);

    const salmon = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.08, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xffb07b, roughness: 0.35, metalness: 0.05 })
    );
    salmon.position.set(0, 0.06, 0);
    salmon.castShadow = true;
    salmon.receiveShadow = true;
    collectible.add(salmon);
  } else if (type === 3) {
    // Pizza slice
    color = new THREE.Color(0xffd27f);
    const slice = new THREE.Mesh(
      new THREE.ConeGeometry(0.4, 0.75, 3),
      new THREE.MeshStandardMaterial({ color: 0xffd27f, roughness: 0.4, metalness: 0.07 })
    );
    slice.rotation.x = Math.PI / 2;
    slice.position.y = 0.1;
    slice.castShadow = true;
    slice.receiveShadow = true;
    collectible.add(slice);

    const topping = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xdf6c3f, roughness: 0.35, metalness: 0.05 })
    );
    topping.position.set(0.12, 0.18, 0);
    topping.castShadow = true;
    topping.receiveShadow = true;
    collectible.add(topping);
  } else if (type === 4) {
    // Banana
    color = new THREE.Color(0xfff179);
    const banana = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.8, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff179, roughness: 0.32, metalness: 0.05 })
    );
    banana.rotation.z = Math.PI / 6;
    banana.rotation.x = Math.PI / 2;
    banana.position.y = 0.15;
    banana.position.x = 0.08;
    banana.castShadow = true;
    banana.receiveShadow = true;
    collectible.add(banana);

    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xd4b34f, roughness: 0.3, metalness: 0.05 })
    );
    tip.position.set(0.28, 0.45, 0);
    tip.castShadow = true;
    tip.receiveShadow = true;
    collectible.add(tip);
  } else {
    // Cold drink
    color = new THREE.Color(0x8edcff);
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.6, 18),
      new THREE.MeshStandardMaterial({ color: 0x8edcff, roughness: 0.22, metalness: 0.1, transparent: true, opacity: 0.92 })
    );
    cup.position.y = 0.22;
    cup.castShadow = true;
    cup.receiveShadow = true;
    collectible.add(cup);

    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.06, 18),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.2 })
    );
    lid.position.y = 0.52;
    lid.castShadow = true;
    lid.receiveShadow = true;
    collectible.add(lid);

    const straw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.9, 12),
      new THREE.MeshStandardMaterial({ color: 0xff6b6b, roughness: 0.2, metalness: 0.15 })
    );
    straw.position.set(0, 0.98, 0);
    straw.castShadow = true;
    straw.receiveShadow = true;
    collectible.add(straw);
  }

  collectible.position.set(lane * State.laneWidth, 0.85, -50 - Math.random() * 16);
  collectible.userData = { lane, collected: false, color, type };
  scene.add(collectible);
  collectibles.push(collectible);
}

function collectFood(item, index) {
  State.bonus += 1;
  State.comboTimer = 120;
  const scoreGain = 20 * State.bonus;
  State.score += scoreGain;
  State.speed = Math.min(State.speedMax, State.speed + 0.009);
  State.slowMo = 16;
  spawnParticles(item.position, item.userData.color, 22);
  showHUDPopup(`FOOD STREAK +${State.bonus}`);
  scene.remove(item);
  collectibles.splice(index, 1);
  updateHUD();
}

function spawnParticles(pos, color, count) {
  const geo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
  const mat = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(geo, mat);
    p.position.copy(pos);
    p.userData = {
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.28, Math.random() * 0.4 + 0.08, (Math.random() - 0.5) * 0.28),
      life: 1.0,
      rotSpeed: new THREE.Vector3(Math.random() * 0.2, Math.random() * 0.2, Math.random() * 0.2)
    };
    scene.add(p);
    particles.push(p);
  }
}

function showHUDPopup(text, duration = 1200) {
  clearTimeout(popupTimeout);
  popupText.textContent = text;
  hudPopup.classList.add('visible');
  popupTimeout = setTimeout(() => hudPopup.classList.remove('visible'), duration);
}

function resetCombo() {
  if (State.comboTimer <= 0 && State.bonus > 1) {
    State.bonus = 1;
    showHUDPopup('COMBO LOST');
  }
}

// ============================================
// INPUT
// ============================================
const input = { left: false, right: false, jump: false };

function bindInput() {
  document.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (State.screen !== 'playing' && e.key !== 'Escape') return;

    const k = e.key;
    if (k === 'a' || k === 'A' || k === 'ArrowLeft') input.left = true;
    if (k === 'd' || k === 'D' || k === 'ArrowRight') input.right = true;
    if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') input.jump = true;
    if (k === 'Escape') {
      if (State.screen === 'playing') setGameOver();
    }
  });

  document.addEventListener('keyup', (e) => {
    const k = e.key;
    if (k === 'a' || k === 'A' || k === 'ArrowLeft') input.left = false;
    if (k === 'd' || k === 'D' || k === 'ArrowRight') input.right = false;
    if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') input.jump = false;
  });

  canvas.addEventListener('touchstart', (e) => {
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: false });

  canvas.addEventListener('touchend', (e) => {
    if (State.screen !== 'playing') return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 30) moveLane(1);
      else if (dx < -30) moveLane(-1);
    } else {
      if (dy < -20 || Math.abs(dy) < 20) {
        input.jump = true;
        setTimeout(() => input.jump = false, 220);
      }
    }
  }, { passive: false });

  leftBtn.addEventListener('click', () => moveLane(-1));
  rightBtn.addEventListener('click', () => moveLane(1));
  jumpBtn.addEventListener('click', () => {
    input.jump = true;
    setTimeout(() => input.jump = false, 220);
  });
}

let touchX = 0;
let touchY = 0;

function moveLane(dir) {
  State.lane = Math.max(-1, Math.min(1, State.lane + dir));
}

function init() {
  const saved = localStorage.getItem('cubeRunnerBest');
  if (saved) {
    State.best = parseInt(saved, 10);
    document.getElementById('bestVal').textContent = State.best;
  }

  bindInput();
  createPlayer();
  createTrack();
  updateCamera(true);
  showScreen('startScreen');
  showHUDPopup('READY');
  requestAnimationFrame(loop);
}

function startGame() {
  State.score = 0;
  State.speed = 0.22;
  State.lane = 0;
  State.spawnTimer = 0;
  State.spawnInterval = 70;
  State.collectibleTimer = 0;
  State.collectibleInterval = 110;
  State.bonus = 1;
  State.comboTimer = 0;
  State.isJumping = false;
  State.jumpVel = 0;
  State.invincible = false;
  State.slowMo = 0;

  playerGroup.position.set(0, State.groundY, 0);
  playerGroup.rotation.set(0, 0, 0);
  playerGroup.traverse((child) => {
    if (child.material) {
      child.material.transparent = false;
      child.material.opacity = 1;
    }
  });

  obstacles.forEach((o) => scene.remove(o));
  obstacles = [];
  collectibles.forEach((c) => scene.remove(c));
  collectibles = [];
  particles.forEach((p) => scene.remove(p));
  particles = [];

  updateHUD();
  State.screen = 'playing';
  showScreen(null);
  showHUDPopup('RUNNER READY');
}

function setGameOver() {
  if (State.score > State.best) {
    State.best = State.score;
    localStorage.setItem('cubeRunnerBest', State.best);
  }
  document.getElementById('finalScore').textContent = State.score;
  document.getElementById('finalBest').textContent = State.best;
  State.screen = 'gameover';
  showScreen('gameOverScreen');
  showHUDPopup('NEON CRASH', 1600);
}

function continueGame() {
  if (State.screen !== 'gameover') return;
  State.screen = 'playing';
  State.invincible = true;
  State.invTimer = 180;
  State.slowMo = 24;
  State.bonus = Math.max(1, State.bonus);
  playerGroup.traverse((child) => {
    if (child.material) {
      child.material.transparent = true;
      child.material.opacity = 0.65;
    }
  });

  for (const o of obstacles) {
    if (o.position.z > -2 && o.position.z < 8) {
      o.position.z += 14;
    }
  }
  playerGroup.position.y = State.groundY;
  playerGroup.rotation.set(0, 0, 0);
  showScreen(null);
  showHUDPopup('CONTINUE ENGAGED', 1400);
}

function showScreen(id) {
  document.querySelectorAll('.overlay').forEach((el) => el.classList.add('hidden'));
  if (id) document.getElementById(id).classList.remove('hidden');
}

function updateHUD() {
  document.getElementById('scoreVal').textContent = State.score;
  speedValEl.textContent = State.speed.toFixed(2);
  comboValEl.textContent = `x${State.bonus}`;
  document.getElementById('bestVal').textContent = State.best;
}

function loop() {
  if (State.screen === 'playing') updatePlay();
  updateParticles();
  updateCamera();
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

function updatePlay() {
  if (State.speed < State.speedMax) State.speed += State.speedInc;

  if (input.left) { moveLane(-1); input.left = false; }
  if (input.right) { moveLane(1); input.right = false; }

  const targetX = State.lane * State.laneWidth;
  playerGroup.position.x += (targetX - playerGroup.position.x) * 0.12;
  playerGroup.rotation.z = (playerGroup.position.x - targetX) * -0.08;

  if (input.jump && !State.isJumping) {
    State.isJumping = true;
    State.jumpVel = State.jumpForce;
  }
  if (State.isJumping) {
    playerGroup.position.y += State.jumpVel;
    State.jumpVel -= State.gravity;
    if (playerGroup.position.y <= State.groundY) {
      playerGroup.position.y = State.groundY;
      State.isJumping = false;
      State.jumpVel = 0;
      showHUDPopup('LANE PERFECT', 900);
    }
  }

  const timeScale = State.slowMo > 0 ? 0.68 : 1;
  if (State.slowMo > 0) State.slowMo -= 1;

  obstacles = obstacles.filter((o) => {
    o.position.z += State.speed * timeScale;
    o.rotation.y += 0.035 * timeScale;
    o.rotation.x += 0.02 * timeScale;

    if (!o.userData.passed && o.position.z > playerGroup.position.z + 1) {
      o.userData.passed = true;
      State.score += 10;
      updateHUD();
      if (State.score % 100 === 0) showHUDPopup('NEON STREAK', 1000);
    }

    if (o.position.z > 12) {
      scene.remove(o);
      return false;
    }
    return true;
  });

  for (let i = collectibles.length - 1; i >= 0; i--) {
    const item = collectibles[i];
    item.position.z += State.speed * timeScale;
    item.rotation.y += 0.048 * timeScale;
    if (item.position.z > 12) {
      scene.remove(item);
      collectibles.splice(i, 1);
      continue;
    }
    const pBox = new THREE.Box3().setFromObject(playerGroup);
    const itemBox = new THREE.Box3().setFromObject(item);
    if (pBox.intersectsBox(itemBox)) {
      collectFood(item, i);
    }
  }

  State.spawnTimer += 1;
  if (State.spawnTimer >= State.spawnInterval) {
    createObstacle();
    if (Math.random() > 0.45) createCollectible();
    State.spawnTimer = 0;
    if (State.spawnInterval > State.spawnIntervalMin) State.spawnInterval -= 0.35;
  }

  State.collectibleTimer += 1;
  if (State.collectibleTimer >= State.collectibleInterval) {
    createCollectible();
    State.collectibleTimer = 0;
    if (State.collectibleInterval > State.collectibleIntervalMin) State.collectibleInterval -= 0.4;
  }

  State.score += 1;
  if (State.score % 10 === 0) updateHUD();

  for (const seg of trackSegments) {
    seg.position.z += State.speed * timeScale;
    if (seg.position.z > 40) seg.position.z -= 40 * trackSegments.length;
  }

  if (State.comboTimer > 0) {
    State.comboTimer -= 1;
  } else {
    resetCombo();
  }

  if (State.invincible) {
    State.invTimer -= 1;
    playerGroup.traverse((child) => {
      if (child.material) {
        child.material.transparent = true;
        child.material.opacity = 0.5 + Math.sin(Date.now() * 0.015) * 0.4;
      }
    });
    if (State.invTimer <= 0) {
      State.invincible = false;
      playerGroup.traverse((child) => {
        if (child.material) {
          child.material.transparent = false;
          child.material.opacity = 1;
        }
      });
    }
  }

  if (!State.invincible) checkCollision();
  playerGlow.position.copy(playerGroup.position);
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.position.add(p.userData.vel);
    p.rotation.x += p.userData.rotSpeed.x;
    p.rotation.y += p.userData.rotSpeed.y;
    p.rotation.z += p.userData.rotSpeed.z;
    p.userData.vel.y -= 0.016;
    p.scale.multiplyScalar(0.94);
    p.userData.life -= 0.03;
    if (p.userData.life <= 0) {
      scene.remove(p);
      particles.splice(i, 1);
    }
  }
}

function updateCamera(reset = false) {
  const tx = playerGroup.position.x * 0.45;
  const ty = 5.1;
  const tz = playerGroup.position.z + 7.5;
  if (reset) {
    camera.position.set(tx, ty, tz);
  } else {
    camera.position.x += (tx - camera.position.x) * 0.08;
    camera.position.y += (ty - camera.position.y) * 0.08;
    camera.position.z += (tz - camera.position.z) * 0.08;
  }
  camera.lookAt(playerGroup.position.x * 0.22, 1.0, playerGroup.position.z - 2.8);
}

function getObjectColor(obj) {
  if (obj.material && obj.material.color) return obj.material.color;
  if (obj.userData && obj.userData.color) return obj.userData.color;
  if (obj.children) {
    for (const child of obj.children) {
      const color = getObjectColor(child);
      if (color) return color;
    }
  }
  return new THREE.Color(0xffffff);
}

function checkCollision() {
  const pBox = new THREE.Box3().setFromObject(playerGroup);
  const pad = 0.12;
  pBox.min.x += pad;
  pBox.max.x -= pad;
  pBox.min.z += pad;
  pBox.max.z -= pad;

  for (const o of obstacles) {
    if (o.position.z > 2 || o.position.z < -2) continue;
    const oBox = new THREE.Box3().setFromObject(o);
    if (pBox.intersectsBox(oBox)) {
      spawnParticles(playerGroup.position, 0xff3366, 25);
      spawnParticles(o.position, getObjectColor(o), 16);
      setGameOver();
      return;
    }
  }
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
continueBtn.addEventListener('click', continueGame);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js')
    .then(() => console.log('Service worker registered'))
    .catch((error) => console.warn('Service worker registration failed:', error));
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener('load', init);
