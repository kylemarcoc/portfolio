import { Container, type ContainerProps } from '@portfolio/ui';

const PAGE_CONTAINER_CLASS = 'my-0 py-0 max-w-6xl px-5 sm:px-8 lg:px-10';

export type PageContainerProps = Omit<ContainerProps, 'size'>;

/** Shared horizontal page container matching the portfolio shell and home sections. */
export function PageContainer({ className, ...props }: PageContainerProps) {
  const mergedClassName = className ? `${PAGE_CONTAINER_CLASS} ${className}` : PAGE_CONTAINER_CLASS;

  return <Container size="full" className={mergedClassName} {...props} />;
}
