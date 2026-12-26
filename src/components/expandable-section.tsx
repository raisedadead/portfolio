import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/react';
import { MinusIcon, PlusIcon } from '@heroicons/react/24/outline';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import type React from 'react';

type ExpandableSectionProps = {
  title: string;
  labels?: Array<{
    name: string;
    color: string;
  }>;
  children: React.ReactNode;
  className?: string;
  defaultOpen?: boolean;
};

const Label: React.FC<{ children: React.ReactNode; labelColor: string }> = ({ children, labelColor }) => {
  const preClasses = 'inline-flex items-center border-2 px-2 py-0.5 lettering text-xs';

  const colorVariants = new Map([
    ['red', 'border-ink bg-red-300 text-ink'],
    ['green', 'border-ink bg-green-300 text-ink'],
    ['blue', 'border-ink bg-hero-cyan text-ink'],
    ['orange', 'border-ink bg-orange-300 text-ink'],
    ['yellow', 'border-ink bg-white text-ink'],
    ['purple', 'border-ink bg-purple-300 text-ink'],
    ['pink', 'border-ink bg-pink-300 text-ink'],
    ['gray', 'border-ink bg-gray-100 text-ink']
  ]);

  return <span className={`${colorVariants.get(labelColor) ?? ''} ${preClasses}`}>{children}</span>;
};

const Labels: React.FC<{
  labels: ExpandableSectionProps['labels'];
}> = ({ labels = [] }) => {
  return (
    <div className='flex flex-wrap gap-1.5 sm:mx-2 sm:justify-end'>
      {labels.map((label, index) => (
        <Label key={`${label.name}-${index}`} labelColor={label.color}>
          {label.name}
        </Label>
      ))}
    </div>
  );
};

export const ExpandableSection: React.FC<ExpandableSectionProps> = ({
  title,
  labels,
  children,
  className,
  defaultOpen = false
}) => {
  const reduceMotion = useReducedMotion();
  const heightTransition = reduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, bounce: 0.2, visualDuration: 0.35 };

  return (
    <Disclosure as='div' className={className} defaultOpen={defaultOpen}>
      {({ open }) => (
        <div className='border-3 border-ink'>
          <DisclosureButton
            className={`${open ? 'border-b-3 bg-hero-yellow' : 'bg-paper hover:bg-hero-yellow'} comic-focus-inset flex w-full cursor-pointer flex-row flex-wrap items-center justify-between gap-2 border-ink sm:flex-nowrap px-4 py-2.5 text-left font-display text-xl tracking-wide text-ink`}
          >
            <span className='basis-full sm:basis-auto'>{title}</span>
            <div className='flex grow flex-row items-center justify-between sm:grow-0'>
              {labels && labels.length > 0 ? <Labels labels={labels} /> : null}
              {open ? (
                <MinusIcon className='h-5 w-5' aria-hidden='true' />
              ) : (
                <PlusIcon className='h-5 w-5' aria-hidden='true' />
              )}
            </div>
          </DisclosureButton>
          <AnimatePresence initial={false}>
            {open && (
              <DisclosurePanel static>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: 'auto' }}
                  exit={{ height: 0 }}
                  transition={heightTransition}
                  className='overflow-hidden'
                >
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.2, 0, 0, 1] }}
                    className='bg-white p-4 text-ink sm:p-6'
                  >
                    {children}
                  </motion.div>
                </motion.div>
              </DisclosurePanel>
            )}
          </AnimatePresence>
        </div>
      )}
    </Disclosure>
  );
};
