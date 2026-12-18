// المشاهد العشرة. الصور والفيديوهات الفعلية تضاف إلى assets/ و videos/؛
// عند غيابها تعرض اللعبة ملصقًا تجريبيًا مرسومًا بالإيموجي.
const SKIP_YOUTUBE_ID = "m7KFeyJigAc";
const SCENES = [
  { id: 1, title: "المشهد 1", gridSize: 3, imageUrl: "assets/scene-01-4k.png", youtubeId: "vvQWJKvrUHA", themeColors: ["#ff595e", "#ffca3a"], emojiHero: "😅", emojiProp: "🧳" },
  { id: 2, title: "المشهد 2", gridSize: 3, imageUrl: "assets/scene-02.webp", youtubeId: "uEzgdsvmahQ", themeColors: ["#8ac926", "#1982c4"], emojiHero: "🤓", emojiProp: "🏫" },
  { id: 3, title: "المشهد 3", gridSize: 3, imageUrl: "assets/scene-03.webp", youtubeId: "eSGEVizeWUk", themeColors: ["#ff7b00", "#8338ec"], emojiHero: "😜", emojiProp: "🛵" },
  { id: 4, title: "المشهد 4", gridSize: 3, imageUrl: "assets/scene-04.jpg", youtubeId: "XXsGMclkC9U", clipStart: 30, clipEnd: 61, themeColors: ["#06d6a0", "#118ab2"], emojiHero: "😎", emojiProp: "🎓" },
  { id: 5, title: "المشهد 5", gridSize: 3, imageUrl: "assets/scene-05.jpg", youtubeId: "nJ9M_JcZOoE", themeColors: ["#ef476f", "#ffd166"], emojiHero: "🤹", emojiProp: "👥" },
  { id: 6, title: "المشهد 6", gridSize: 3, imageUrl: "assets/scene-06.jpg", youtubeId: "PTgyeMbcwqw", clipStart: 15, clipEnd: 75, themeColors: ["#3a86ff", "#8338ec"], emojiHero: "🧞", emojiProp: "🪔" },
  { id: 7, title: "المشهد 7", gridSize: 4, imageUrl: "assets/scene-07.jpg", youtubeId: "VWxUWXOeMY4", clipStart: 90, clipEnd: 120, themeColors: ["#e63946", "#457b9d"], emojiHero: "🕵️", emojiProp: "🕶️" },
  { id: 8, title: "المشهد 8", gridSize: 4, imageUrl: "assets/scene-08.webp", youtubeId: "BH3s-7ox-LY", clipStart: 2, clipEnd: 45, themeColors: ["#f4a261", "#2a9d8f"], emojiHero: "😂", emojiProp: "🐑" },
  { id: 9, title: "المشهد 9", gridSize: 4, imageUrl: null, youtubeId: "DXIEV3tzBQU", clipStart: 15, themeColors: ["#9b5de5", "#f15bb5"], emojiHero: "🎤", emojiProp: "🎶" }
];

// متغيرات حالة اللعبة
let currentIndex = 0;
let gridSize = 3;
let tiles = []; // ترتيب القطع الحالي: tiles[pos] = القطعة الأصلية الموجودة هنا
let selectedPos = null;
let moves = 0;
let seconds = 0;
let timerId = null;
let totalScore = 0;
let streak = 0;
let currentImageDataUrl = "";
let customScene = null;
let demoAnimId = null;
let revealTimeoutId = null;
let isSolved = false;

// عناصر الـ DOM
const puzzleGrid = document.getElementById("puzzle-grid");
const playbackLayer = document.getElementById("playback-layer");
const solvedReveal = document.getElementById("solved-reveal");
const youtubePlayer = document.getElementById("youtube-player");
const sceneVideo = document.getElementById("scene-video");
const demoCanvas = document.getElementById("demo-canvas");
const quoteBanner = document.getElementById("quote-banner");
const confettiCanvas = document.getElementById("confetti-canvas");

