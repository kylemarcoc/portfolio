import { Card, type CardProps } from '@portfolio/ui';

export type GlassCardProps = CardProps & {
  interactive?: boolean;
};

/** Portfolio frosted-glass surface wrapping @portfolio/ui Card with theme-aware contrast. */
export function GlassCard({
  interactive = false,
  className = '',
  style,
  ...props
}: GlassCardProps) {
  return (
    <Card
      {...props}
      data-glass-interactive={interactive ? 'true' : undefined}
      className={`portfolio-glass-card ${className}`.trim()}
      style={{ marginBlock: 0, ...style }}
    />
  );
}
