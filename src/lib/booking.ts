import { originIn } from './pressed';

const NAMESPACE = 'meet';
const LINK = 'mrugesh/meet';
const LAYOUT = 'month_view';
const BRAND = { 'cal-brand': '#DF9E62' };

/** The library does not tell when its script is blocked, so this waits for the script itself. */
const waitForEmbed = (script: HTMLScriptElement) =>
  new Promise<void>((resolve, reject) => {
    script.addEventListener('load', () => resolve());
    script.addEventListener('error', () => {
      // The library adds its script again only when nothing is left of the first try.
      script.remove();
      Reflect.deleteProperty(window, 'Cal');
      reject(new Error('The script of Cal.com did not load'));
    });
  });

const loadCal = async () => {
  const { getCalApi } = await import('@calcom/embed-react');
  const cal = await getCalApi({ namespace: NAMESPACE });
  const script = document.querySelector<HTMLScriptElement>('script[src^="https://app.cal.com/embed/"]');
  if (script) {
    await waitForEmbed(script);
  }
  cal('ui', { cssVarsPerTheme: { light: BRAND, dark: BRAND }, hideEventTypeDetails: false, layout: LAYOUT });
  return cal;
};

const isBookingButton = (event: Event) => originIn(event, '[data-book-meeting]') !== undefined;

const warn = (error: unknown) => {
  console.warn('Could not load the booking calendar', error);
};

/** `leave` opens the booking page itself when the calendar cannot load, for example behind an ad blocker. */
export function installBooking(root: Document, leave = (path: string) => window.location.assign(path)): () => void {
  let loading: ReturnType<typeof loadCal> | undefined;

  const load = () => {
    loading ??= loadCal().catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
    return loading;
  };
  const preload = (event: Event) => {
    if (isBookingButton(event)) {
      load().catch(warn);
    }
  };
  const open = (event: Event) => {
    if (isBookingButton(event)) {
      load()
        .then((cal) => cal('modal', { calLink: LINK, config: { layout: LAYOUT } }))
        .catch((error: unknown) => {
          warn(error);
          leave('/meet');
        });
    }
  };

  root.addEventListener('pointerover', preload);
  root.addEventListener('focusin', preload);
  root.addEventListener('click', open);
  return () => {
    root.removeEventListener('pointerover', preload);
    root.removeEventListener('focusin', preload);
    root.removeEventListener('click', open);
  };
}