const levelLabel = document.getElementById("level-label");
const timerLabel = document.getElementById("timer-label");
const movesLabel = document.getElementById("moves-label");
const totalScoreLabel = document.getElementById("total-score-label");
const streakCount = document.getElementById("streak-count");
const difficultyBadge = document.getElementById("difficulty-badge");

const playControls = document.getElementById("play-controls");
const winPanel = document.getElementById("win-panel");
const roundScoreLabel = document.getElementById("round-score-label");
const movieTitleReveal = document.getElementById("movie-title-reveal");
const copyFeedback = document.getElementById("copy-feedback");

const hintBtn = document.getElementById("hint-btn");
const shuffleBtn = document.getElementById("shuffle-btn");
const nextBtn = document.getElementById("next-btn");
const shareBtn = document.getElementById("share-btn");
const skipBtn = document.getElementById("skip-btn");
const winMessage = document.getElementById("win-message");
const customVideoInput = document.getElementById("custom-video-input");
const previewToast = document.getElementById("preview-toast");
const previewImg = document.getElementById("preview-img");

// ----------------------------------------------------------
// أصوات بسيطة بـ Web Audio API (بتشتغل بدون أي ملفات خارجية)
// ----------------------------------------------------------
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function playTone(freq, duration = 0.08, type = "sine", volume = 0.12) {
  try {
    if (!audioCtx) audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (_) {
    // تجاهل لو المتصفح منع الصوت قبل أول تفاعل
  }
}

function playWinChime() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.18, "triangle", 0.14), i * 85);
  });
}

// ----------------------------------------------------------
// توليد صورة الغلاف للمشهد (من الفيديو الحقيقي أو من مشهد تجريبي)
// ----------------------------------------------------------
function createDemoPoster(scene) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 640, 400);
  grad.addColorStop(0, scene.themeColors[0]);
  grad.addColorStop(1, scene.themeColors[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 400);

  // إطارات سينمائية
  ctx.fillStyle = "rgba(0,0,0,0.75)";
  ctx.fillRect(0, 0, 640, 44);
  ctx.fillRect(0, 356, 640, 44);

  // دوائر ديكور في الخلفية
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.arc(130, 200, 90, 0, Math.PI * 2);
  ctx.arc(510, 190, 110, 0, Math.PI * 2);
  ctx.fill();

  // الشخصيات والإفيه
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "110px sans-serif";
  ctx.fillText(scene.emojiHero, 240, 200);
  ctx.font = "85px sans-serif";
  ctx.fillText(scene.emojiProp, 420, 205);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px Tahoma, Arial";
  ctx.fillText(scene.title, 320, 326);
  ctx.font = "bold 18px Tahoma, Arial";
  ctx.fillText("🎬 حلّ اللغز وشوف المشهد!", 320, 378);

  return canvas.toDataURL("image/png");
}

// سحب فريم حقيقي من ملف فيديو مرفوع (Blob URL)
function extractFrameFromVideo(videoUrl) {
  return new Promise((resolve, reject) => {
    const tempVideo = document.createElement("video");
    tempVideo.src = videoUrl;
    tempVideo.muted = true;
    tempVideo.playsInline = true;

    tempVideo.addEventListener("loadeddata", () => {
      tempVideo.currentTime = Math.min(1.0, (tempVideo.duration || 1) * 0.25);
    });

    tempVideo.addEventListener("seeked", () => {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 400;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.9));
    });

    tempVideo.addEventListener("error", reject);
  });
}

// ----------------------------------------------------------
// بدء وتحميل المشهد
// ----------------------------------------------------------
function getActiveScene() {
  return customScene || SCENES[currentIndex];
}

