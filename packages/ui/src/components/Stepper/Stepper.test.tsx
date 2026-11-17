import { createRef } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Stepper } from '@portfolio/ui';

afterEach(cleanup);

const steps = ['Choose mode', 'Upload document', 'Review findings', 'Approval'];

describe('Stepper', () => {
  it('renders a labeled navigation landmark with an ordered list of steps', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Stepper
        ref={ref}
        aria-label="Sanitisation progress"
        steps={steps}
        currentStep={2}
        className="custom-stepper"
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Sanitisation progress' });
    expect(ref.current).toBe(nav);
    expect(nav.classList.contains('custom-stepper')).toBe(true);

    const list = within(nav).getByRole('list');
    expect(list.tagName).toBe('OL');

    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(4);
    expect(items[0]?.getAttribute('aria-current')).toBeNull();
    expect(items[1]?.getAttribute('aria-current')).toBeNull();
    expect(items[2]?.getAttribute('aria-current')).toBe('step');
    expect(items[3]?.getAttribute('aria-current')).toBeNull();

    // Completed steps render a decorative check icon; remaining steps render padded indices.
    expect(items[0]?.textContent).toBe('Choose mode');
    expect(items[1]?.textContent).toBe('Upload document');
    expect(items[2]?.textContent).toBe('03Review findings');
    expect(items[3]?.textContent).toBe('04Approval');
  });

  it('marks all steps complete when currentStep exceeds the last index', () => {
    render(<Stepper aria-label="Sanitisation progress" steps={steps} currentStep={steps.length} />);

    const items = screen.getAllByRole('listitem');
    expect(items.every((item) => item.getAttribute('aria-current') === null)).toBe(true);
    expect(items.map((item) => item.textContent)).toEqual(steps);
  });
});
