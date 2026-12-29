const CENTER = 100;
const JITTER = [0, 7, 2, 11, 4, 9, 1, 6];

const burstPoints = (spikes: number, depth: number): string =>
  Array.from({ length: spikes * 2 }, (_, index) => {
    const radius = index % 2 === 0 ? 97 - JITTER[(index / 2) % JITTER.length] : depth;
    const angle = (index / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    return `${(CENTER + radius * Math.cos(angle)).toFixed(1)},${(CENTER + radius * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');

type BurstProps = {
  className?: string;
  spikes?: number;
  depth?: number;
};

export const Burst: React.FC<BurstProps> = ({ className = '', spikes = 14, depth = 72 }) => (
  <svg viewBox='0 0 200 200' className={className} aria-hidden='true'>
    <polygon
      points={burstPoints(spikes, depth)}
      fill='currentColor'
      stroke='var(--color-ink)'
      strokeWidth='3'
      strokeLinejoin='round'
    />
  </svg>
);

/** The burst behind a button that acts on this page. It takes the size of the button. */
export const SoundBurst: React.FC = () => (
  <svg viewBox='0 0 200 200' preserveAspectRatio='none' aria-hidden='true'>
    {['var(--color-ink)', 'var(--sound, var(--color-brand-aqua))'].map((fill, index) => (
      <polygon
        key={fill}
        points={burstPoints(13, 73)}
        fill={fill}
        stroke='var(--color-ink)'
        strokeWidth='3'
        strokeLinejoin='round'
        vectorEffect='non-scaling-stroke'
        transform={index === 0 ? 'translate(6 8)' : undefined}
      />
    ))}
  </svg>
);
