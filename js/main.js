const byId = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let quiet = reduced.matches;
try {
  const saved = localStorage.getItem("reduceMotion");
  if (saved !== null) quiet = saved === "true";
} catch {
  // Storage may be unavailable in private browsing.
}
let seed = 345;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function noise() {
  return random() + random() + random() + random() - 2;
}
const layers = Array.from(document.querySelectorAll("#sky canvas"));
const palette = ["#c2d6ff", "#e1ebff", "#ffdb9b", "#b2c7ff"];
function glow(ctx, x, y, r, colour, alpha) {
  const haze = ctx.createRadialGradient(x, y, 0, x, y, r);
  haze.addColorStop(0, colour);
  haze.addColorStop(1, colour + "00");
  ctx.globalAlpha = alpha;
  ctx.fillStyle = haze;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function star(ctx, x, y, r, alpha, bright = false) {
  const colour = palette[Math.floor(random() * palette.length)];
  if (bright) glow(ctx, x, y, r * 6, colour, alpha * 0.32);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function sky() {
  seed = 345;
  const scale = Math.min(devicePixelRatio, 1.5, 2200 / innerWidth);
  const w = innerWidth,
    h = innerHeight * 1.2;
  layers.forEach((canvas, index) => {
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale);
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    const density = [320, 2600, 34000][index];
    for (let i = 0; i < (w * h) / density; i++) {
      star(
        ctx,
        random() * w,
        random() * h,
        [0.28, 0.55, 1][index] + random() * 0.45,
        0.12 + random() * 0.36 + index * 0.14,
        index === 2,
      );
    }
    if (quiet || index !== 0) return;
    // Sample a diagonal band, cutting gaps along winding dust lanes.
    for (let i = 0; i < (w * h) / 92; i++) {
      const x = random() * w;
      const t = x / w;
      const offset = noise() * 0.17;
      const y = h * (0.96 - 0.92 * t + 0.038 * Math.sin(11 * t) + offset);
      const lane = offset - 0.019 * Math.sin(31 * t) - 0.008 * Math.cos(47 * t);
      if (Math.abs(lane) < 0.013 || Math.abs(lane + 0.075) < 0.009) continue;
      star(ctx, x, y, 0.18 + random() * 0.48, 0.08 + random() * 0.32);
    }
  });
  if (quiet) return;
  const dust = byId("clouds");
  dust.width = w;
  dust.height = h;
  const ctx = dust.getContext("2d");
  for (let i = 0; i < 530; i++) {
    const t = random();
    const y = h * (0.96 - 0.92 * t + 0.038 * Math.sin(11 * t) + noise() * 0.13);
    glow(ctx, t * w, y, (35 + random() * 118) * Math.min(1, w / 920), "#897bcd", 0.014);
  }
}
function drawSpiral(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(canvas.width / 1000, 0, 0, canvas.height / 1000, canvas.width / 2, canvas.height / 2);
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, 0, 0, 480, "#6860ce", 0.23);
  glow(ctx, 0, 0, 185, "#f4ad76", 0.34);
  glow(ctx, 0, 0, 68, "#fff2db", 0.64);
  // Bake the stars into the rotating disc to keep them on its arms.
  const count = 25500;
  for (let i = 0; i < count; i++) {
    const t = random();
    const r = 12 + 430 * t;
    const theta = ((i % 3) * Math.PI * 2) / 3 + 5.7 * Math.sqrt(t) + noise() * 0.26;
    const spread = 12 + 42 * t;
    const x = r * Math.cos(theta) + noise() * spread;
    const y = r * Math.sin(theta) + noise() * spread;
    if (x * x + y * y > 245000) continue;
    const fade = Math.min(1, 0.12 + t * 3.6);
    if (i % 26 === 0)
      glow(ctx, x, y, 24 + random() * 35, t < 0.27 ? "#ffb571" : "#7882fd", 0.052 * (1 - t) * fade);
    star(
      ctx,
      x,
      y,
      0.42 + random() ** 3 * 2.05,
      fade * (1 - t ** 3) * (0.16 + random() * 0.8),
      i % 155 === 0,
    );
  }
  for (const [arm, t] of [
    [0, 0.58],
    [1, 0.72],
    [2, 0.54],
  ]) {
    const theta = (arm * 2 * Math.PI) / 3 + 5.7 * Math.sqrt(t);
    const radius = 12 + 430 * t;
    const x = radius * Math.cos(theta),
      y = radius * Math.sin(theta);
    glow(ctx, x, y, 48, "#ff9040", 0.55);
    glow(ctx, x, y, 15, "#ffe2b4", 0.9);
    star(ctx, x, y, 6, 1, true);
  }
}
let spiralReady = false;
const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) entry.target.classList.toggle("in-view", entry.isIntersecting);
});
observer.observe(document.querySelector(".disc"));
observer.observe(document.querySelector("footer"));
let frame = 0;
function parallax() {
  frame = 0;
  const distance = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const shift = quiet ? 0 : Math.min(1, Math.max(0, scrollY / distance)) * innerHeight;
  layers.forEach((canvas, index) => {
    canvas.style.transform = "translateY(" + -shift * [0.015, 0.043, 0.085][index] + "px)";
  });
}
function update() {
  if (!quiet && !frame) frame = requestAnimationFrame(parallax);
}
window.addEventListener("scroll", update, { passive: true });
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    sky();
    parallax();
  }, 150);
});
function drawHorizon() {
  const width = 2048,
    height = 1024;
  const terrain = new Float32Array(width * height);
  const colours = new Float32Array(width * height);
  for (let step = 128; step >= 1; step /= 2) {
    const cols = width / step;
    const grid = Float32Array.from({ length: cols * (height / step + 1) }, () => random() - 0.5);
    for (let y = 0; y < height; y++) {
      const row = Math.floor(y / step) * cols;
      let v = (y % step) / step;
      v = v * v * (3 - 2 * v);
      for (let x = 0; x < width; x++) {
        const a = row + Math.floor(x / step),
          b = row + ((Math.floor(x / step) + 1) % cols);
        let u = (x % step) / step;
        u = u * u * (3 - 2 * u);
        const val =
          (1 - v) * (grid[a] * (1 - u) + grid[b] * u) +
          v * (grid[a + cols] * (1 - u) + grid[b + cols] * u);
        const index = y * width + x;
        terrain[index] += val * step ** 0.58 * 0.43;
        colours[index] += val * (step > 8 ? 0.29 : 0.16);
      }
    }
  }
  // Reuse the terrain height map for the footer.
  const horizon = byId("horizon").getContext("2d");
  const landscape = horizon.createImageData(1800, 320);
  for (let x = 0; x < 1800; x++) {
    const top = 48 + (x - 900) ** 2 / 6100 + terrain[x] * 0.56;
    for (let y = 0; y < 320; y++) {
      const depth = y - top;
      const index = (y * 1800 + x) * 4;
      const row = Math.floor(45 * Math.sqrt(Math.max(0, depth)));
      const pos = row * width + x;
      const relief = terrain[pos] - terrain[pos + 1] + colours[pos];
      const light = Math.exp(-Math.abs(depth) / 38);
      const value = depth < 0 ? 90 : 9 + light * (66 + relief * 45) + relief * 6;
      landscape.data[index] = value;
      landscape.data[index + 1] = value * 1.14;
      landscape.data[index + 2] = value * 1.42;
      landscape.data[index + 3] = depth < 0 ? Math.exp(depth / 9) * 155 : 255;
    }
  }
  horizon.putImageData(landscape, 0, 0);
}
drawHorizon();
// Position each silver text mask in page coordinates so lighting spans gaps.

