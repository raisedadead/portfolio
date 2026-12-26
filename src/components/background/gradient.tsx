import React from 'react';

export const GradientLayer: React.FC = () => {
  return (
    // Flat ink under the halftone screen (z-1, bottom-most layer)
    <div className='absolute inset-0 z-1 bg-linear-to-b from-hero-cyan to-hero-blue' />
  );
};
