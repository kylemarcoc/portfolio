import { createRef } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '@portfolio/ui';

afterEach(cleanup);

describe('Button', () => {
  it('renders its content and calls onClick when clicked', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save changes</Button>);

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('supports button attributes and disabled state', () => {
    const onClick = vi.fn();
    render(
      <Button type="submit" variant="secondary" disabled onClick={onClick}>
        Submit
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Submit' });

    expect(button.getAttribute('type')).toBe('submit');
    expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('forwards native attributes and a ref to the button', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button
        ref={ref}
        aria-label="Save profile"
        form="profile"
        name="action"
        value="save"
        className="w-full"
      >
        Save
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Save profile' });
    expect(ref.current).toBe(button);
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('form')).toBe('profile');
    expect(button.getAttribute('name')).toBe('action');
    expect(button.getAttribute('value')).toBe('save');
    expect(button.classList.contains('w-full')).toBe(true);
    ref.current?.focus();
    expect(document.activeElement).toBe(button);
  });

  it('only submits a form when explicitly configured as a submit button', () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button>Preview</Button>
        <Button type="submit">Save</Button>
      </form>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('blocks activation and form submission while loading, then becomes usable again', () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event) => event.preventDefault());
    const content = (loading: boolean) => (
      <form onSubmit={onSubmit}>
        <Button type="submit" loading={loading} onClick={onClick} aria-busy={false}>
          Save changes
        </Button>
      </form>
    );
    const { rerender } = render(content(true));
    const button = screen.getByRole('button', { name: 'Save changes' });

    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();

    rerender(content(false));

    expect(screen.getByRole('button', { name: 'Save changes' })).toBe(button);
    expect((button as HTMLButtonElement).disabled).toBe(false);
    expect(button.getAttribute('aria-busy')).toBe('false');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('keeps an explicitly disabled button disabled after loading ends', () => {
    const { rerender } = render(
      <Button disabled loading>
        Save
      </Button>,
    );

    rerender(
      <Button disabled loading={false}>
        Save
      </Button>,
    );

    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('preserves the accessible name and ref of an icon button while loading', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button ref={ref} size="icon" loading aria-label="Refresh results">
        <svg aria-hidden="true" focusable="false" />
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Refresh results' });
    expect(ref.current).toBe(button);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('forwards caller-managed busy state without disabling the button', () => {
    render(<Button aria-busy="true">Refresh</Button>);

    const button = screen.getByRole('button', { name: 'Refresh' });
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect((button as HTMLButtonElement).disabled).toBe(false);
  });
});
