// 背景黑色擴散效果
document.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse") return;

  document.body.style.setProperty(
    "--mouse-x",
    `${event.clientX}px`
  );

  document.body.style.setProperty(
    "--mouse-y",
    `${event.clientY}px`
  );

  document.body.classList.add("mouse-active");
});

// 滑鼠離開網頁，黑色擴散效果消失
document.documentElement.addEventListener("pointerleave", () => {
  document.body.classList.remove("mouse-active");
});

const square = document.querySelector(".cursor-square");

const offsetX = -6;  // 從箭頭尖端往右
const offsetY = -5;  // 從箭頭尖端往下
const followSpeed = 0.1;  // 越小，追得越慢
const rotationSpeed = 20;  // 移動時，每秒旋轉幾度

let x = 0;
let y = 0;
let targetX = 0;
let targetY = 0;
let angle = 0;
let frameId = null;
let lastTime = null;

function draw() {
  if (square.classList.contains("eating")) {
    square.style.transform = "translate(" + targetX + "px, " + targetY + "px) translate(-50%, -50%)";
    return;
  }
  square.style.transform =
    `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${angle}deg)`;
}

function animate(time) {
  const seconds = lastTime === null ? 1 / 60 : (time - lastTime) / 1000;
  lastTime = time;

  // 平滑地追上鼠標
  const step = 1 - Math.pow(1 - followSpeed, seconds * 60);
  x += (targetX - x) * step;
  y += (targetY - y) * step;

  const distance = Math.hypot(targetX - x, targetY - y);

  if (distance >= 0.5) {
    // 還在移動，繼續旋轉
    angle = (angle + rotationSpeed * seconds) % 360;
  } else {
    x = targetX;
    y = targetY;

    // 找到最近的正向角度，例如 80 度會轉到 90 度
    const upright = Math.round(angle / 90) * 90;
    const returnStep = 1 - Math.exp(-8 * seconds);
    angle += (upright - angle) * returnStep;

    if (Math.abs(upright - angle) < 0.2) {
      angle = upright;
      draw();
      frameId = null;
      lastTime = null;
      return;
    }
  }

  draw();
    frameId = requestAnimationFrame(animate);
}
document.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse") {
    hideSquare();
    return;
  }

  targetX = event.clientX + (square.classList.contains("eating") ? 0 : offsetX);
  targetY = event.clientY + (square.classList.contains("eating") ? 0 : offsetY);

  // 第一次移進網頁時，讓正方形直接出現在鼠標旁
  if (square.hidden) {
    x = targetX;
    y = targetY;
    draw();
    square.hidden = false;
  }

  // 啟動動畫，讓正方形追上鼠標並在停下後回正
  if (frameId === null) {
    frameId = requestAnimationFrame(animate);
  }
});

function hideSquare() {
  square.hidden = true;
  cancelAnimationFrame(frameId);
  frameId = null;
  lastTime = null;
}

document.documentElement.addEventListener("pointerleave", hideSquare);
window.addEventListener("blur", hideSquare);



// 跑馬燈：依螢幕寬度補滿兩組文字，每秒移動 34 像素
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const track = document.querySelector(".track");
const sentence = track.firstElementChild;
const progress = document.querySelector(".progress");

function fillTicker() {
  const width = sentence.getBoundingClientRect().width;
  const count = Math.ceil(window.innerWidth / width);
  track.replaceChildren(sentence);
  for (let i = 1; i < count * 2; i++) {
    const copy = sentence.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    track.append(copy);
  }
  track.style.setProperty("--duration", (count * width / 34) + "s");
}

// 閱讀進度從左端 0% 起算，捲到底為 100%
function updateProgress() {
  const page = document.documentElement;
  const distance = page.scrollHeight - page.clientHeight;
  const ratio = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
  progress.style.transform = "scaleX(" + ratio + ")";
}

window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", () => {
  fillTicker();
  updateProgress();
});
window.addEventListener("pageshow", updateProgress);
fillTicker();
document.fonts.ready.then(fillTicker);
updateProgress();

// 開場：逐字解碼，保留已經確定的字母
const word = document.querySelector(".word");
const title = word.textContent;
const symbols = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
if (!reducedMotion.matches) {
  let tick = 0;
  const decode = setInterval(() => {
    tick++;
    word.textContent = [...title].map((letter, i) => {
      if (i < Math.floor(tick / 3)) return letter;
      return symbols[Math.floor(Math.random() * symbols.length)];
    }).join("");
    if (word.textContent === title) clearInterval(decode);
  }, 65);
}

