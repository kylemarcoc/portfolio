import { createRef } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Container, type ContainerSize } from '@portfolio/ui';

afterEach(cleanup);

describe('Container', () => {
  it.each<[ContainerSize, string]>([
    ['sm', 'max-w-3xl'],
    ['md', 'max-w-5xl'],
    ['lg', 'max-w-7xl'],
    ['full', 'max-w-none'],
  ])('applies width class for size=%s', (size, expectedClass) => {
    render(
      <Container data-testid="container" size={size}>
        Content
      </Container>,
    );

    expect(screen.getByTestId('container').classList.contains(expectedClass)).toBe(true);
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
    expect(container.classList.contains('max-w-7xl')).toBe(true);
    expect(container.classList.contains('custom-container')).toBe(true);
  });
});
