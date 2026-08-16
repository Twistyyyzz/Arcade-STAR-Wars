onst canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Элементы UI
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const healthEl = document.getElementById('health');
const finalScoreEl = document.getElementById('finalScore');
const finalHighScoreEl = document.getElementById('finalHighScore');

const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');

// Инициализация Web Audio API для музыки и эффектов Звёздных Войн
let audioCtx = null;
let bgMusicNode = null;
let isAudioInitialized = false;

function initAudio() {
  if (isAudioInitialized) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  isAudioInitialized = true;
}

// Воспроизведение легендарного мотива Звёздных Войн с использованием синтезатора
function playStarWarsTheme() {
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  // Создаем закольцованную мелодию
  const notes = [
    { freq: 293.66, duration: 0.4, delay: 0 },    // D4
    { freq: 293.66, duration: 0.4, delay: 0.4 },  // D4
    { freq: 293.66, duration: 0.4, delay: 0.8 },  // D4
    { freq: 392.00, duration: 0.8, delay: 1.2 },  // G4
    { freq: 587.33, duration: 0.8, delay: 2.0 },  // D5
    { freq: 523.25, duration: 0.25, delay: 2.8 }, // C5
    { freq: 493.88, duration: 0.25, delay: 3.1 }, // B4
    { freq: 440.00, duration: 0.25, delay: 3.4 }, // A4
    { freq: 783.99, duration: 0.8, delay: 3.7 },  // G5
    { freq: 587.33, duration: 0.4, delay: 4.5 },  // D5
  ];

  function playLoop() {
    if (!isPlaying) return;
    const now = audioCtx.currentTime;
    notes.forEach(note => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(note.freq, now + note.delay);

      gain.gain.setValueAtTime(0.08, now + note.delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.delay + note.duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + note.delay);
      osc.stop(now + note.delay + note.duration);
    });

    bgMusicNode = setTimeout(playLoop, 5500);
  }

  playLoop();
}

function stopMusic() {
  if (bgMusicNode) clearTimeout(bgMusicNode);
}

function playLaserSound(isEnemy = false) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = isEnemy ? 'sawtooth' : 'square';
  const startFreq = isEnemy ? 400 : 880;
  const endFreq = isEnemy ? 100 : 200;

  osc.frequency.setValueAtTime(startFreq, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(endFreq, audioCtx.currentTime + 0.15);

  gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + 0.15);
}

// Игровое состояние
let isPlaying = false;
let score = 0;
let highScore = localStorage.getItem('starwars_highScore') || 0;
highScoreEl.textContent = highScore;

let selectedSkin = 'default';
let difficulty = 'easy';

// Звёздный фон (анимация космоса)
const stars = [];
for (let i = 0; i < 80; i++) {
  stars.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: Math.random() * 2 + 0.5,
    speed: Math.random() * 1.5 + 0.5,
    brightness: Math.random()
  });
}

// Данные игрока
const player = {
  x: canvas.width / 2 - 18,
  y: canvas.height - 60,
  width: 36,
  height: 36,
  speed: 6,
  health: 100
};

// Массивы
let bullets = [];
let enemyBullets = [];
let enemies = [];
let powerups = [];

let enemyTimer = 0;
let powerupTimer = 0;

// Выбор скинов и сложности
document.querySelectorAll('.skin-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('.skin-btn').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    selectedSkin = e.target.dataset.skin;
  });
});

document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    difficulty = e.target.dataset.diff;
  });
});

// Управление
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space' && isPlaying) shoot();
});
window.addEventListener('keyup', e => keys[e.code] = false);

canvas.addEventListener('pointerdown', () => {
  if (isPlaying) shoot();
});

function shoot() {
  playLaserSound(false);
  bullets.push({
    x: player.x + player.width / 2 - 2,
    y: player.y,
    width: 4,
    height: 14,
    speed: 9
  });
}

