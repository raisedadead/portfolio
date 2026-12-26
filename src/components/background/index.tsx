import React from 'react';
import { GradientLayer } from './gradient';
import { CanvasLayer } from './canvas';
import type { BackgroundProps } from './types';

const Background: React.FC<BackgroundProps> = ({ children }) => {
  return (
    <div className={'relative h-screen w-screen overflow-hidden'}>
      {/* Layer 1: Flat ink (z-1) */}
      <GradientLayer />
      {/* Layer 2: Halftone screen (z-2) */}
      <CanvasLayer />
      {/* Layer 3: Page content (default z-index, above canvas) */}
      {children}
    </div>
  );
};

export default Background;
