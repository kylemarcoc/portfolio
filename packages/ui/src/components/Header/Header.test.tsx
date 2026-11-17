import { createRef } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Header } from '@portfolio/ui';

afterEach(cleanup);

describe('Header', () => {
  it('renders a banner landmark and forwards props and ref', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Header ref={ref} className="custom-header">
        Site header
      </Header>,
    );

    const banner = screen.getByRole('banner');
    expect(ref.current).toBe(banner);
    expect(banner.textContent).toBe('Site header');
    expect(banner.classList.contains('custom-header')).toBe(true);
  });
});
