import { useRef } from 'react';

import CalButton from '@/components/cal-embed';
import { Burst } from '@/components/comic/burst';
import { CustomLink as Link } from '@/components/custom-link';

const buttonClasses = 'inline-flex h-14 items-center justify-center px-7 text-xl sm:text-2xl';

export const Profile: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement>(null);

  const playPronunciation = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch((error: unknown) => {
        console.warn('Could not play the pronunciation', error);
      });
    }
  };

  return (
    <section
      aria-label='Introduction'
      className='panel halftone-rise overflow-hidden [--focus:50%_68%] [--panel:var(--color-hero-red)] lg:[--focus:76%_64%]'
    >
      <div className='speed-lines' aria-hidden='true' />
      <audio
        ref={audioRef}
        src='/audio/mrugesh-pronunciation.mp3'
        preload='auto'
        aria-label="Pronunciation of Mrugesh's name"
      >
        <track kind='captions' src='/audio/mrugesh-pronunciation.vtt' srcLang='en' label='English' default />
      </audio>
      <div className='relative px-5 pb-8 sm:px-8 sm:pb-10'>
        <p className='caption-box -mt-[3px] -ml-[calc(1.25rem+3px)] inline-block px-3 py-1.5 text-sm sm:-ml-[calc(2rem+3px)] sm:text-base'>
          mrugesh.dev — Est. 2012
        </p>
        <h1 className='title-ink text-display-xl mt-6 text-center leading-[0.95]'>
          <button
            type='button'
            onClick={playPronunciation}
            className='comic-focus m-0 cursor-pointer border-none bg-transparent p-0 uppercase'
            style={{ font: 'inherit', color: 'inherit', letterSpacing: 'inherit', textShadow: 'inherit' }}
            aria-label="Listen to the pronunciation of Mrugesh's name"
          >
            {'Mrugesh Mohapatra'.toLowerCase()}
          </button>
        </h1>

        <div className='mt-8 grid items-end gap-8 lg:grid-cols-[1.1fr_1fr]'>
          <div className='order-2 flex flex-col items-start gap-5 lg:order-1 lg:pb-10'>
            <div className='caption-box px-4 py-3'>
              <h2 className='text-display-sm font-lettering font-bold tracking-normal text-ink'>
                dad • dev//ops • open-source
              </h2>
              <p className='mt-1 text-base sm:text-lg'>
                Principal Maintainer — Open Source & Infra,{' '}
                <Link
                  href='https://www.freecodecamp.org/news/team#:~:text=around%20the%20world.-,Mrugesh%20Mohapatra,-from%20Bengaluru%2C%20India'
                  className='text-hero-blue underline decoration-2 underline-offset-4 hover:bg-ink hover:text-white'
                  aria-label='freecodecamp.org'
                >
                  freeCodeCamp.org
                </Link>
              </p>
            </div>
            <div className='flex w-full flex-col gap-4 sm:flex-row'>
              <CalButton aria-label='Schedule a meeting with me' className={`${buttonClasses} comic-button-secondary`}>
                Book 1:1 Meeting
              </CalButton>
              <Link aria-label='Browse my blog' className={`${buttonClasses} comic-button-primary`} href='/blog'>
                Blog
              </Link>
            </div>
          </div>

          <div className='relative order-1 mx-auto w-full max-w-72 pt-14 sm:max-w-88 lg:order-2 lg:-mt-4 lg:max-w-108'>
            <p className='balloon absolute top-0 left-0 z-10 px-5 py-2.5 text-base sm:text-lg'>
              Namaste! I am <span className='whitespace-nowrap'>/ˈm.ruː.geɪ.ʃ/</span>
            </p>
            <div className='relative aspect-square'>
              <Burst className='burst-in absolute inset-0 h-full w-full text-hero-yellow' spikes={18} depth={78} />
              <img
                id='profile-image'
                alt='Mrugesh Mohapatra'
                src='/images/logo.webp'
                fetchPriority='high'
                className='absolute inset-[17%] h-[66%] w-[66%] rounded-full border-4 border-ink'
                width={256}
                height={256}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
