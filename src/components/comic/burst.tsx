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
