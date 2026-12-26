const PITCH = 22;
const MAX_RADIUS = PITCH * 0.62;

export function dotRadius(x: number, y: number, height: number, time: number): number {
  const rise = y / height;
  const swell = Math.sin(x * 0.004 + time * 0.0004) * 0.14 + Math.sin(y * 0.006 - time * 0.0003) * 0.08;
  return MAX_RADIUS * Math.min(1, Math.max(0, rise + swell));
}

export function drawHalftone(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgb(10 42 110 / 0.55)';
  ctx.beginPath();
  for (let row = 0; row * (PITCH / 2) <= height + PITCH; row++) {
    const y = row * (PITCH / 2);
    for (let x = row % 2 === 0 ? 0 : PITCH / 2; x <= width + PITCH; x += PITCH) {
      const radius = dotRadius(x, y, height, time);
      if (radius > 0.5) {
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      }
    }
  }
  ctx.fill();
}
