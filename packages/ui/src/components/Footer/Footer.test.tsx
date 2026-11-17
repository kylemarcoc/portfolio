import { createRef } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Footer } from '@portfolio/ui';

afterEach(cleanup);

describe('Footer', () => {
  it('renders a contentinfo landmark and forwards props and ref', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Footer ref={ref} className="custom-footer">
        Site footer
      </Footer>,
    );

    const footer = screen.getByRole('contentinfo');
    expect(ref.current).toBe(footer);
    expect(footer.textContent).toBe('Site footer');
    expect(footer.classList.contains('custom-footer')).toBe(true);
  });
});
