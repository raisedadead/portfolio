import { originIn } from './pressed';

const SHOW_AFTER_PX = 200;

const update = () => {
  const button = document.querySelector<HTMLElement>('[data-scroll-top]');
  if (button) {
    button.hidden = window.scrollY < SHOW_AFTER_PX;
  }
};

const scrollUp = (event: Event) => {
  if (originIn(event, '[data-scroll-top]')) {
    window.scrollTo({ top: 0 });
  }
};

export function installScrollTop(): () => void {
  update();
  window.addEventListener('scroll', update, { passive: true });
  document.addEventListener('astro:page-load', update);
  document.addEventListener('click', scrollUp);
  return () => {
    window.removeEventListener('scroll', update);
    document.removeEventListener('astro:page-load', update);
    document.removeEventListener('click', scrollUp);
  };
}