function resetGame() {
  score = 0;
  player.health = 100;
  player.x = canvas.width / 2 - 18;
  bullets = [];
  enemyBullets = [];
  enemies = [];
  powerups = [];
  scoreEl.textContent = score;
  healthEl.textContent = player.health;
}

function startGame() {
  initAudio();
  resetGame();
  startScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  isPlaying = true;
  playStarWarsTheme();
  requestAnimationFrame(gameLoop);
}

function gameOver() {
  isPlaying = false;
  stopMusic();
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('starwars_highScore', highScore);
    highScoreEl.textContent = highScore;
  }
  finalScoreEl.textContent = score;
  finalHighScoreEl.textContent = highScore;
  gameOverScreen.classList.remove('hidden');
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// Отрисовка космического фона
function drawSpaceBackground() {
  ctx.fillStyle = '#030308';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Рисуем звёзды
  stars.forEach(star => {
    star.y += star.speed;
    if (star.y > canvas.height) {
      star.y = 0;
      star.x = Math.random() * canvas.width;
    }
    ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  });
}

// Отрисовка игрока (X-Wing / Лава / Призрак)
function drawPlayer() {
  ctx.save();
  const x = player.x;
  const y = player.y;
  const w = player.width;
  const h = player.height;

  if (selectedSkin === 'lava') {
    // Лавовый истребитель
    ctx.fillStyle = '#ff3300';
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w / 2, y + h - 8);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    // Огненная кабина
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(x + w / 2 - 3, y + 10, 6, 12);

  } else if (selectedSkin === 'ghost') {
    // Призрачный Сокол
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = '#00f2fe';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + w / 2 - 4, y + 4, 8, 10);

  } else {
    // Классический X-Wing
    ctx.fillStyle = '#e2e8f0';
    // Нос
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2 + 6, y + 20);
    ctx.lineTo(x + w / 2 - 6, y + 20);
    ctx.closePath();
    ctx.fill();

    // Фюзеляж
    ctx.fillRect(x + w / 2 - 5, y + 15, 10, 18);

    // Крылья X-Wing
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 10);
    ctx.lineTo(x + w + 2, y + 30);
    ctx.moveTo(x + w + 2, y + 10);
    ctx.lineTo(x - 2, y + 30);
    ctx.stroke();

    // Кабина
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x + w / 2 - 3, y + 12, 6, 8);
  }

  ctx.restore();
}

// Отрисовка вражеских кораблей
function drawEnemyShip(enemy) {
  ctx.save();
  const x = enemy.x;
  const y = enemy.y;
  const w = enemy.width;
  const h = enemy.height;

  if (enemy.type === 'large') {
    // Большой Крейсер Империи (Звездный Разрушитель)
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + h);
    ctx.lineTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();

    // Детали корпуса
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + w / 2 - 6, y + 4, 12, 10);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + w / 2 - 2, y + 2, 4, 3); // Огни мостика

  } else {
    // Маленький Истребитель TIE Fighter
    ctx.fillStyle = '#94a3b8';
    // Центр кабины
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, 6, 0, Math.PI * 2);
    ctx.fill();

    // Перемычки
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + h / 2);
    ctx.lineTo(x + w - 2, y + h / 2);
    ctx.stroke();

    // Боковые крылья
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, y + 2, 4, h - 4);
    ctx.fillRect(x + w - 4, y + 2, 4, h - 4);
  }

  ctx.restore();
}