async function loadScene() {
  stopDemoAnimation();
  clearInterval(timerId);
  clearTimeout(revealTimeoutId);
  isSolved = false;
  selectedPos = null;
  moves = 0;
  seconds = 0;

  const scene = getActiveScene();
  gridSize = scene.gridSize;

  // إعادة ضبط الواجهة
  playbackLayer.classList.add("hidden");
  solvedReveal.classList.add("hidden");
  solvedReveal.classList.remove("is-revealing");
  youtubePlayer.classList.add("hidden");
  youtubePlayer.src = "about:blank";
  sceneVideo.classList.add("hidden");
  sceneVideo.pause();
  demoCanvas.classList.add("hidden");
  winPanel.classList.add("hidden");
  playControls.classList.remove("hidden");
  copyFeedback.classList.add("hidden");

  levelLabel.textContent = customScene ? "مخصص" : `${currentIndex + 1} / ${SCENES.length}`;
  difficultyBadge.textContent = `${gridSize}×${gridSize}`;
  movesLabel.textContent = "0";
  timerLabel.textContent = "00:00";

  if (scene.imageUrl) {
    currentImageDataUrl = scene.imageUrl;
  } else if (scene.youtubeId) {
    currentImageDataUrl = `https://img.youtube.com/vi/${scene.youtubeId}/hqdefault.jpg`;
  } else if (scene.videoUrl) {
    try {
      currentImageDataUrl = await extractFrameFromVideo(scene.videoUrl);
    } catch (_) {
      currentImageDataUrl = createDemoPoster(scene);
    }
  } else {
    currentImageDataUrl = createDemoPoster(scene);
  }

  previewImg.src = currentImageDataUrl;
  setupPuzzle();
  startTimer();
}

function setupPuzzle() {
  const totalTiles = gridSize * gridSize;
  tiles = Array.from({ length: totalTiles }, (_, i) => i);

  // خلط عشوائي مع ضمان إنه ميبقاش محلول من البداية
  do {
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
  } while (checkIsSolved());

  renderGrid();
}

function renderGrid() {
  puzzleGrid.innerHTML = "";
  puzzleGrid.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
  puzzleGrid.style.gridTemplateRows = `repeat(${gridSize}, 1fr)`;

  tiles.forEach((correctIndex, currentPos) => {
    const tile = document.createElement("div");
    tile.className = "tile";
    if (selectedPos === currentPos) {
      tile.classList.add("selected");
    }

    // حساب مكان الجزء الصحيح من الصورة باستخدام background-position
    const row = Math.floor(correctIndex / gridSize);
    const col = correctIndex % gridSize;
    const step = 100 / (gridSize - 1);

    tile.style.backgroundImage = `url("${currentImageDataUrl}")`;
    tile.style.backgroundSize = `${gridSize * 100}% ${gridSize * 100}%`;
    tile.style.backgroundPosition = `${col * step}% ${row * step}%`;

    tile.addEventListener("click", () => handleTileTap(currentPos));
    puzzleGrid.appendChild(tile);
  });
}

function handleTileTap(pos) {
  if (isSolved) return;

  if (selectedPos === null) {
    selectedPos = pos;
    playTone(440, 0.05);
    renderGrid();
    return;
  }

  if (selectedPos === pos) {
    selectedPos = null;
    renderGrid();
    return;
  }

  // تبديل المربعين
  [tiles[selectedPos], tiles[pos]] = [tiles[pos], tiles[selectedPos]];
  selectedPos = null;
  moves++;
  movesLabel.textContent = moves;
  playTone(580, 0.06);

  renderGrid();

  if (checkIsSolved()) {
    onPuzzleSolved();
  }
}

function checkIsSolved() {
  return tiles.every((val, idx) => val === idx);
}

