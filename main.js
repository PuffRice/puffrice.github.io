const $ = (selector) => document.querySelector(selector);
const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
const hero = $(".hero");
const menu = $("#menu");
const toggle = $(".toggle");
function setMenu(open) {
  menu.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", open);
}
toggle.onclick = () => setMenu(!menu.classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!toggle.contains(e.target)) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("open")) {
    setMenu(false);
    toggle.focus();
  }
});
const reel = $("dialog");
const video = $("video");
$(".play").onclick = () => {
  reel.showModal();
  video.play().catch(() => {});
};
$(".close").onclick = () => reel.close();
reel.onclick = (e) => {
  if (e.target === reel) reel.close();
};
reel.onclose = () => video.pause();

if (motion) {
  if (root.classList.contains("intro")) {
    const start = performance.now();
    const counter = $(".loader span");
    document.querySelectorAll(".shutters i").forEach((el, i) => {
      el.style.animationDelay = 0.65 + 0.04 * Math.abs(i - 4.5) + "s";
    });
    function progress(now) {
      const n = Math.min(100, Math.max(0, Math.floor((now - start) / 6.5)));
      counter.textContent = String(n).padStart(3, "0");
      if (n < 100) requestAnimationFrame(progress);
    }
    requestAnimationFrame(progress);
    setTimeout(() => root.classList.remove("intro"), 1800);
  }
  const role = $(".role span");
  const roles = $(".role").dataset.roles.split("|");
  let index = 0;
  setInterval(() => {
    if (document.hidden || window.scrollY > hero.offsetHeight || reel.open)
      return;
    const next = roles[++index % roles.length];
    role.classList.add("glitch");
    const start = performance.now();
    function decode(now) {
      const count = Math.max(0, Math.floor((now - start) / 15));
      role.textContent =
        next.slice(0, count) +
        next
          .slice(count)
          .replace(/\S/g, () => "#/%<>01*"[Math.floor(Math.random() * 8)]);
      if (count < next.length) requestAnimationFrame(decode);
      else role.classList.remove("glitch");
    }
    requestAnimationFrame(decode);
  }, 2700);

  const scene = $(".scene");
  const canvas = $("canvas");
  const ctx = canvas.getContext("2d");
  const color = getComputedStyle(root).getPropertyValue("--accent");
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    w,
    h;
  function resize() {
    const ratio = Math.min(devicePixelRatio, 1.5);
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.scale(ratio, ratio);
  }
  resize();
  window.addEventListener("resize", resize);
  // Sample the same source photo as the two SVG layers. Emit a bounded
  // number of fragments per frame, even with a high polling rate mouse.
  const source = new Image();
  source.src = $(".portrait image").getAttribute("href");
  const silhouette = new Path2D($("#outline path").getAttribute("d"));
  const sampler = document.createElement("canvas").getContext("2d");
  const lines = [...document.querySelectorAll(".word span")];
  const pieces = [];
  let pending, previous;
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse" || reel.open) return;
      const py = e.clientY + scrollY;
      if (py >= h) {
        resetPointer();
        return;
      }
      pending = { x: e.clientX, y: py };
      tx = (pending.x / w - 0.5) * 14;
      ty = (py / h - 0.5) * 10;
    },
    { passive: true },
  );
  function resetPointer() {
    pending = previous = null;
    tx = ty = 0;
  }
  document.documentElement.addEventListener("pointerleave", resetPointer);
  window.addEventListener("scroll", resetPointer, { passive: true });
  function breakPixels(time) {
    if (!pending) return;
    const start = previous ?? pending;
    const dx = pending.x - start.x,
      dy = pending.y - start.y;
    const distance = Math.hypot(dx, dy);
    const image = $(".portrait image").getBoundingClientRect();
    const bounds = lines.map((line) => line.getBoundingClientRect());
    const grid = 8;
    const amount = Math.min(24, 6 + Math.floor(distance / 4));
    for (let i = 0; i < amount; i++) {
      const t = (i + 1) / amount;
      const left =
        grid * Math.floor((start.x + dx * t + Math.random() * 44 - 22) / grid);
      const top =
        grid * Math.floor((start.y + dy * t + Math.random() * 44 - 22) / grid);
      const size = Math.random() < 0.23 ? grid * 1.5 : grid;
      const sx = ((left - image.left) * 1200) / image.width;
      const sy = ((top - scrollY - image.top) * 800) / image.height;
      const sample =
        source.naturalWidth > 0 && sampler.isPointInPath(silhouette, sx, sy);
      const line = bounds.findIndex(
        (r) =>
          left >= r.left &&
          left < r.right &&
          top - scrollY >= r.top &&
          top - scrollY < r.bottom,
      );
      const tint = line === 0 ? "#f7f6f1" : color;
      pieces.push({
        left,
        top,
        size,
        sx,
        sy,
        crop: sample ? (size * 1200) / image.width : 0,
        tint:
          Math.random() < 0.75 ? tint : Math.random() < 0.5 ? "#fff" : color,
        vx:
          Math.random() * 100 -
          50 -
          Math.sign(dx) * Math.min(32, Math.abs(dx) * 0.15),
        vy: -12 - Math.random() * 53,
        born: time,
        life: 360 + Math.random() * 320,
      });
    }
    if (pieces.length > 180) pieces.splice(0, pieces.length - 180);
    previous = pending;
    pending = null;
  }
  function drawPixels(time) {
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i],
        age = (time - p.born) / p.life;
      if (age >= 1) {
        pieces.splice(i, 1);
        continue;
      }
      const size = Math.ceil(p.size * (1 - age * age));
      ctx.fillStyle = "#090909";
      ctx.globalAlpha = Math.max(0, 0.95 - age * 2.1);
      ctx.fillRect(p.left, p.top, p.size, p.size);
      const travel = 1 - (1 - age) ** 2;
      const left = p.left + Math.round(p.vx * travel);
      const top = p.top + Math.round(p.vy * travel + 24 * age * age);
      ctx.globalAlpha = 0.93 * (1 - age);
      if (p.crop) {
        ctx.drawImage(
          source,
          p.sx,
          p.sy,
          p.crop,
          p.crop,
          left,
          top,
          size,
          size,
        );
      } else {
        ctx.fillStyle = p.tint;
        ctx.fillRect(left, top, size, size);
      }
    }
    ctx.globalAlpha = 1;
  }
  const sparks = Array.from({ length: 100 }, () => ({
    x: Math.random() - 0.5,
    y: Math.random() - 0.44,
    z: Math.random(),
    speed: 0.025 + Math.random() * 0.055,
  }));
  let last = performance.now();
  function frame(t) {
    requestAnimationFrame(frame);
    if (scrollY >= h || reel.open || t - last < 15) return;
    const dt = Math.min(0.06, (t - last) / 1000);
    last = t;
    x += (tx - x) * dt * 5;
    y += (ty - y) * dt * 5;
    breakPixels(t);
    scene.style.setProperty("--x", x.toFixed(2) + "px");
    scene.style.setProperty("--y", y.toFixed(2) + "px");
    scene.style.setProperty("--s", scrollY + "px");
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    for (const point of sparks) {
      point.z = (point.z + dt * point.speed) % 1;
      const k = 0.6 / (1.1 - point.z + (scrollY / h) * 0.25);
      const a = w * 0.5 + (point.x * w - x * 2) * k;
      const b = h * 0.57 + (point.y * h - y * 2) * k;
      if (a < 0 || a > w || b < 0 || b > h) continue;
      ctx.globalAlpha = Math.sin(Math.PI * point.z) * 0.8;
      ctx.beginPath();
      ctx.ellipse(
        a,
        b,
        0.8 * k,
        0.5 * k,
        Math.atan2(point.y, point.x),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    drawPixels(t);
  }
  requestAnimationFrame(frame);
  document.querySelectorAll("article figure").forEach((el) => {
    el.onpointermove = (e) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      el.style.transform = `rotateY(${12 * ((e.clientX - r.left) / r.width - 0.5)}deg) rotateX(${-10 * ((e.clientY - r.top) / r.height - 0.5)}deg)`;
    };
    el.onpointerleave = () => (el.style.transform = "");
  });
}

