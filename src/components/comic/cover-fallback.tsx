/** The cover of an article on another site: lettering instead of a picture from there. */
export const GuestCover: React.FC = () => (
  <div
    className='relative flex h-full w-full flex-col items-center justify-center halftone-rise overflow-clip bg-(--panel) text-center [--panel:var(--color-brand-teal)]'
    aria-hidden='true'
  >
    <div className='speed-lines [--focus:50%_50%]' />
    <span className='lettering relative -rotate-3 text-xl text-paper sm:text-2xl'>I wrote this one for</span>
    <span className='title-ink text-display-lg relative -rotate-3 leading-none [--title:var(--color-brand-mint)]'>
      freeCodeCamp
    </span>
  </div>
);

export const CoverFallback: React.FC = () => (
  <div className='halftone-flat flex h-full w-full items-center justify-center bg-brand-peach' aria-hidden='true'>
    <span className='title-ink -rotate-6 text-6xl [--title:var(--color-paper)]'>Read!</span>
  </div>
);
