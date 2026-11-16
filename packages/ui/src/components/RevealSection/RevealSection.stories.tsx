import type { Meta, StoryObj } from '@storybook/react-vite';
import { RevealSection } from '@portfolio/ui';

const meta = {
  title: 'Shared UI/RevealSection',
  component: RevealSection,
  tags: ['autodocs'],
  args: {
    'aria-labelledby': 'reveal-section-title',
    className: 'mx-auto max-w-3xl py-16',
    children: (
      <>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ui-accent">
          Shared section
        </p>
        <h2
          id="reveal-section-title"
          className="mt-3 font-serif text-4xl font-medium tracking-tight text-ui-text"
        >
          Reveal on scroll
        </h2>
        <p className="mt-4 max-w-prose leading-7 text-ui-text-muted">
          The section stays visible until its owner sets a reveal state after observing it.
        </p>
      </>
    ),
  },
} satisfies Meta<typeof RevealSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
