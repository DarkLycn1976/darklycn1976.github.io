/**
 * Plays the attack scenes made by Scenario.astro: something travels from one
 * place to another, and the place it reaches changes. Each step is also a
 * button. With reduced motion a scene only changes when a step is chosen.
 */
import type { Step } from "@/data/scenarios";

/** Milliseconds: the journey, and how long each step stays */
const JOURNEY = 950;
const HOLD = 3800;

const still = matchMedia("(prefers-reduced-motion: reduce)");

function play(scene: HTMLElement, signal: AbortSignal) {
  const items = [...scene.querySelectorAll<HTMLElement>("[data-step]")];
  const steps = items.map(item => JSON.parse(item.dataset.step!) as Step);
  const places = [...scene.querySelectorAll<HTMLElement>(".place")];
  const packet = scene.querySelector<HTMLElement>(".packet")!;
  const rail = scene.querySelector<HTMLElement>(".rail")!;
  const wire = scene.querySelector<HTMLElement>(".wire")!;
  const toggle = scene.querySelector<HTMLButtonElement>(".toggle")!;

  let current = -1;
  let wanted = !still.matches;
  let visible = false;
  let arrival = 0;
  let next = 0;

  const buttons = items.map((item, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.textContent!.trim();
    button.addEventListener("click", () => {
      show(i);
    });
    item.replaceChildren(button);
    return button;
  });

  /** Every mark left up to and including this step */
  function marksUpTo(last: number) {
    for (const [i, place] of places.entries()) {
      const mark = steps
        .slice(0, last + 1)
        .findLast(step => step.mark?.[0] === i)?.mark;
      if (place.dataset.mark !== mark?.[1]) {
        if (mark) place.dataset.mark = mark[1];
        else delete place.dataset.mark;
      }
      place.querySelector(".mark")!.textContent = mark?.[2] ?? "";
    }
  }

  function show(index: number) {
    clearTimeout(arrival);
    clearTimeout(next);
    current = index;
    const { from, to, wire: text } = steps[index];
    for (const [i, button] of buttons.entries()) {
      if (i === index) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    }
    const code = document.createElement("span");
    code.textContent = text;
    wire.replaceChildren(code);
    for (const place of places) delete place.dataset.busy;
    delete packet.dataset.moving;
    delete rail.dataset.way;

    if (still.matches) {
      marksUpTo(index);
    } else {
      marksUpTo(index - 1);
      packet.style.setProperty("--at", String(from));
      void packet.offsetWidth;
      if (from === to) places[to].dataset.busy = "";
      else {
        const way = String(Math.sign(to - from));
        packet.style.setProperty("--way", way);
        rail.dataset.way = way;
        packet.dataset.moving = "";
        packet.style.setProperty("--at", String(to));
      }
      arrival = window.setTimeout(() => {
        delete packet.dataset.moving;
        delete rail.dataset.way;
        marksUpTo(index);
      }, JOURNEY);
    }
    update();
  }

  function update() {
    const playing = wanted && visible && !document.hidden;
    clearTimeout(next);
    scene.toggleAttribute("data-playing", playing);
    toggle.textContent = wanted ? "Pause" : "Play";
    if (!playing) return;
    if (current < 0) show(0);
    else
      next = window.setTimeout(
        () => show((current + 1) % steps.length),
        HOLD + (current === steps.length - 1 ? 1800 : 0)
      );
  }

  scene.style.setProperty("--hold", `${HOLD}ms`);
  toggle.hidden = still.matches;
  toggle.addEventListener("click", () => {
    wanted = !wanted;
    update();
  });
  if (still.matches) show(0);

  const seen = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      update();
    },
    { threshold: 0.35 }
  );
  seen.observe(scene);
  document.addEventListener("visibilitychange", update, { signal });
  signal.addEventListener("abort", () => {
    seen.disconnect();
    clearTimeout(arrival);
    clearTimeout(next);
  });
}

let leave: AbortController | undefined;

document.addEventListener("astro:before-swap", () => leave?.abort());
document.addEventListener("astro:page-load", () => {
  leave?.abort();
  leave = new AbortController();
  for (const scene of document.querySelectorAll<HTMLElement>(".scene"))
    play(scene, leave.signal);
});
