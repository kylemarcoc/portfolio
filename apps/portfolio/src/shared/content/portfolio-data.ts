export const profile = {
  firstName: 'Kyle Marco',
  lastName: 'Cabiling',
  email: 'kylemarcocabiling@gmail.com',
} as const;

export const projects = [
  {
    id: 'storefront',
    technologies: ['React', 'TypeScript', 'Redux Toolkit', 'TanStack Query', 'Tailwind CSS'],
    screenshot: 'images/storefront-demo.png',
    demoHref:
      import.meta.env.DEV && import.meta.env.VERCEL !== '1'
        ? 'http://localhost:5174/portfolio/storefront/'
        : `${import.meta.env.BASE_URL}storefront/`,
    sourceHref: 'https://github.com/kylemarcoc/portfolio',
  },
  {
    id: 'portfolio',
    technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
    screenshot: 'images/portfolio-home.png',
    demoHref: import.meta.env.BASE_URL,
    sourceHref: 'https://github.com/kylemarcoc/portfolio',
  },
] as const;

export const experiences = [
  {
    id: 'kpmg',
    company: 'KPMG (RG Manabat & Co.)',
    websiteHref: null,
    startDate: { year: 2026, month: 4 },
    endDate: null,
    technologies: [
      'React.js',
      'TypeScript',
      'TanStack Query',
      'Zustand',
      'Tailwind CSS',
      'React Hook Form',
      'Recharts',
      'Storybook',
      'Material UI',
      'Redux Toolkit',
      'Jest',
      'React Testing Library',
    ],
    highlights: [
      'prototypeConversion',
      'documentReview',
      'documentScanner',
      'auditWorkflow',
      'codeReviewsAndTesting',
    ],
  },
  {
    id: 'felix',
    company: 'FELIX (ZZ Connect, Inc.)',
    websiteHref: 'https://www.felix.net/',
    startDate: { year: 2021, month: 7 },
    endDate: { year: 2026, month: 3 },
    technologies: [
      'React.js',
      'TypeScript',
      'react-virtualized',
      'Tailwind CSS',
      'Storybook',
      'Auth0',
      'REST APIs',
      'React Profiler',
      'Redux DevTools',
      'Jest',
      'React Testing Library',
      'CodeIgniter',
      'Laravel',
      'CI/CD',
    ],
    highlights: [
      'dropdownOptimization',
      'tenderRequests',
      'uiAndFeatures',
      'microfrontend',
      'qualityAndOnboarding',
      'deliveryAndLegacy',
    ],
  },
  {
    id: 'fujitsu',
    company: 'FUJITSU (WeServ Systems International, Inc.)',
    websiteHref: 'https://weserv.com/home',
    startDate: { year: 2017, month: 9 },
    endDate: { year: 2021, month: 4 },
    technologies: ['React.js', 'TypeScript', 'React Hooks', 'Redux', 'Redux-Saga', 'VB.NET'],
    highlights: ['bankingProject', 'bankingPrototype', 'earlierWork'],
  },
] as const;

export const skillGroups = [
  {
    id: 'frontend',
    skills: [
      'React.js',
      'TypeScript',
      'HTML',
      'CSS',
      'Tailwind CSS',
      'Material UI',
      'Sass',
      'Storybook',
      'Recharts',
    ],
  },
  {
    id: 'stateDataForms',
    skills: [
      'Redux Toolkit',
      'Redux-Saga',
      'Zustand',
      'TanStack Query',
      'React Hook Form',
      'Formik',
    ],
  },
  {
    id: 'architectureDelivery',
    skills: ['Microfrontends', 'Monorepos', 'REST APIs', 'CI/CD'],
  },
  {
    id: 'testingDebugging',
    skills: ['Jest', 'React Testing Library', 'React Profiler', 'Redux DevTools'],
  },
  {
    id: 'tools',
    skills: [
      'Git',
      'GitHub',
      'GitLab',
      'Bitbucket',
      'Webpack',
      'Figma',
      'Adobe XD',
      'Jira',
      'Auth0',
    ],
  },
  { id: 'ai', skills: ['GitHub Copilot', 'Codex', 'Claude'] },
] as const;

export const education = [
  {
    id: 'university',
    institution: 'Visayas State University',
    completedAt: { year: 2017, month: 7 },
  },
] as const;

export const contactCards = [
  {
    id: 'email',
    value: profile.email,
    href: `mailto:${profile.email}`,
  },
  {
    id: 'phone',
    value: '+63 920 601 3973',
    href: 'tel:+639206013973',
  },
  {
    id: 'linkedin',
    value: 'linkedin.com/in/kylemarcocabiling',
    href: 'https://www.linkedin.com/in/kylemarcocabiling',
  },
  {
    id: 'github',
    value: 'github.com/kylemarcoc',
    href: 'https://github.com/kylemarcoc',
  },
] as const;
