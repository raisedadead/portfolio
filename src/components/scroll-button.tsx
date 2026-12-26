import { AnimatePresence, motion } from 'motion/react';
import { useState, useEffect } from 'react';
import { ArrowUp } from './scroll-arrows';

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const ScrollButton = ({ className }: { className: string }) => {
  const [showButton, setShowButton] = useState(false);
  const [bounceButton, setBounceButton] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const isScrollable = document.documentElement.scrollHeight > window.innerHeight;

      const isAtBottom = window.pageYOffset + window.innerHeight >= document.documentElement.scrollHeight;

      const isAtTop = window.pageYOffset === 0;

      setShowButton(isScrollable && !isAtTop);
      setBounceButton(isAtBottom);
    };

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleScroll);

    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  const arrowClassName = `flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-3 border-ink bg-hero-yellow text-ink hover:bg-white comic-focus ${
    bounceButton ? 'animate-bounce' : ''
  }`;

  return (
    <div className={className}>
      <AnimatePresence>
        {showButton && (
          <motion.button
            type='button'
            aria-label='Scroll to top'
            onClick={scrollToTop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className={arrowClassName}
          >
            <ArrowUp />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

export { ScrollButton };