const photos = $(".photos");
if (photos) {
  const slides = [...photos.children];
  const positions = () =>
    slides.map((slide) => slide.offsetLeft - slides[0].offsetLeft);
  document.querySelectorAll("[data-step]").forEach((button) => {
    button.onclick = () => {
      const points = positions();
      const max = photos.scrollWidth - photos.clientWidth;
      const current = photos.scrollLeft;
      const next =
        button.dataset.step === "1"
          ? current >= max - 2
            ? 0
            : points.find((x) => x > current + 2)
          : (points.reverse().find((x) => x < current - 2) ?? max);
      photos.scrollTo({ left: next, behavior: motion ? "smooth" : "instant" });
    };
  });
}

// Native scrolling drives the rail. Leave the document in normal flow when
// the full timeline can't fit together.
const career = $("#experience");
const panel = $(".career-panel");
const jobs = [...$(".timeline").children];
const count = $(".career-count b");
const travel = jobs.length - 1;
const endProgress = 0.84;
let activeJob = -1;
let scrollDistance = 0;

function updateTimeline() {
  if (!scrollDistance) return;
  const progress = Math.max(
    0,
    Math.min(1, -career.getBoundingClientRect().top / scrollDistance),
  );
  const position = Math.min(travel, (progress * travel) / endProgress);
  const selected = Math.floor(position + 0.08);
  jobs.forEach((job, index) => {
    const fraction = Math.min(1, Math.max(0, position - index));
    job.style.setProperty("--fill", fraction * 100 + "%");
    if (selected === activeJob) return;
    job.classList.toggle("current", selected === index);
    job.classList.toggle("future", index > selected);
    job
      .querySelector("button")
      .setAttribute("aria-expanded", String(selected === index));
    job
      .querySelector(".job-copy")
      .setAttribute("aria-hidden", String(selected !== index));
  });
  if (selected !== activeJob)
    count.textContent = String(selected + 1).padStart(2, "0");
  activeJob = selected;
}

