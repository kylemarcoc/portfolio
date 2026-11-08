import { Check } from 'lucide-react';
import type { ComponentPropsWithRef } from 'react';

export type StepperProps = Omit<ComponentPropsWithRef<'nav'>, 'aria-label' | 'children'> & {
  'aria-label': string;
  steps: readonly string[];
  currentStep: number;
};

export function Stepper({ steps, currentStep, className = '', ...navProps }: StepperProps) {
  return (
    <nav {...navProps} className={`workflow ${className}`.trim()}>
      <ol>
        {steps.map((label, index) => (
          <li
            key={`${label}-${index}`}
            className={index === currentStep ? 'active' : index < currentStep ? 'complete' : ''}
            aria-current={index === currentStep ? 'step' : undefined}
          >
            <span className="step-number">
              {index < currentStep ? <Check aria-hidden="true" /> : `0${index + 1}`}
            </span>
            <span>{label}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
