import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, FileText, Sun } from 'lucide-react';
import { Button } from '@portfolio/ui';

const meta = {
  title: 'Shared UI/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A native button with primary and secondary variants. Defaults to type="button". Loading disables activation, exposes aria-busy, and retains the label and dimensions. Icon buttons require an accessible name.',
      },
    },
  },
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary'] },
    size: { control: 'select', options: ['default', 'icon'] },
    loading: { control: 'boolean' },
  },
  args: {
    children: 'Save changes',
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Secondary: Story = {
  args: {
    variant: 'secondary',
    children: 'Cancel',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

export const Submit: Story = {
  args: {
    type: 'submit',
    children: 'Submit form',
  },
};

export const Loading: Story = {
  args: {
    loading: true,
  },
};

export const Icon: Story = {
  args: {
    size: 'icon',
    variant: 'secondary',
    'aria-label': 'Toggle theme',
    children: <Sun aria-hidden="true" focusable="false" className="size-4" />,
  },
};

export const LoadingIcon: Story = {
  args: {
    ...Icon.args,
    loading: true,
  },
};

export const States: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col items-start gap-ui-4">
      {(['primary', 'secondary'] as const).map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-ui-4">
          <Button variant={variant}>Save changes</Button>
          <Button variant={variant} disabled>
            Save changes
          </Button>
          <Button variant={variant} loading>
            Save changes
          </Button>
        </div>
      ))}
      <Button className="w-full">Save changes and continue to the next step of the review</Button>
    </div>
  ),
};

export const WorkflowActions: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-ui-4">
      <Button variant="secondary">
        <FileText aria-hidden="true" /> Try a sample PDF
      </Button>
      <Button>
        Continue to review <ArrowRight aria-hidden="true" />
      </Button>
      <Button disabled>Processing…</Button>
    </div>
  ),
};