jobs.forEach((job, index) => {
  job.querySelector("button").onclick = () => {
    if (!scrollDistance) return;
    const top = window.scrollY + career.getBoundingClientRect().top;
    window.scrollTo({
      top: top + (scrollDistance * endProgress * index) / travel,
      behavior: "smooth",
    });
  };
});

function sizeTimeline() {
  // Hidden descriptions retain their space so the dots never change position.
  const pin =
    motion && panel.offsetHeight <= document.documentElement.clientHeight;
  career.classList.toggle("pinned", pin);
  scrollDistance = pin ? career.offsetHeight - panel.offsetHeight : 0;
  activeJob = -1;
  jobs.forEach((job) => {
    const button = job.querySelector("button");
    button.disabled = !pin;
    if (!pin) {
      button.removeAttribute("aria-expanded");
      job.querySelector(".job-copy").removeAttribute("aria-hidden");
      job.style.removeProperty("--fill");
    }
  });
  updateTimeline();
}
sizeTimeline();
document.fonts.ready.then(sizeTimeline);
new ResizeObserver(sizeTimeline).observe(panel);
window.addEventListener("resize", sizeTimeline);
window.addEventListener("scroll", updateTimeline, { passive: true });

const journey = $(".journey");
if (journey && motion) {
  const chapters = [...journey.children];
  let dots = [];
  function traceJourney() {
    const bounds = journey.getBoundingClientRect();
    const position = innerHeight * 0.54 - bounds.top;
    journey.style.setProperty(
      "--progress",
      Math.max(0, Math.min(1, position / bounds.height)),
    );
    chapters.forEach((chapter, index) =>
      chapter.classList.toggle("upcoming", position < dots[index]),
    );
  }
  function measureJourney() {
    dots = chapters.map(
      (chapter) =>
        chapter.offsetTop +
        parseFloat(getComputedStyle(chapter, "::before").top) +
        7,
    );
    traceJourney();
  }
  measureJourney();
  new ResizeObserver(measureJourney).observe(journey);
  addEventListener("scroll", traceJourney, { passive: true });
  addEventListener("resize", measureJourney);
}