// ----------------------------------------------------------
// عند حل اللغز: حساب السكور + احتفال + تشغيل المشهد
// ----------------------------------------------------------
function onPuzzleSolved() {
  if (isSolved) return;
  isSolved = true;
  clearInterval(timerId);
  streak++;
  streakCount.textContent = streak;

  // حساب السكور حسب السرعة وعدد الحركات + بونص السلسلة
  const baseScore = gridSize === 3 ? 200 : 350;
  const speedBonus = Math.max(0, 120 - seconds * 3);
  const movePenalty = Math.max(0, (moves - gridSize * 2) * 5);
  const roundScore = Math.max(50, baseScore + speedBonus - movePenalty + streak * 25);

  totalScore += roundScore;
  totalScoreLabel.textContent = totalScore;
  roundScoreLabel.textContent = `+${roundScore} نقطة`;

  const scene = getActiveScene();
  movieTitleReveal.textContent = scene.title;
    winMessage.textContent = "✨ اكتمل البازل!";
  nextBtn.textContent = !customScene && currentIndex === SCENES.length - 1
        ? "جولة جديدة 🔁"
    : "المشهد التالي ⬅️";

  // ومضة سريعة على المربعات وبعدها يشتغل المشهد
  document.querySelectorAll(".tile").forEach((t) => t.classList.add("correct-flash"));
  playControls.classList.add("hidden");
  winPanel.classList.remove("hidden");

  // أظهر الصورة الكاملة كحركة انتقال، وابدأ الفيديو فور ضغطة الحل خلفها.
  solvedReveal.src = currentImageDataUrl;
  solvedReveal.classList.remove("hidden");
  solvedReveal.classList.add("is-revealing");
  playSceneMedia(scene);
  revealTimeoutId = setTimeout(() => {
    solvedReveal.classList.add("hidden");
    solvedReveal.classList.remove("is-revealing");
  }, 1100);
  try { playWinChime(); } catch (_) { /* المؤثرات لا توقف النتيجة أو الفيديو */ }
  try { launchConfetti(); } catch (_) { /* المؤثرات لا توقف النتيجة أو الفيديو */ }
}

function onPuzzleSkipped() {
  if (isSolved) return;
  isSolved = true;
  clearInterval(timerId);
  const scene = getActiveScene();
    movieTitleReveal.textContent = `${scene.title} — تم تخطي البازل بدون نقاط`;
  roundScoreLabel.textContent = "+0 نقطة";
    winMessage.textContent = "⏭️ تم تخطي البازل";
  playControls.classList.add("hidden");
  winPanel.classList.remove("hidden");
  playbackLayer.classList.remove("hidden");
  sceneVideo.pause();
  sceneVideo.classList.add("hidden");
  demoCanvas.classList.add("hidden");
  youtubePlayer.classList.remove("hidden");
  youtubePlayer.src = `https://www.youtube-nocookie.com/embed/${SKIP_YOUTUBE_ID}?autoplay=1&playsinline=1`;
}

function playSceneMedia(scene) {
  playbackLayer.classList.remove("hidden");
  quoteBanner.textContent = scene.quote || "🎬 المشهد بعد حل البازل";

  if (scene.youtubeId) {
    sceneVideo.classList.add("hidden");
    demoCanvas.classList.add("hidden");
    youtubePlayer.classList.remove("hidden");
    const clipParams = new URLSearchParams({ autoplay: "1", playsinline: "1" });
    clipParams.set("controls", "1");
    if (scene.clipStart) clipParams.set("start", scene.clipStart);
    if (scene.clipEnd) clipParams.set("end", scene.clipEnd);
    youtubePlayer.src = `https://www.youtube-nocookie.com/embed/${scene.youtubeId}?${clipParams}`;
  } else if (scene.videoUrl) {
    youtubePlayer.classList.add("hidden");
    demoCanvas.classList.add("hidden");
    sceneVideo.classList.remove("hidden");
    sceneVideo.src = scene.videoUrl;
    sceneVideo.currentTime = 0;
    sceneVideo.play().catch(() => {});
  } else {
    // تشغيل أنيميشن ديمو ممتع لو مفيش فيديو MP4 مرفوع لسه
    sceneVideo.classList.add("hidden");
    demoCanvas.classList.remove("hidden");
    startDemoAnimation(scene);
  }
}

