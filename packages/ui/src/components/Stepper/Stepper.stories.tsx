import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stepper } from '@portfolio/ui';

const steps = ['Choose mode', 'Upload document', 'Review findings', 'Approval'];

const meta = {
  title: 'Shared UI/Stepper',
  component: Stepper,
  tags: ['autodocs'],
  args: {
    steps,
    currentStep: 2,
    'aria-label': 'Sanitisation progress',
  },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InProgress: Story = {};

export const FirstStep: Story = {
  args: { currentStep: 0 },
};

export const FinalStep: Story = {
  args: { currentStep: steps.length - 1 },
};
