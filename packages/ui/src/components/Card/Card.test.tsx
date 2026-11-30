import { createRef } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Card } from '@portfolio/ui';

afterEach(cleanup);

describe('Card', () => {
  it('renders outlined by default and applies shadow for elevated variant', () => {
    const ref = createRef<HTMLDivElement>();
    const { rerender } = render(
      <Card ref={ref} data-testid="card" className="custom-card">
        Card content
      </Card>,
    );

    const card = screen.getByTestId('card');
    expect(ref.current).toBe(card);
    expect(card.textContent).toBe('Card content');
    expect(card.classList.contains('custom-card')).toBe(true);
    expect(card.getAttribute('data-variant')).toBe('outlined');

    rerender(
      <Card ref={ref} data-testid="card" variant="elevated">
        Card content
      </Card>,
    );
    expect(card.getAttribute('data-variant')).toBe('elevated');
  });
});