function startDemoAnimation(scene) {
  const ctx = demoCanvas.getContext("2d");
  let frame = 0;

  function draw() {
    frame++;
    const w = demoCanvas.width;
    const h = demoCanvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, scene.themeColors[0]);
    grad.addColorStop(1, scene.themeColors[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // حركة اهتزاز كوميدية
    const bounceY = Math.sin(frame * 0.18) * 16;
    const slideX = ((frame * 4) % (w + 160)) - 80;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "110px sans-serif";
    ctx.fillText(scene.emojiHero, w * 0.36, h * 0.46 + bounceY);

    ctx.font = "80px sans-serif";
    ctx.fillText(scene.emojiProp, slideX, h * 0.5);

    demoAnimId = requestAnimationFrame(draw);
  }
  draw();
}

function stopDemoAnimation() {
  if (demoAnimId) {
    cancelAnimationFrame(demoAnimId);
    demoAnimId = null;
  }
}

// ----------------------------------------------------------
// التايمر + Confetti + المشاركة
// ----------------------------------------------------------
function startTimer() {
  timerId = setInterval(() => {
    seconds++;
    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    timerLabel.textContent = `${mins}:${secs}`;
  }, 1000);
}

function launchConfetti() {
  const ctx = confettiCanvas.getContext("2d");
  confettiCanvas.width = confettiCanvas.offsetWidth;
  confettiCanvas.height = confettiCanvas.offsetHeight;

  const colors = ["#ffb703", "#fb8500", "#2ec4b6", "#3a86ff", "#ff006e"];
  const pieces = Array.from({ length: 55 }, () => ({
    x: confettiCanvas.width / 2,
    y: confettiCanvas.height / 2,
    vx: (Math.random() - 0.5) * 10,
    vy: (Math.random() - 0.8) * 10,
    size: Math.random() * 6 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    life: 65
  }));

  function tick() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    let alive = false;
    pieces.forEach((p) => {
      if (p.life <= 0) return;
      alive = true;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25;
      p.life--;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    if (alive) requestAnimationFrame(tick);
  }
  tick();
}

// الأحداث
hintBtn.addEventListener("click", () => {
  previewToast.classList.remove("hidden");
  setTimeout(() => previewToast.classList.add("hidden"), 1800);
});

skipBtn.addEventListener("click", onPuzzleSkipped);

shuffleBtn.addEventListener("click", () => {
  if (!isSolved) {
    setupPuzzle();
    playTone(320, 0.06);
  }
});

nextBtn.addEventListener("click", () => {
  customScene = null;
  if (currentIndex === SCENES.length - 1) {
    currentIndex = 0;
    totalScore = 0;
    streak = 0;
    totalScoreLabel.textContent = "0";
    streakCount.textContent = "0";
  } else {
    currentIndex++;
  }
  loadScene();
});

shareBtn.addEventListener("click", async () => {
  const scene = getActiveScene();
  const shareText = `🎬 مشهد اليوم\n${scene.title}\n⏱️ الوقت: ${timerLabel.textContent} | 🔄 الحركات: ${moves}\n🔥 السكور: ${totalScore}`;
  try {
    await navigator.clipboard.writeText(shareText);
    copyFeedback.classList.remove("hidden");
  } catch (_) {
    alert(shareText);
  }
});

// رفع فيديو MP4 من الجهاز للتجربة الفورية في الميتنج
customVideoInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const blobUrl = URL.createObjectURL(file);
  customScene = {
    id: 99,
    title: `مشهد مخصص: ${file.name.replace(/\.[^/.]+$/, "")}`,
    quote: "🎬 المشهد اشتغل بالصوت والصورة!",
    gridSize: 3,
    videoUrl: blobUrl,
    themeColors: ["#3a86ff", "#8338ec", "#1b1d27"],
    emojiHero: "🎬",
    emojiProp: "🍿"
  };
  loadScene();
});

// تشغيل اللعبة أول مرة
loadScene();
