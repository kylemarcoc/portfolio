import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GlassCard } from './GlassCard';

describe('GlassCard', () => {
  it('applies portfolio glass styling, merges className, and resets vertical margin by default', () => {
    render(
      <GlassCard data-testid="glass-card" className="custom-grid">
        Content
      </GlassCard>,
    );

    const card = screen.getByTestId('glass-card');
    expect(card.classList.contains('portfolio-glass-card')).toBe(true);
    expect(card.classList.contains('my-0')).toBe(true);
    expect(card.classList.contains('custom-grid')).toBe(true);
    expect(card.hasAttribute('data-glass-interactive')).toBe(false);
  });

  it('sets interactive attribute when enabled and allows style overrides', () => {
    render(
      <GlassCard data-testid="interactive-card" interactive style={{ marginBlock: '1rem' }}>
        Interactive
      </GlassCard>,
    );

    const card = screen.getByTestId('interactive-card');
    expect(card.getAttribute('data-glass-interactive')).toBe('true');
    expect(card.style.marginBlock).toBe('1rem');
  });

  it('forwards ref to the underlying div element', () => {
    const ref = createRef<HTMLDivElement>();
    render(<GlassCard ref={ref}>Ref target</GlassCard>);

    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current?.classList.contains('portfolio-glass-card')).toBe(true);
  });
});
