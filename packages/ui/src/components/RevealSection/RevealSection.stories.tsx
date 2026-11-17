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

export const BelowTheFold: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Scroll down inside the preview to observe the section entering the viewport from below the fold.',
      },
    },
  },
  render: () => (
    <div className="space-y-8">
      <div className="flex h-[110vh] items-start justify-center rounded-ui-lg border border-dashed border-ui-border p-8 text-sm text-ui-text-muted">
        Scroll down to reveal the section below.
      </div>
      <RevealSection aria-labelledby="below-fold-title" className="mx-auto max-w-3xl py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ui-accent">
          Below the fold
        </p>
        <h2
          id="below-fold-title"
          className="mt-3 font-serif text-4xl font-medium tracking-tight text-ui-text"
        >
          Revealed on intersection
        </h2>
        <p className="mt-4 max-w-prose leading-7 text-ui-text-muted">
          Sections mounted below the viewport start hidden when reduced motion is disabled and
          reveal once observed.
        </p>
      </RevealSection>
    </div>
  ),
};
