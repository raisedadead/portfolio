import { originIn } from './pressed';

export function installPronunciation(root: Document): () => void {
  let recording: HTMLAudioElement | undefined;

  const play = (event: Event) => {
    const source = originIn(event, '[data-pronounce]')?.dataset.pronounce;
    if (!source) {
      return;
    }
    recording ??= new Audio(source);
    recording.currentTime = 0;
    recording.play().catch((error: unknown) => {
      console.warn('Could not play the pronunciation', error);
    });
  };

  root.addEventListener('click', play);
  return () => root.removeEventListener('click', play);
}
