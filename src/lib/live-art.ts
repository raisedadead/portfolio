/** The time for which the details of a picture may move, on their own or for a pointer. */
export const PLAY_MS = 5000;

/** Hides a picture until its base and all of its pieces are there, so that no hand waits alone for its body. */
async function showWhole(art: HTMLElement) {
  const images = [...art.querySelectorAll('img')].filter(({ complete, loading }) => !complete && loading === 'lazy');
  if (images.length === 0) {
    return;
  }
  art.classList.add('partial');
  await Promise.all(
    images.map(
      (image) =>
        new Promise((resolve) => {
          image.addEventListener('load', resolve, { once: true });
          image.addEventListener('error', resolve, { once: true });
        })
    )
  );
  art.classList.remove('partial');
}

/** Marks each picture as playing when the visitor sees it, and again when the pointer comes to its panel. */
export function playWhenSeen(root: ParentNode): () => void {
  const stops: Array<() => void> = [];
  for (const art of root.querySelectorAll<HTMLElement>('[data-live-art]')) {
    void showWhole(art);
    const panel = art.closest('.slant, .panel, section') ?? art;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const rest = () => {
      clearTimeout(timer);
      timer = undefined;
      art.classList.remove('playing');
    };
    const play = () => {
      if (timer === undefined) {
        art.classList.add('playing');
        timer = setTimeout(rest, PLAY_MS);
      }
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some(({ isIntersecting }) => isIntersecting)) {
          play();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(art);
    panel.addEventListener('pointerenter', play);
    stops.push(() => {
      observer.disconnect();
      panel.removeEventListener('pointerenter', play);
      rest();
    });
  }
  return () => {
    for (const stop of stops) {
      stop();
    }
  };
}

export function installLiveArt(): void {
  let stop: (() => void) | undefined;
  document.addEventListener('astro:before-swap', () => {
    stop?.();
    stop = undefined;
  });
  document.addEventListener('astro:page-load', () => {
    stop = playWhenSeen(document);
  });
}
