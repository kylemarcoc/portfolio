import { Container, type ContainerProps } from '@portfolio/ui';

const PAGE_CONTAINER_CLASS = 'max-w-6xl! px-5! sm:px-8! lg:px-10!';

export type PageContainerProps = Omit<ContainerProps, 'size'>;

/** Shared horizontal page container matching the portfolio shell and home sections. */
export function PageContainer({ className, style, ...props }: PageContainerProps) {
  const mergedClassName = className ? `${PAGE_CONTAINER_CLASS} ${className}` : PAGE_CONTAINER_CLASS;

  return (
    <Container
      size="full"
      className={mergedClassName}
      style={{ marginBlock: 0, paddingBlock: 0, ...style }}
      {...props}
    />
  );
}
