import React, { useEffect, useRef } from 'react';
import { drawHalftone } from './halftone';

const FRAME_MS = 1000 / 15;

export const CanvasLayer: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return;
    }

    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationId = 0;
    let lastDraw = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      drawHalftone(ctx, canvas.width, canvas.height, lastDraw);
    };

    const animate = (now: number) => {
      if (now - lastDraw >= FRAME_MS) {
        lastDraw = now;
        drawHalftone(ctx, canvas.width, canvas.height, now);
      }
      animationId = requestAnimationFrame(animate);
    };

    resize();
    window.addEventListener('resize', resize);
    if (!isStill) {
      animationId = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className='absolute inset-0 z-2'>
      <canvas ref={canvasRef} className='pointer-events-none absolute inset-0 h-full w-full' />
    </div>
  );
};