const glowTargets = [];
document.querySelectorAll("a,h1,h2,p,h3").forEach((element) => {
  if (element.querySelector("a")) return;
  if (!element.classList.contains("pill")) {
    const shine = document.createElement("span");
    shine.className = "shine";
    shine.setAttribute("aria-hidden", "true");
    shine.textContent = element.textContent.trim();
    element.classList.add("lit");
    element.append(shine);
    glowTargets.push(shine);
  } else {
    element.addEventListener("pointermove", (event) => {
      if (quiet || event.pointerType === "touch") return;
      const box = element.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      element.style.setProperty("--x", x + "px");
      element.style.setProperty("--y", y + "px");
      element.style.setProperty("--dx", (x / box.width - 0.5) * 15 + "px");
      element.style.setProperty("--dy", (y / box.height - 0.5) * 12 + "px");
    });
  }
});
// Reuse a small pool of exhaust sparks. Only the spacecraft emits them.
const shipMode = matchMedia("(hover: hover) and (pointer: fine) and (forced-colors: none)");
const sparks = [];
let lastSpark = 0;
let sparkIndex = 0;
function clearTrail() {
  for (const spark of sparks) spark.getAnimations().forEach((animation) => animation.cancel());
}
function emitSpark(event) {
  if (!shipMode.matches || event.target.closest("a,button,summary")) return;
  if (event.timeStamp - lastSpark < 14) return;
  lastSpark = event.timeStamp;
  if (!sparks[sparkIndex]) {
    const spark = document.createElement("i");
    spark.className = "exhaust";
    spark.setAttribute("aria-hidden", "true");
    document.body.append(spark);
    sparks.push(spark);
  }
  const spark = sparks[sparkIndex];
  sparkIndex = (sparkIndex + 1) % 18;
  spark.style.left = event.clientX + 12 + "px";
  spark.style.top = event.clientY + 12 + "px";
  spark.animate(
    [
      { opacity: 0.85, transform: "scale(1)" },
      { opacity: 0, transform: "translate(10px,10px) scale(.15)", background: "#ff8844" },
    ],
    240,
  );
}
document.addEventListener("pointerover", (event) => {
  if (event.target.closest("a,button,summary")) clearTrail();
});
let pointer = null;
let glowFrame = 0;
function updateGlow() {
  glowFrame = 0;
  if (!pointer) return;
  const { x, y } = pointer;
  const bounds = glowTargets.map((target) => target.getBoundingClientRect());

  glowTargets.forEach((target, index) => {
    const box = bounds[index];
    const near = x > box.left - 110 && x < box.right + 110 && y > box.top - 110 && y < box.bottom + 110;
    if (near) {
      target.style.setProperty("--x", x - box.left + "px");
      target.style.setProperty("--y", y - box.top + "px");
    }
    if (target.classList.contains("shine")) target.classList.toggle("active", near);
  });
}
function requestGlow() {
  if (pointer && !glowFrame) glowFrame = requestAnimationFrame(updateGlow);
}
function clearGlow() {
  clearTrail();
  pointer = null;

  glowTargets.forEach((target) => target.classList.remove("active"));
}
document.addEventListener("pointermove", (event) => {
  if (quiet || event.pointerType === "touch") return;
  emitSpark(event);
  pointer = { x: event.clientX, y: event.clientY };
  requestGlow();
});
document.documentElement.addEventListener("pointerleave", clearGlow);
window.addEventListener("blur", clearGlow);
window.addEventListener("scroll", requestGlow, { passive: true });
window.addEventListener("resize", requestGlow);
const meteor = byId("meteor");
let timer;
function schedule(ms) {
  clearTimeout(timer);
  if (quiet || document.hidden) return;
  timer = setTimeout(() => {
    const angle = 22 + random() * 19;
    const distance = Math.min(innerWidth * 0.5, 220 + random() * 240);
    meteor.style.left = 48 + random() * 45 + "%";
    meteor.style.top = 5 + random() * 38 + "%";
    meteor.animate(
      [
        { transform: "rotate(-" + angle + "deg) scaleX(.2)", opacity: 0 },
        { opacity: 0.95, offset: 0.28 },
        {
          transform: "rotate(-" + angle + "deg) translateX(-" + distance + "px) scaleX(1.15)",
          opacity: 0,
        },
      ],
      { duration: 850 + random() * 420, easing: "ease-out" },
    );
    schedule(8000 + random() * 9000);
  }, ms);
}
document.addEventListener("visibilitychange", () => schedule(8000));
const effects = byId("effects");
function applyMotion() {
  document.documentElement.classList.toggle("quiet", quiet);
  effects.textContent = quiet ? "Enable motion" : "Reduce motion";
  clearGlow();
  meteor.getAnimations().forEach((animation) => animation.cancel());
  schedule(3600);
  sky();
  if (!quiet && !spiralReady) {
    drawSpiral(byId("spiral"));
    spiralReady = true;
  }
  parallax();
}
effects.hidden = false;
effects.onclick = () => {
  quiet = !quiet;
  try {
    localStorage.setItem("reduceMotion", String(quiet));
  } catch {
    // Keep the setting for this page even when storage is unavailable.
  }
  applyMotion();
};
reduced.addEventListener("change", () => {
  quiet = reduced.matches;
  applyMotion();
});
applyMotion();
