import type { ComponentPropsWithRef } from 'react';
import { Check } from 'lucide-react';
import styles from './Stepper.module.css';

export type StepperProps = Omit<ComponentPropsWithRef<'nav'>, 'aria-label' | 'children'> & {
  'aria-label': string;
  steps: readonly string[];
  currentStep: number;
};

export function Stepper({ steps, currentStep, className = '', ...navProps }: StepperProps) {
  return (
    <nav {...navProps} className={`${styles.stepper} ${className}`.trim()}>
      <ol className={styles.list}>
        {steps.map((label, index) => {
          const isCurrent = index === currentStep;
          const isComplete = index < currentStep;
          const statusClassName = isCurrent
            ? styles.itemCurrent
            : isComplete
              ? styles.itemComplete
              : '';

          return (
            <li
              key={`${label}-${index}`}
              className={`${styles.item} ${statusClassName}`.trim()}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span className={styles.number}>
                {isComplete ? (
                  <Check aria-hidden="true" focusable="false" />
                ) : (
                  String(index + 1).padStart(2, '0')
                )}
              </span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
