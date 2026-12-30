/**
 * Movement shared by every page. CSS in global.css plays the entrances; this
 * holds back what is below the screen until it scrolls into view. Without
 * scripts, or with reduced motion, everything is simply there.
 */
const ENTERING =
  "[data-enter], .app-prose > :is(h2, h3, ul, ol, div, figure, blockquote)";
const NOISE = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/<>#";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Calls step with 0 to 1 over the given time */
function run(ms: number, signal: AbortSignal, step: (at: number) => void) {
  const start = performance.now();
  const tick = (now: number) => {
    if (signal.aborted) return;
    const at = clamp((now - start) / ms);
    step(at);
    if (at < 1) requestAnimationFrame(tick);
  };
  step(0);
  requestAnimationFrame(tick);
}

/** Letters settle from left to right, like a code being solved */
function decode(element: Element, signal: AbortSignal) {
  const text = element.textContent!;
  run(250 + text.length * 22, signal, at => {
    element.textContent = [...text]
      .map((letter, i) =>
        letter === " " || i < at * text.length
          ? letter
          : NOISE[Math.floor(Math.random() * NOISE.length)]
      )
      .join("");
    if (at === 1) element.textContent = text;
  });
}

function count(element: Element, signal: AbortSignal) {
  const total = Number(element.textContent);
  run(1100, signal, at => {
    element.textContent = String(Math.round(total * (1 - (1 - at) ** 3)));
  });
}

function enterOnScroll(signal: AbortSignal) {
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (target.matches("[data-decode]")) decode(target, signal);
      else if (target.matches("[data-count]")) count(target, signal);
      else {
        (target as HTMLElement).style.animationDelay = `${order++ * 70}ms`;
        target.classList.remove("unseen");
      }
    }
  });
  for (const element of document.querySelectorAll(ENTERING)) {
    const below = element.getBoundingClientRect().top >= innerHeight;
    if (!below && element.checkVisibility()) continue;
    element.classList.add("unseen");
    observer.observe(element);
  }
  for (const element of document.querySelectorAll(
    "[data-decode], [data-count]"
  ))
    observer.observe(element);
  signal.addEventListener("abort", () => observer.disconnect());
}

/** The strip of findings runs faster while the page scrolls */
function hurryTicker(signal: AbortSignal) {
  const [strip] =
    document.querySelector("[data-ticker]")?.getAnimations() ?? [];
  if (!strip) return;
  let from = scrollY;
  let rate = 1;
  let frame = 0;
  const settle = () => {
    rate += (1 - rate) * 0.06;
    strip.playbackRate = rate;
    frame = rate > 1.02 && !signal.aborted ? requestAnimationFrame(settle) : 0;
  };
  addEventListener(
    "scroll",
    () => {
      rate = Math.min(7, rate + Math.abs(scrollY - from) / 40);
      from = scrollY;
      frame ||= requestAnimationFrame(settle);
    },
    { passive: true, signal }
  );
}

/** Eyes look at the pointer, letters lean towards it, rows light up under it */
function follow(signal: AbortSignal) {
  const eyes = document.querySelectorAll<SVGElement>(".eyes");
  const letters = document.querySelectorAll<HTMLElement>(".letter");
  let queued = false;
  addEventListener(
    "pointermove",
    ({ clientX: x, clientY: y, target, pointerType }) => {
      if (pointerType === "touch" || queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        for (const eye of eyes) {
          const box = eye.getBoundingClientRect();
          const dx = x - box.left - box.width / 2;
          const dy = y - box.top - box.height / 2;
          const far = Math.hypot(dx, dy) || 1;
          const pull = Math.min(1, far / 200);
          eye.style.setProperty("--look-x", `${(dx / far) * pull * 2.4}px`);
          eye.style.setProperty("--look-y", `${(dy / far) * pull * 1.2}px`);
        }
        for (const letter of letters) {
          const box = letter.getBoundingClientRect();
          const far = Math.hypot(
            x - box.left - box.width / 2,
            y - box.top - box.height / 2
          );
          const near = clamp(1 - far / (box.height * 0.95));
          letter.style.setProperty("--near", near.toFixed(3));
        }
        const lit = (target as Element).closest?.<HTMLElement>(".row, .field");
        if (lit) {
          const box = lit.getBoundingClientRect();
          lit.style.setProperty("--x", `${x - box.left}px`);
          lit.style.setProperty("--y", `${y - box.top}px`);
        }
      });
    },
    { passive: true, signal }
  );
}

/** Now and then, the eyes blink */
function blink(signal: AbortSignal) {
  const timer = setInterval(() => {
    if (document.hidden) return;
    for (const eye of document.querySelectorAll(".eyes"))
      eye.animate([{}, { scale: "1 0.08" }, {}], {
        duration: 220,
        easing: "ease-in-out",
      });
  }, 5200);
  signal.addEventListener("abort", () => clearInterval(timer));
}

function progress(signal: AbortSignal) {
  const bar = document.querySelector<HTMLElement>("#progress");
  if (!bar) return;
  const show = () => {
    const { scrollHeight, clientHeight, scrollTop } = document.documentElement;
    bar.style.scale = `${clamp(scrollTop / (scrollHeight - clientHeight || 1))} 1`;
  };
  show();
  addEventListener("scroll", show, { passive: true, signal });
  addEventListener("resize", show, { signal });
}

let leave: AbortController | undefined;

document.addEventListener("astro:before-swap", () => leave?.abort());
document.addEventListener("astro:page-load", () => {
  leave?.abort();
  leave = new AbortController();
  const { signal } = leave;
  progress(signal);
  if (reduced.matches) return;
  enterOnScroll(signal);
  hurryTicker(signal);
  follow(signal);
  blink(signal);
});
