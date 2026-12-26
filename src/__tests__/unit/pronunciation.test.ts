import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { installPronunciation } from '@/lib/pronunciation';

const play = vi.fn(() => Promise.resolve());
const created: Array<string> = [];

class FakeAudio {
  currentTime = 7;
  play = play;
  constructor(src: string) {
    created.push(src);
  }
}

describe('installPronunciation', () => {
  beforeEach(() => {
    play.mockClear();
    created.length = 0;
    vi.stubGlobal('Audio', FakeAudio);
    document.body.innerHTML = '<h1>Name</h1><button data-pronounce="/audio/name.mp3"><span>Namaste</span></button>';
  });

  it('does not load the recording before the balloon is pressed', () => {
    const uninstall = installPronunciation(document);
    document.querySelector('h1')!.click();
    expect(created).toEqual([]);
    uninstall();
  });

  it('plays from the start on each press and loads the recording once', () => {
    const uninstall = installPronunciation(document);
    document.querySelector('span')!.click();
    document.querySelector('button')!.click();
    expect(created).toEqual(['/audio/name.mp3']);
    expect(play).toHaveBeenCalledTimes(2);
    uninstall();
  });
});
