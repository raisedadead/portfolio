import { originIn } from './pressed';

const NAMESPACE = 'meet';
const LINK = 'mrugesh/meet';
const LAYOUT = 'month_view';
const BRAND = { 'cal-brand': '#DF9E62' };

const loadCal = async () => {
  const { getCalApi } = await import('@calcom/embed-react');
  const cal = await getCalApi({ namespace: NAMESPACE });
  cal('ui', { cssVarsPerTheme: { light: BRAND, dark: BRAND }, hideEventTypeDetails: false, layout: LAYOUT });
  return cal;
};

const isBookingButton = (event: Event) => originIn(event, '[data-book-meeting]') !== undefined;

const warn = (error: unknown) => {
  console.warn('Could not load the booking calendar', error);
};

export function installBooking(root: Document): () => void {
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
        .catch(warn);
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
