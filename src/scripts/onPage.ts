/**
 * Runs setup once for every page shown, with a signal that ends when the page
 * is left. The router announces a page only after its scripts have loaded, so
 * someone who leaves early gets that announcement on the next page, as a second
 * one: the page is already set up then, and must not be started again.
 */
export function onPage(setup: (signal: AbortSignal) => void) {
  let leave: AbortController | undefined;
  let shown: HTMLElement | undefined;

  document.addEventListener("astro:before-swap", () => leave?.abort());
  document.addEventListener("astro:page-load", () => {
    // Every page brings its own body
    if (shown === document.body) return;
    shown = document.body;
    leave?.abort();
    leave = new AbortController();
    setup(leave.signal);
  });
}