// 選單開關，讓鍵盤與滑鼠都能操作
const toggle = document.querySelector(".toggle");
const menu = document.querySelector(".menu");
const shade = document.querySelector(".shade");
const main = document.querySelector("main");
const brand = document.querySelector(".brand");
function setMenu(open) {
  if (open) resetApple();
  document.body.classList.toggle("menu-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "關閉選單" : "開啟選單");
  menu.inert = !open;
  main.inert = open;
  brand.inert = open;
  if (!open) toggle.focus({ preventScroll: true });
}

toggle.addEventListener("click", () => setMenu(menu.inert));
shade.addEventListener("click", () => setMenu(false));
menu.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !menu.inert) setMenu(false);
});

// 蘋果字元畫：先把原圖縮小取樣，每格亮度對應不同密度的符號
const apple = document.querySelector(".apple");
const photo = apple.querySelector("img");
const canvas = apple.querySelector("canvas");
const context = canvas.getContext("2d");
const glyphs = " .:-=+*#%@";
const cells = [];
let glitchTimer;
let touchTimer;

function sampleApple() {
  const sample = document.createElement("canvas");
  sample.width = 74;
  sample.height = 51;
  const brush = sample.getContext("2d");
  brush.drawImage(photo, 0, 0, sample.width, sample.height);
  const pixels = brush.getImageData(0, 0, sample.width, sample.height).data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 55) continue;
    const index = i / 4;
    cells.push({
      x: (index % sample.width) * 10,
      y: Math.floor(index / sample.width) * 16,
      tone: Math.round(pixels[i] / 255 * (glyphs.length - 1))
    });
  }
  canvas.width = sample.width * 10;
  canvas.height = sample.height * 16;
  context.font = "bold 16px monospace";
  context.textBaseline = "top";
  context.fillStyle = "#f3f5ef";
}

// 每次只替換一部分符號，保留蘋果的輪廓和高光
function renderAscii() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (const cell of cells) {
    const noise = Math.random() < 0.15 ? Math.floor(Math.random() * 5) - 2 : 0;
    const level = Math.max(0, Math.min(glyphs.length - 1, cell.tone + noise));
    context.fillText(glyphs[level], cell.x, cell.y);
  }
}

function showAppleEffect(touch) {
  if (!photo.naturalWidth) return;
  if (!cells.length) {
    try {
      sampleApple();
    } catch (error) {
      // 直接開啟本機檔案時，瀏覽器可能限制讀取像素
      console.warn("請用 Live Server 預覽字元蘋果。", error);
      return;
    }
  }
  renderAscii();
  clearInterval(glitchTimer);
  if (!reducedMotion.matches) glitchTimer = setInterval(renderAscii, 105);
  apple.classList.add("active");
  apple.classList.toggle("tapped", touch);
  apple.classList.toggle("mouse-eat", !touch);
  square.classList.toggle("eating", !touch);
  square.textContent = touch ? "" : "EAT";
}

function resetApple() {
  clearInterval(glitchTimer);
  clearTimeout(touchTimer);
  apple.classList.remove("active", "mouse-eat", "tapped");
  square.classList.remove("eating");
  square.textContent = "";
  draw();
}

// 電腦：輕微視差、懸停切換、離開時恢復原圖
document.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || reducedMotion.matches) return;
  apple.style.setProperty("--dx", (event.clientX / innerWidth - 0.5) * 22 + "px");
  apple.style.setProperty("--dy", (event.clientY / innerHeight - 0.5) * 16 + "px");
});
apple.addEventListener("pointerenter", (event) => {
  if (event.pointerType === "mouse") showAppleEffect(false);
});
apple.addEventListener("pointerleave", (event) => {
  if (event.pointerType === "mouse") resetApple();
});
window.addEventListener("blur", resetApple);

// 手機：輕觸先顯示 EAT，再前往同頁簡介。滑動頁面不會觸發點擊
apple.addEventListener("click", (event) => {
  if (event.pointerType !== "touch" && event.pointerType !== "pen" &&
      !(event.detail > 0 && matchMedia("(hover: none)").matches)) return;
  event.preventDefault();
  clearTimeout(touchTimer);
  showAppleEffect(true);
  touchTimer = setTimeout(() => {
    resetApple();
    location.hash = "intro";
    document.querySelector("#intro").scrollIntoView();
  }, reducedMotion.matches ? 0 : 650);
});

