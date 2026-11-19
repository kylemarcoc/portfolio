import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/app/i18n';
import { contactCards, experiences, profile, skillGroups } from '@/shared/content/portfolio-data';
import HomePage from './HomePage';
import { buildContactMailtoUrl } from './contactMailto';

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
      playGameLabel,
    } of [
      {
        language: 'en',
        heading: 'About me',
        eyebrow: 'Profile',
        current: 'Currently at KPMG (RG Manabat & Co.) as a Senior Frontend Developer.',
        previous:
          'Previously, I was a Frontend Developer at FELIX (ZZ Connect, Inc.), and an Application Systems Engineer at FUJITSU (WeServ Systems International, Inc.).',
        educationLocation: 'Baybay City, Leyte, Philippines',
        kpmgDates: 'April 2026 – Present',
        portrait: 'Portrait of Kyle Marco Cabiling',
        newTabHint: 'Opens in a new tab',
        playGameLabel: 'Play a quick game',
      },
      {
        language: 'fil',
        heading: 'Tungkol sa akin',
        eyebrow: 'Pagpapakilala',
        current: 'Kasalukuyang nasa KPMG (RG Manabat & Co.) bilang Senior na Frontend Developer.',
        previous:
          'Dati akong Frontend Developer sa FELIX (ZZ Connect, Inc.), at Application Systems Engineer sa FUJITSU (WeServ Systems International, Inc.).',
        educationLocation: 'Baybay City, Leyte, Pilipinas',
        kpmgDates: 'Abril 2026 – Kasalukuyan',
        portrait: 'Larawan ni Kyle Marco Cabiling',
        newTabHint: 'Magbubukas sa bagong tab',
        playGameLabel: 'Maglaro muna',
      },
    ]) {
      await act(async () => {
        await i18n.changeLanguage(language);
      });

      const playGameLink = screen.getByRole('link', { name: playGameLabel });
      expect(playGameLink.getAttribute('href')).toBe('/tic-tac-toe');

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
      for (const group of skillGroups) {
        expect(
          about.getByRole('heading', { name: i18n.t(`portfolio.skills.${group.id}`), level: 3 }),
        ).toBeTruthy();
      }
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
        expect(link.getAttribute('rel')).toBe('noreferrer');
        const describedBy = link.getAttribute('aria-describedby');
        expect(describedBy).toBeTruthy();
        expect(document.getElementById(describedBy!)?.textContent).toBe(newTabHint);
      }
    }
  });

  it('shows the portfolio sections while selected work is hidden', () => {
    renderHomePage();

    expect(
      screen.getByRole('heading', { name: `${profile.firstName} ${profile.lastName}` }),
    ).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Projects' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'About me' })).toBeTruthy();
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
    expect(resumeLink.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');

    const playGameLink = within(hero).getByRole('link', { name: 'Play a quick game' });
    expect(playGameLink.getAttribute('href')).toBe('/tic-tac-toe');
    expect(playGameLink.hasAttribute('target')).toBe(false);
    expect(playGameLink.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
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

    const emailAction = screen.getByRole('link', { name: 'Email me' });
    expect(emailAction.getAttribute('href')).toBe(`mailto:${profile.email}`);
    expect(emailAction.hasAttribute('target')).toBe(false);

    const contact = within(screen.getByRole('region', { name: 'Contact' }));
    for (const card of contactCards) {
      const link = contact.getByRole('link', {
        name: (name) => name.includes(card.value),
      });
      expect(link.getAttribute('href')).toBe(card.href);
      expect(link.getAttribute('target')).toBe(card.href.startsWith('http') ? '_blank' : null);
      expect(link.getAttribute('rel')).toBe(card.href.startsWith('http') ? 'noreferrer' : null);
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
    expect(parameters.get('subject')).toBe('Job opportunity — Ana & Bob');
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
    expect(collaborationParams.get('subject')).toBe('Project collaboration — Kyle');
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
    expect(otherParams.get('subject')).toBe('Something else — Kyle');
  });

  it('validates whitespace, email format, and submits trimmed contact form details', async () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { assign });
    renderHomePage();

    const nameInput = screen.getByLabelText(/Name/);
    const emailInput = screen.getByLabelText(/Email/);
    const subjectSelect = screen.getByLabelText(/Subject/);
    const messageInput = screen.getByLabelText(/Message/);
    const submitButton = screen.getByRole('button', { name: 'Open email app' });

    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.change(emailInput, { target: { value: '   ' } });
    fireEvent.change(messageInput, { target: { value: '   ' } });
    fireEvent.click(submitButton);

    expect(await screen.findByText('Enter your name.')).toBeTruthy();
    expect(screen.getByText('Enter your email address.')).toBeTruthy();
    expect(screen.getByText('Enter a message.')).toBeTruthy();
    expect(nameInput.getAttribute('aria-invalid')).toBe('true');
    expect(nameInput.getAttribute('aria-describedby')).toBe('contact-name-error');
    expect(screen.getByLabelText(/Name/)).toBe(nameInput);
    expect(assign).not.toHaveBeenCalled();

    fireEvent.change(emailInput, { target: { value: 'not-an-email' } });
    fireEvent.blur(emailInput);
    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();

    fireEvent.change(nameInput, { target: { value: '  Ana Cruz  ' } });
    fireEvent.change(emailInput, { target: { value: '  ana@example.com  ' } });
    fireEvent.change(subjectSelect, { target: { value: 'opportunity' } });
    fireEvent.change(messageInput, { target: { value: '  Let us collaborate.  ' } });
    fireEvent.click(submitButton);

    await waitFor(() => expect(assign).toHaveBeenCalledTimes(1));
    const submittedUrl = assign.mock.calls[0][0] as string;
    const submittedParams = new URLSearchParams(submittedUrl.split('?')[1]);
    expect(submittedUrl.startsWith(`mailto:${profile.email}?`)).toBe(true);
    expect(submittedParams.get('subject')).toBe('Job opportunity — Ana Cruz');
    expect(submittedParams.get('body')).toBe(
      'Name: Ana Cruz\nEmail: ana@example.com\n\nLet us collaborate.',
    );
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
