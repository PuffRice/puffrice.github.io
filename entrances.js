// Content is readable without JS. Animate each element once as it enters.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (
    reduced.matches ||
    !window.IntersectionObserver ||
    !Element.prototype.animate
  )
    return;

  const clients = document.querySelector(".clients");
  if (clients) {
    const strip = clients.querySelector(".logo-set");
    const copy = strip.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    strip.after(copy);
    clients.classList.add("moving");
    const toggle = clients.querySelector("button");
    toggle.onclick = () => {
      const paused = clients.classList.toggle("paused");
      toggle.setAttribute(
        "aria-label",
        paused ? "Resume client logos" : "Pause client logos",
      );
    };
  }

  const ease = "cubic-bezier(.42, 0, .16, 1)";
  const active = new Set();
  function animate(el, from, delay = 0, duration = 790) {
    const end = { opacity: 1 };
    if (from.translate) end.translate = "0 0";
    if (from.scale) end.scale = "1";
    if (from.clipPath) end.clipPath = "inset(-5% -8% -5% -8%)";
    const effect = el.animate([{ opacity: 0, ...from }, end], {
      duration,
      delay,
      easing: ease,
      fill: "backwards",
    });
    active.add(effect);
    effect.onfinish = () => active.delete(effect);
    return effect;
  }
  function rise(el, delay = 0) {
    animate(el, { translate: "0 26px" }, delay);
  }
  function unveil(el, delay = 0) {
    animate(
      el,
      { clipPath: "inset(0% 100% 0% 0%)", translate: "0 12px" },
      delay,
      950,
    );
  }
  function words(el) {
    const text = el.textContent;
    const fragments = text.split(" ");
    const delay = el.tagName === "P" ? 450 : 50;
    const interval = Math.min(42, 1050 / fragments.length);
    const content = document.createDocumentFragment();
    fragments.forEach((word, i) => {
      const span = document.createElement("span");
      span.className = "bio-word";
      span.textContent = word;
      if (i) content.append(" ");
      content.append(span);
    });
    el.replaceChildren(content);
    [...el.children].forEach((word, i) => {
      animate(
        word,
        { translate: "0 .68em", clipPath: "inset(0% -8% 96% -8%)" },
        delay + i * interval,
        560,
      );
    });
  }

  function countUp(el, index) {
    const counter = el.querySelector("strong");
    const value = counter.textContent;
    const parts = value.match(/^(\d+)(.*)$/);
    if (!parts) return rise(el);
    const [, digits, suffix] = parts;
    const start = performance.now() + index * 120;
    rise(el, index * 120);
    // The final value stays in the document, reserving its width.
    counter.setAttribute("aria-label", value);
    counter.classList.add("counting");
    function draw(now) {
      const t = Math.max(0, Math.min(1, (now - start) / 1550));
      if (t >= 1 || reduced.matches) {
        counter.classList.remove("counting");
        counter.removeAttribute("data-display");
        counter.removeAttribute("aria-label");
        return;
      }
      const n = Math.round(+digits * (1 - Math.pow(1 - t, 3)));
      counter.dataset.display = String(n).padStart(digits.length, "0") + suffix;
      requestAnimationFrame(draw);
    }
    draw(start);
  }
  const triggers = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const start = triggers.get(target);
        triggers.delete(target);
        target.classList.remove("await-entry");
        start?.();
      }
    },
    { rootMargin: "0px 0px -4% 0px" },
  );
  function watch(selector, play) {
    document.querySelectorAll(selector).forEach((el, i) => {
      el.classList.add("await-entry");
      triggers.set(el, () => play(el, i));
      observer.observe(el);
    });
  }
  watch(".label", (el) => {
    animate(el, { translate: "-14px 0" }, 0, 650);
    const number = el.querySelector("b");
    if (!number) return;
    animate(
      number,
      { translate: "0 80%", clipPath: "inset(0% -10% 100% -10%)" },
      40,
      680,
    );
  });
  watch(".wrap h2.big,.journey-quote,.case-title h1,.case-photos h2", (el) =>
    animate(
      el,
      { translate: "0 .4em", clipPath: "inset(0% -8% 100% -8%)" },
      70,
      850,
    ),
  );
  watch(".bio h2,.bio p", words);
  watch(".bio img", (el) =>
    animate(el, { scale: ".84", translate: "0 20px" }, 30, 1100),
  );
  watch(".stats > div", countUp);
  watch(".clients h3,.project-index,.email,.case-title p,.next-case", (el) =>
    rise(el),
  );
  watch(".logo-window", (el) => animate(el, { scale: ".96" }, 60, 900));
  watch(".chapter", (el) => animate(el, { translate: "-24px 0" }));
  watch(".year-photo,.case-photos .case-image", (el) => unveil(el));
  watch("article figure", (el) =>
    animate(
      el,
      { clipPath: "inset(0% 0% 96% 0%)", translate: "0 16px" },
      0,
      980,
    ),
  );
  watch("article > div,.case-info section", (el) =>
    [...el.children].forEach((child, i) => rise(child, 90 + i * 85)),
  );
  watch(".services li", (el) => {
    animate(el.querySelector("svg"), { scale: ".5" }, 60);
    rise(el.querySelector("div"), 120);
  });
  watch(".skill-row", (el) => {
    rise(el.firstElementChild);
    el.querySelectorAll("li").forEach((tool, i) =>
      animate(tool, { translate: "0 22px", scale: ".88" }, 80 + i * 85),
    );
  });
  watch(".membership,.workflow li,.photos figure,.social a", (el) => {
    const order = [...el.parentElement.children].indexOf(el);
    rise(el, Math.max(0, order) * 90);
  });
  watch(".timeline", (el) =>
    el
      .querySelectorAll("h3")
      .forEach((heading, i) => rise(heading, 100 + i * 100)),
  );
  watch(".gallery-head>div,.foot", (el) => rise(el, 110));
  reduced.addEventListener("change", () => {
    if (!reduced.matches) return;
    observer.disconnect();
    triggers.forEach((_, el) => el.classList.remove("await-entry"));
    triggers.clear();
    active.forEach((effect) => effect.finish());
    clients?.classList.remove("moving");
    clients?.querySelector(".logo-set[aria-hidden]")?.remove();
  });
})();
