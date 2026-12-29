const MAX_STEP_S = 1 / 20;

/**
 * Calls `step` for each frame while the visitor can see `element`. It rests when the element is off the screen, when the
 * tab is hidden, and when the visitor asks for less motion. A long pause counts as one short step, so a simulation
 * never jumps.
 */
export function whileSeen(element: Element, step: (seconds: number) => void): () => void {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isSeen = false;
  let frame = 0;
  let last = 0;

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    step(Math.min((now - last) / 1000, MAX_STEP_S));
    last = now;
  };
  const update = () => {
    const isLive = isSeen && !calm.matches;
    if (isLive && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!isLive && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting } of entries) {
      isSeen = isIntersecting;
    }
    update();
  });
  observer.observe(element);
  calm.addEventListener('change', update);
  return () => {
    observer.disconnect();
    calm.removeEventListener('change', update);
    isSeen = false;
    update();
  };
}
