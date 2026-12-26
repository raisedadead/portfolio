import { render } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vite-plus/test';
import Background from '@/components/background/index';

describe('Background', () => {
  let mockGetContext: ReturnType<typeof vi.fn>;
  let mockContext: Partial<CanvasRenderingContext2D>;

  beforeEach(() => {
    // Mock canvas context
    mockContext = {
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn()
    };

    mockGetContext = vi.fn(() => mockContext);

    // Mock HTMLCanvasElement.prototype.getContext
    // eslint-disable-next-line typescript/no-unsafe-type-assertion
    HTMLCanvasElement.prototype.getContext = mockGetContext as typeof HTMLCanvasElement.prototype.getContext;

    // Mock requestAnimationFrame
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      setTimeout(() => cb(performance.now()), 0);
      return 1;
    });

    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    // Mock event listeners
    vi.spyOn(window, 'addEventListener').mockImplementation(() => {});
    vi.spyOn(window, 'removeEventListener').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders background container with proper structure', () => {
    const { container } = render(<Background />);
    const mainElement = container.firstElementChild!;

    expect(mainElement).toBeInTheDocument();
    expect(mainElement.tagName).toBe('DIV');
    expect(mainElement.className).toContain('relative');
    expect(mainElement.className).toContain('overflow-hidden');
  });

  it('renders canvas with correct attributes', () => {
    const { container } = render(<Background />);
    const canvas = container.querySelector('canvas');

    expect(canvas).toBeInTheDocument();
    expect(canvas?.className).toContain('absolute');
    expect(canvas?.className).toContain('pointer-events-none');
  });

  it('initializes canvas context on mount', () => {
    render(<Background />);

    expect(mockGetContext).toHaveBeenCalledWith('2d');
  });

  it('renders gradient layer', () => {
    const { container } = render(<Background />);
    // Find the gradient layer div (should have Tailwind gradient classes)
    const gradientLayer = Array.from(container.querySelectorAll('div')).find((div) =>
      div.className?.includes('bg-linear-to-b')
    );

    expect(gradientLayer).toBeInTheDocument();
    expect(gradientLayer?.className).toContain('absolute');
    expect(gradientLayer?.className).toContain('z-1');
    expect(gradientLayer?.className).toContain('bg-linear-to-b');
    expect(gradientLayer?.className).toContain('from-hero-cyan');
  });

  it('renders canvas above the ink layer', () => {
    const { container } = render(<Background />);
    const canvas = container.querySelector('canvas');
    const wrapper = canvas?.parentElement;

    expect(canvas).toBeInTheDocument();
    expect(wrapper).toBeInTheDocument();
    expect(wrapper?.className).toContain('absolute');
    expect(wrapper?.className).toContain('z-2');
  });

  it('draws the halftone and animates it', () => {
    render(<Background />);

    expect(mockContext.arc).toHaveBeenCalled();
    expect(window.requestAnimationFrame).toHaveBeenCalled();
  });

  it('draws one still frame when the visitor prefers reduced motion', () => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    vi.spyOn(window, 'matchMedia').mockReturnValue(Object.assign(query, { matches: true }));
    render(<Background />);

    expect(mockContext.arc).toHaveBeenCalled();
    expect(window.requestAnimationFrame).not.toHaveBeenCalled();
  });
});