// Главный игровой цикл
function gameLoop() {
  if (!isPlaying) return;

  drawSpaceBackground();

  // Движение игрока
  if (keys['ArrowLeft'] || keys['KeyA']) player.x -= player.speed;
  if (keys['ArrowRight'] || keys['KeyD']) player.x += player.speed;
  player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));

  drawPlayer();

  // Спавн вражеских кораблей (больших и маленьких)
  const spawnRate = difficulty === 'extreme' ? 30 : 55;
  if (++enemyTimer % spawnRate === 0) {
    const isLarge = Math.random() < 0.3; // 30% шансов на большой крейсер
    const size = isLarge ? 48 : 28;
    enemies.push({
      x: Math.random() * (canvas.width - size),
      y: -size,
      width: size,
      height: size,
      speed: isLarge ? 1.5 : (difficulty === 'extreme' ? 4 : 2.5),
      type: isLarge ? 'large' : 'small',
      hp: isLarge ? 3 : 1,
      lastShot: 0
    });
  }

  // Спавн восстанавливающих контейнеров (Аптечки / Ремкомплекты)
  if (++powerupTimer % 350 === 0) {
    powerups.push({
      x: Math.random() * (canvas.width - 20),
      y: -20,
      width: 20,
      height: 20,
      speed: 1.5
    });
  }

  // Лазеры игрока
  bullets.forEach((b, bi) => {
    b.y -= b.speed;
    ctx.fillStyle = '#38bdf8'; // Синие лазеры Повстанцев
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#38bdf8';
    ctx.fillRect(b.x, b.y, b.width, b.height);
    ctx.shadowBlur = 0;

    if (b.y < 0) bullets.splice(bi, 1);
  });

  // Враги
  enemies.forEach((enemy, ei) => {
    enemy.y += enemy.speed;
    drawEnemyShip(enemy);

    // Выстрелы врагов
    const shootFreq = difficulty === 'extreme' ? 70 : 130;
    enemy.lastShot++;
    if (enemy.lastShot % shootFreq === 0) {
      playLaserSound(true);
      enemyBullets.push({
        x: enemy.x + enemy.width / 2 - 2,
        y: enemy.y + enemy.height,
        width: 4,
        height: 12,
        speed: 4.5
      });
    }

    // Столкновение игрока с врагом
    if (checkCollision(player, enemy)) {
      player.health -= enemy.type === 'large' ? 30 : 15;
      healthEl.textContent = Math.max(0, player.health);
      enemies.splice(ei, 1);
      if (player.health <= 0) gameOver();
    }

    // Попадание лазера игрока во врага
    bullets.forEach((b, bi) => {
      if (checkCollision(b, enemy)) {
        enemy.hp--;
        bullets.splice(bi, 1);

        if (enemy.hp <= 0) {
          enemies.splice(ei, 1);
          score += enemy.type === 'large' ? 30 : 10;
          scoreEl.textContent = score;
        }
      }
    });

    if (enemy.y > canvas.height) enemies.splice(ei, 1);
  });

  // Вражеские лазеры (Красные)
  enemyBullets.forEach((eb, ebi) => {
    eb.y += eb.speed;
    ctx.fillStyle = '#ef4444';
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#ef4444';
    ctx.fillRect(eb.x, eb.y, eb.width, eb.height);
    ctx.shadowBlur = 0;

    if (checkCollision(eb, player)) {
      player.health -= 10;
      healthEl.textContent = Math.max(0, player.health);
      enemyBullets.splice(ebi, 1);
      if (player.health <= 0) gameOver();
    }

    if (eb.y > canvas.height) enemyBullets.splice(ebi, 1);
  });

  // Ремкомплекты (Бафы)
  powerups.forEach((p, pi) => {
    p.y += p.speed;
    // Отрисовка капсулы здоровья
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(p.x + p.width / 2, p.y + p.height / 2, p.width / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p.x + 8, p.y + 4, 4, 12);
    ctx.fillRect(p.x + 4, p.y + 8, 12, 4);

    if (checkCollision(p, player)) {
      player.health = Math.min(100, player.health + 25);
      healthEl.textContent = player.health;
      powerups.splice(pi, 1);
    }

    if (p.y > canvas.height) powerups.splice(pi, 1);
  });

  requestAnimationFrame(gameLoop);
}

function checkCollision(rect1, rect2) {
  return rect1.x < rect2.x + rect2.width &&
         rect1.x + rect1.width > rect2.x &&
         rect1.y < rect2.y + rect2.height &&
         rect1.y + rect1.height > rect2.y;
}
