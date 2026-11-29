import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/app/i18n';
import { contactCards, experiences, profile, skillGroups } from '@/shared/content/portfolio-data';
import HomePage from './HomePage';
import { buildContactDraft, buildContactMailtoUrl, CONTACT_FIELD_LIMITS } from './contactMailto';

function renderHomePage() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

afterEach(async () => {
  cleanup();
  document.title = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  await i18n.changeLanguage('en');
});

describe('HomePage', () => {
  it('translates the complete biography, dates, skills, experience, and portrait description when the language changes', async () => {
    renderHomePage();

    for (const {
      language,
      heading,
      eyebrow,
      current,
      previous,
      educationLocation,
      kpmgDates,
      portrait,
      newTabHint,
    } of [
      {
        language: 'en',
        heading: 'About',
        eyebrow: 'Profile',
        current: 'Currently at KPMG (RG Manabat & Co.) as a Senior Frontend Developer.',
        previous:
          'Previously a Frontend Developer at FELIX (ZZ Connect, Inc.) and an Application Systems Engineer at FUJITSU (WeServ Systems International, Inc.).',
        educationLocation: 'Baybay City, Leyte, Philippines',
        kpmgDates: 'April 2026 – Present',
        portrait: 'Portrait of Kyle Marco Cabiling',
        newTabHint: 'Opens in a new tab',
      },
      {
        language: 'fil',
        heading: 'Tungkol',
        eyebrow: 'Pagpapakilala',
        current: 'Kasalukuyang nasa KPMG (RG Manabat & Co.) bilang Senior Frontend Developer.',
        previous:
          'Dati akong Frontend Developer sa FELIX (ZZ Connect, Inc.) at Application Systems Engineer sa FUJITSU (WeServ Systems International, Inc.).',
        educationLocation: 'Baybay City, Leyte, Pilipinas',
        kpmgDates: 'Abril 2026 – Kasalukuyan',
        portrait: 'Larawan ni Kyle Marco Cabiling',
        newTabHint: 'Magbubukas sa bagong tab',
      },
    ]) {
      await act(async () => {
        await i18n.changeLanguage(language);
      });

      const about = within(screen.getByRole('region', { name: heading }));
      expect(about.getByText(eyebrow)).toBeTruthy();
      expect(
        about.getByText(
          (_, element) => element?.tagName === 'P' && element.textContent === current,
        ),
      ).toBeTruthy();
      expect(
        about.getByText(
          (_, element) => element?.tagName === 'P' && element.textContent === previous,
        ),
      ).toBeTruthy();
      expect(about.getByText(new RegExp(educationLocation))).toBeTruthy();
      expect(about.getByRole('heading', { name: i18n.t('home.education'), level: 3 })).toBeTruthy();
      expect(about.getByRole('heading', { name: i18n.t('home.expertise'), level: 3 })).toBeTruthy();
      for (const group of skillGroups) {
        expect(
          about.getByRole('heading', { name: i18n.t(`portfolio.skills.${group.id}`), level: 4 }),
        ).toBeTruthy();
      }
      expect(document.title).toBe(`${profile.firstName} ${profile.lastName} - Portfolio`);
      expect(
        screen.getByText(
          (_, element) => element?.tagName === 'P' && element.textContent === kpmgDates,
        ),
      ).toBeTruthy();
      expect(
        screen.getByText(i18n.t('portfolio.experience.kpmg.highlights.prototypeConversion')),
      ).toBeTruthy();
      expect(screen.getByAltText(portrait)).toBeTruthy();

      for (const [company, href] of [
        [experiences[1].company, 'https://www.felix.net/'],
        [experiences[2].company, 'https://weserv.com/home'],
      ]) {
        const link = about.getByRole('link', { name: company });
        expect(link.getAttribute('href')).toBe(href);
        expect(link.getAttribute('target')).toBe('_blank');
        expect(link.getAttribute('rel')).toBe('noopener noreferrer');
        const describedBy = link.getAttribute('aria-describedby');
        expect(describedBy).toBeTruthy();
        expect(describedBy ? document.getElementById(describedBy)?.textContent : null).toBe(
          newTabHint,
        );
      }
    }
  });

  it('shows the portfolio sections while selected work is hidden', () => {
    renderHomePage();

    expect(
      screen.getByRole('heading', { name: `${profile.firstName} ${profile.lastName}` }),
    ).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Projects' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'About' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Experience' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Contact' })).toBeTruthy();

    expect(screen.queryByRole('link', { name: 'View selected work' })).toBeNull();
    const hero = screen.getByRole('region', {
      name: `${profile.firstName} ${profile.lastName}`,
    });
    const resumeLink = within(hero).getByRole('link', { name: 'Resume (PDF)' });
    expect(resumeLink.getAttribute('href')).toBe(
      `${import.meta.env.BASE_URL}Kyle_Marco_Cabiling_Frontend_Engineer_Resume.pdf`,
    );
    expect(resumeLink.getAttribute('target')).toBe('_blank');
    expect(resumeLink.getAttribute('rel')).toBe('noopener noreferrer');
    expect(resumeLink.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(within(hero).getAllByRole('link')).toHaveLength(2);
    const portraitSource = hero.querySelector('picture > source');
    expect(portraitSource?.getAttribute('media')).toBe('(max-width: 1023px)');
    expect(portraitSource?.getAttribute('srcset')?.startsWith('data:image/gif;base64,')).toBe(true);
    expect(screen.getByRole('heading', { name: experiences[0].company })).toBeTruthy();
    const experienceSection = within(screen.getByRole('region', { name: 'Experience' }));
    expect(experienceSection.getAllByRole('article')).toHaveLength(experiences.length);
    for (const experience of experiences) {
      const entry = within(experienceSection.getByRole('article', { name: experience.company }));
      expect(entry.getByRole('heading', { name: experience.company, level: 3 })).toBeTruthy();
      expect(entry.getByText(i18n.t(`portfolio.experience.${experience.id}.role`))).toBeTruthy();
      expect(entry.getByRole('list', { name: 'Technologies' })).toBeTruthy();
    }
    // JSDOM has no IntersectionObserver: content must stay visible by default.
    expect(document.querySelector('[data-reveal-state="hidden"]')).toBeNull();
  });

  it('preserves contact destinations, external targets, and keyboard focus', () => {
    renderHomePage();

    const emailAction = screen.getByRole('link', { name: 'Email' });
    expect(emailAction.getAttribute('href')).toBe(`mailto:${profile.email}`);
    expect(emailAction.hasAttribute('target')).toBe(false);

    const contact = within(screen.getByRole('region', { name: 'Contact' }));
    for (const card of contactCards) {
      const link = contact.getByRole('link', {
        name: `${i18n.t(`portfolio.contact.${card.id}`)}: ${card.value}`,
      });
      expect(link.getAttribute('href')).toBe(card.href);
      expect(link.getAttribute('target')).toBe(card.href.startsWith('http') ? '_blank' : null);
      expect(link.getAttribute('rel')).toBe(
        card.href.startsWith('http') ? 'noopener noreferrer' : null,
      );
      link.focus();
      expect(document.activeElement).toBe(link);
    }

    expect(screen.queryByRole('link', { name: 'Back to top' })).toBeNull();
  });

  it('builds a mailto URL with the selected subject and encoded message details', () => {
    const formData = new FormData();
    formData.set('name', 'Ana & Bob');
    formData.set('email', 'ana+team@example.com');
    formData.set('subject', 'opportunity');
    formData.set('message', "I'm interested in working together.\nCan we talk?");

    const mailtoUrl = buildContactMailtoUrl(formData, (key) => i18n.t(key), profile.email);
    const [recipient, query] = mailtoUrl.split('?');
    const parameters = new URLSearchParams(query);

    expect(recipient).toBe(`mailto:${profile.email}`);
    expect(parameters.get('subject')).toBe('Role inquiry — Ana & Bob');
    expect(parameters.get('body')).toBe(
      "Name: Ana & Bob\nEmail: ana+team@example.com\n\nI'm interested in working together.\nCan we talk?",
    );
    expect(mailtoUrl).toContain('Ana%20%26%20Bob');
    expect(mailtoUrl).toContain('ana%2Bteam%40example.com');
  });

  it('trims values and handles default and other subjects when building a mailto URL', () => {
    const collaborationUrl = buildContactMailtoUrl(
      {
        name: '  Kyle  ',
        email: '  kyle@example.com  ',
        subject: '',
        message: '  Hello there  ',
      },
      (key) => i18n.t(key),
      profile.email,
    );
    const collaborationParams = new URLSearchParams(collaborationUrl.split('?')[1]);
    expect(collaborationParams.get('subject')).toBe('Project inquiry — Kyle');
    expect(collaborationParams.get('body')).toBe(
      'Name: Kyle\nEmail: kyle@example.com\n\nHello there',
    );

    const otherUrl = buildContactMailtoUrl(
      {
        name: 'Kyle',
        email: 'kyle@example.com',
        subject: 'other',
        message: 'Question',
      },
      (key) => i18n.t(key),
      profile.email,
    );
    const otherParams = new URLSearchParams(otherUrl.split('?')[1]);
    expect(otherParams.get('subject')).toBe('General inquiry — Kyle');

    const fallbackDraft = buildContactDraft(
      {
        name: 'Kyle',
        email: 'kyle@example.com',
        subject: 'unknown-topic',
        message: 'Hello',
      },
      (key) => i18n.t(key),
      profile.email,
    );
    expect(fallbackDraft.subject).toBe('Project inquiry — Kyle');
    expect(fallbackDraft.clipboardText).toBe(
      `To: ${profile.email}\nSubject: Project inquiry — Kyle\n\nName: Kyle\nEmail: kyle@example.com\n\nHello`,
    );
  });

  it('validates whitespace, email format, length limits, and submits trimmed contact form details with copy and reset controls', async () => {
    const assign = vi.fn();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('location', { assign });
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    renderHomePage();

    const nameInput = screen.getByLabelText(/Name/) as HTMLInputElement;
    const emailInput = screen.getByLabelText(/Email/) as HTMLInputElement;
    const subjectSelect = screen.getByLabelText(/Subject/) as HTMLSelectElement;
    const messageInput = screen.getByLabelText(/Message/) as HTMLTextAreaElement;
    const submitButton = screen.getByRole('button', { name: 'Open email app' });

    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();

    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.change(emailInput, { target: { value: '   ' } });
    fireEvent.change(messageInput, { target: { value: '   ' } });
    fireEvent.click(submitButton);

    expect(await screen.findByText('Enter your name.')).toBeTruthy();
    expect(screen.getByText('Enter your email address.')).toBeTruthy();
    expect(screen.getByText('Enter a message.')).toBeTruthy();
    expect(screen.queryAllByRole('alert')).toHaveLength(0);
    expect(nameInput.getAttribute('aria-invalid')).toBe('true');
    const nameErrorId = nameInput.getAttribute('aria-describedby');
    expect(nameErrorId).toBeTruthy();
    expect(nameErrorId ? document.getElementById(nameErrorId)?.textContent : null).toBe(
      'Enter your name.',
    );
    expect(screen.getByLabelText(/Name/)).toBe(nameInput);
    expect(assign).not.toHaveBeenCalled();

    await act(async () => {
      await i18n.changeLanguage('fil');
    });
    expect(await screen.findByText('Ilagay ang iyong pangalan.')).toBeTruthy();
    await act(async () => {
      await i18n.changeLanguage('en');
    });
    expect(await screen.findByText('Enter your name.')).toBeTruthy();

    fireEvent.change(emailInput, { target: { value: 'a@b@c.com' } });
    fireEvent.blur(emailInput);
    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();

    fireEvent.change(nameInput, {
      target: { value: 'a'.repeat(CONTACT_FIELD_LIMITS.name + 1) },
    });
    fireEvent.blur(nameInput);
    expect(
      await screen.findByText(`Name must be ${CONTACT_FIELD_LIMITS.name} characters or fewer.`),
    ).toBeTruthy();

    fireEvent.change(messageInput, {
      target: { value: 'm'.repeat(CONTACT_FIELD_LIMITS.message + 1) },
    });
    fireEvent.blur(messageInput);
    expect(
      await screen.findByText(
        `Message must be ${CONTACT_FIELD_LIMITS.message} characters or fewer.`,
      ),
    ).toBeTruthy();

    fireEvent.change(nameInput, { target: { value: '  Ana Cruz  ' } });
    fireEvent.change(emailInput, { target: { value: '  ana@example.com  ' } });
    fireEvent.change(subjectSelect, { target: { value: 'opportunity' } });
    fireEvent.change(messageInput, { target: { value: '  Let us collaborate.  ' } });
    fireEvent.click(submitButton);

    await waitFor(() => expect(assign).toHaveBeenCalledTimes(1));
    expect(nameInput.getAttribute('aria-invalid')).toBe('false');
    expect(nameInput.hasAttribute('aria-describedby')).toBe(false);
    const submittedUrl = assign.mock.calls[0][0] as string;
    const submittedParams = new URLSearchParams(submittedUrl.split('?')[1]);
    expect(submittedUrl.startsWith(`mailto:${profile.email}?`)).toBe(true);
    expect(submittedParams.get('subject')).toBe('Role inquiry — Ana Cruz');
    expect(submittedParams.get('body')).toBe(
      'Name: Ana Cruz\nEmail: ana@example.com\n\nLet us collaborate.',
    );

    const statusRegion = screen.getByRole('status');
    expect(statusRegion.textContent).toContain(
      `Draft ready for ${profile.email}. Copy it below if your email app did not open.`,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Copy draft' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText).toHaveBeenCalledWith(
      `To: ${profile.email}\nSubject: Role inquiry — Ana Cruz\n\nName: Ana Cruz\nEmail: ana@example.com\n\nLet us collaborate.`,
    );
    expect(await screen.findByText('Copied to clipboard.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(nameInput.value).toBe('');
    expect(emailInput.value).toBe('');
    expect(subjectSelect.value).toBe('collaboration');
    expect(messageInput.value).toBe('');
    expect(screen.queryByRole('button', { name: 'Copy draft' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it.each(['succeeds', 'fails'])(
    'keeps feedback on the active draft when an earlier clipboard write %s',
    async (outcome) => {
      const assign = vi.fn();
      let completeCopy!: () => void;
      const firstCopy = new Promise<void>((resolve, reject) => {
        completeCopy =
          outcome === 'succeeds' ? resolve : () => reject(new Error('Permission denied'));
      });
      const writeText = vi.fn().mockReturnValueOnce(firstCopy).mockResolvedValue(undefined);
      vi.stubGlobal('location', { assign });
      vi.stubGlobal('navigator', { clipboard: { writeText } });
      renderHomePage();

      const submitDraft = (name: string, message: string) => {
        fireEvent.change(screen.getByLabelText(/Name/), { target: { value: name } });
        fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'ana@example.com' } });
        fireEvent.change(screen.getByLabelText(/Message/), { target: { value: message } });
        fireEvent.click(screen.getByRole('button', { name: 'Open email app' }));
      };

      submitDraft('Ana', 'First draft');
      fireEvent.click(await screen.findByRole('button', { name: 'Copy draft' }));
      expect(writeText).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('First draft'));
      fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
      submitDraft('Bob', 'Second draft');
      await waitFor(() => expect(assign).toHaveBeenCalledTimes(2));

      await act(async () => completeCopy());
      expect(screen.queryByText('Copied to clipboard.')).toBeNull();
      expect(screen.queryByText(/Clipboard access failed/)).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Copy draft' }));
      expect(await screen.findByText('Copied to clipboard.')).toBeTruthy();
      expect(writeText).toHaveBeenNthCalledWith(2, expect.stringContaining('Second draft'));
    },
  );

  it('handles clipboard failure and translates contact form feedback in Filipino', async () => {
    const assign = vi.fn();
    const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
    vi.stubGlobal('location', { assign });
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    renderHomePage();

    await act(async () => {
      await i18n.changeLanguage('fil');
    });

    fireEvent.change(screen.getByLabelText(/Pangalan/), { target: { value: 'Ana Cruz' } });
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'ana@example.com' } });
    fireEvent.change(screen.getByLabelText(/Mensahe/), {
      target: { value: 'Usap tayo tungkol sa proyekto.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Buksan ang email app' }));

    await waitFor(() => expect(assign).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('status').textContent).toContain(
      `Handa na ang draft para sa ${profile.email}.`,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Kopyahin ang draft' }));
    expect(
      await screen.findByText(`Hindi makopya. Mag-email nang direkta sa ${profile.email}.`),
    ).toBeTruthy();
  });

  it('reveals offscreen sections once and clears their state on unmount', () => {
    let onIntersection: IntersectionObserverCallback | undefined;
    const observe = vi.fn();
    const unobserve = vi.fn();
    const disconnect = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          onIntersection = callback;
        }
        observe = observe;
        unobserve = unobserve;
        disconnect = disconnect;
      },
    );
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }));
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, window.innerHeight + 100, 100, 100),
    );
    const { unmount } = renderHomePage();
    const section = screen.getByRole('region', { name: 'Experience' });
    expect(section.getAttribute('data-reveal-state')).toBe('hidden');
    expect(observe).toHaveBeenCalledWith(section);

    onIntersection?.(
      [
        {
          isIntersecting: true,
          target: section,
          boundingClientRect: section.getBoundingClientRect(),
          intersectionRect: section.getBoundingClientRect(),
          intersectionRatio: 1,
          rootBounds: null,
          time: 0,
        },
      ],
      {} as IntersectionObserver,
    );
    expect(section.getAttribute('data-reveal-state')).toBe('visible');
    expect(unobserve).toHaveBeenCalledWith(section);

    unmount();
    expect(disconnect).toHaveBeenCalledOnce();
    expect(section.hasAttribute('data-reveal-state')).toBe(false);
  });

  it('keeps every section visible without observation when reduced motion is requested', () => {
    const observer = vi.fn();
    vi.stubGlobal('IntersectionObserver', observer);
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    renderHomePage();

    expect(observer).not.toHaveBeenCalled();
    expect(screen.getByRole('region', { name: 'Experience' })).toBeTruthy();
    expect(document.querySelector('[data-reveal-state]')).toBeNull();
  });
});
