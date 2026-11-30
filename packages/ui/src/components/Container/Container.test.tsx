import { createRef } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Container, type ContainerSize } from '@portfolio/ui';

afterEach(cleanup);

describe('Container', () => {
  it.each<ContainerSize>(['sm', 'md', 'lg', 'full'])('applies data-size for size=%s', (size) => {
    render(
      <Container data-testid="container" size={size}>
        Content
      </Container>,
    );

    expect(screen.getByTestId('container').getAttribute('data-size')).toBe(size);
  });

  it('defaults to lg and forwards native props and ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Container ref={ref} data-testid="container" className="custom-container">
        Content
      </Container>,
    );

    const container = screen.getByTestId('container');
    expect(ref.current).toBe(container);
    expect(container.getAttribute('data-size')).toBe('lg');
    expect(container.classList.contains('custom-container')).toBe(true);
  });
});
