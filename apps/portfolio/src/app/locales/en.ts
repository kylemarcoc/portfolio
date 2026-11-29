export const en = {
  translation: {
    navigation: {
      skipToContent: 'Skip to main content',
      primary: 'Primary navigation',
      home: 'Home',
      homeLabel: '{{name}}, home',
      language: 'Language',
      switchToDark: 'Switch to dark mode',
      switchToLight: 'Switch to light mode',
    },
    notFound: {
      pageTitle: 'Page not found - {{name}}',
      title: 'Page not found',
      description: 'The page you requested does not exist.',
      home: 'Go home',
    },
    errorBoundary: {
      title: 'Something went wrong',
      description: 'This view encountered an unexpected error. Try again to reload the section.',
      retry: 'Try again',
    },
    about: {
      label: 'About',
      builtWith: 'Built with',
      backHome: 'Back home',
      highlights: {
        experience: {
          title: 'Professional experience',
          description: 'Browse my frontend career, from early React projects to product team work.',
        },
        toolkit: {
          title: 'Frontend toolkit',
          description:
            'Explore the stack behind my interfaces, from React and TypeScript to testing tools.',
        },
        education: {
          title: 'Education and interests',
          description: 'See my education and interests beyond frontend development.',
        },
      },
    },
    home: {
      pageTitle: '{{name}} - Portfolio',
      heroEyebrow: 'Frontend development',
      since2017: 'Since 2017',
      facts: {
        experienceLabel: 'Experience',
        experienceValue: '9+ years · 7+ React & TypeScript',
        currentLabel: 'Current',
        currentValue: 'KPMG · Makati, PH',
        focusLabel: 'Focus',
        focusValue: 'Frontend architecture & testing',
      },
      currentExperience: 'Currently at <company>{{company}}</company> as a <role>{{role}}</role>.',
      previousExperience:
        'Previously a {{felixRole}} at <felix>{{felixCompany}}</felix> and an {{fujitsuRole}} at <fujitsu>{{fujitsuCompany}}</fujitsu>.',
      portraitAlt: 'Portrait of {{name}}',
      contact: 'Email',
      aboutEyebrow: 'Profile',
      aboutTitle: 'About',
      experienceEyebrow: 'Work history',
      experienceTitle: 'Experience',
      aboutDescription:
        'Senior Frontend Developer with 9+ years in software development, including 7+ years building React and TypeScript applications. At KPMG, I built proofs of concept that helped win a client project and secure funding for another. Previously, I was one of four team leads on a Japanese banking project, guiding 5 to 8 developers while contributing production code. My work focuses on frontend performance, automated testing, and production delivery.',
      education: 'Education',
      expertise: 'Technical skills',
      technologies: 'Technologies',
      contactTitle: 'Contact',
      contactEyebrow: 'Inquiries',
      contactHeadline: 'Get in touch',
      contactDescription: 'Reach out directly by email or use the form below.',
      sendMessage: 'Send a message',
      messageDeliveryHint: 'Opens a prefilled draft in your email app.',
      name: 'Name',
      email: 'Email',
      subject: 'Subject',
      message: 'Message',
      namePlaceholder: 'Your name',
      emailPlaceholder: 'name@example.com',
      subjectCollaboration: 'Project inquiry',
      subjectOpportunity: 'Role inquiry',
      subjectOther: 'General inquiry',
      messagePlaceholder: 'Write your message…',
      openEmailApp: 'Open email app',
      clearForm: 'Clear',
      copyMessage: 'Copy draft',
      messageCopied: 'Copied to clipboard.',
      copyFailed: 'Clipboard access failed. Email {{email}} directly.',
      draftReady: 'Draft ready for {{email}}. Copy it below if your email app did not open.',
      draftTo: 'To',
      resumeLink: 'Resume (PDF)',
      opensInNewTab: 'Opens in a new tab',
      validation: {
        nameRequired: 'Enter your name.',
        nameMaxLength: 'Name must be {{max}} characters or fewer.',
        emailRequired: 'Enter your email address.',
        emailInvalid: 'Enter a valid email address.',
        emailMaxLength: 'Email address must be {{max}} characters or fewer.',
        subjectRequired: 'Choose a subject.',
        messageRequired: 'Enter a message.',
        messageMaxLength: 'Message must be {{max}} characters or fewer.',
      },
    },
    footer: {
      poweredBy: 'Powered By',
      realtimeDemo: 'Realtime Demo · Tic Tac Toe',
    },
    portfolio: {
      profile: {
        role: 'Senior Frontend Developer | React & TypeScript',
        footerRole: 'Frontend Developer',
      },
      present: 'Present',
      experience: {
        kpmg: {
          role: 'Senior Frontend Developer',
          location: 'Hybrid · Makati City, Philippines',
          highlights: {
            prototypeConversion:
              'Rebuilt a Lovable prototype into a React and TypeScript proof of concept using TanStack Query, Zustand, and Tailwind CSS, defining migration prompts and workflows that helped win the engagement.',
            documentReview:
              'Built the upload, analysis, review, and export flows for a document review proof of concept with text highlighting, inline finding edits, and export redaction; approved for funding and continued development.',
            documentScanner:
              'Added frontend document queueing with TanStack Query and Zustand, fixed a React Hook Form bug that blocked retries after upload errors, and clarified engagement form validation.',
            auditWorkflow:
              'Developed prefilled client forms, multi-step audit workflows, Recharts visualizations, and reusable Storybook components.',
            codeReviewsAndTesting:
              'Build Material UI and Redux Toolkit interfaces, review pull requests, debug state issues, and maintain Jest and React Testing Library coverage.',
          },
        },
        felix: {
          role: 'Frontend Developer',
          location: 'Remote',
          highlights: {
            dropdownOptimization:
              'Virtualized 5,000-record dropdown lists with react-virtualized so only visible rows render.',
            tenderRequests:
              'Shipped post-RFQ vendor request workflows for revised quotes, pricing, documents, and clarifications, including supporting updates to legacy CodeIgniter services.',
            uiAndFeatures:
              'Implemented responsive React and TypeScript features from Figma specs, including REST-backed user and panel management and Auth0 login.',
            microfrontend:
              'Unified Tailwind CSS configuration across legacy frontend, Storybook, and microfrontend repositories, and shipped features in the microfrontend app.',
            qualityAndOnboarding:
              'Profiled rendering and state bottlenecks with React Profiler and Redux DevTools, wrote Jest and React Testing Library tests, reviewed code, and onboarded a teammate.',
            deliveryAndLegacy:
              'Owned delivery from estimation through CI/CD release and maintained Laravel and CodeIgniter systems, including data migrations and bug fixes.',
          },
        },
        fujitsu: {
          role: 'Application Systems Engineer',
          location: 'Cebu City, Philippines',
          highlights: {
            bankingProject:
              'Grew from a four-person React and TypeScript banking team into one of four team leads, guiding 5–8 developers while shipping code and running reviews, testing, and React/Redux training.',
            bankingPrototype:
              'Lead frontend developer for a React, TypeScript, and Redux-Saga banking proof of concept, then trained incoming engineers as the project scaled.',
            earlierWork:
              'Documented a legacy VB.NET application and spent one year conducting manual software testing.',
          },
        },
      },
      skills: {
        frontend: 'Frontend development',
        stateDataForms: 'State, data & forms',
        architectureDelivery: 'Architecture & delivery',
        testingDebugging: 'Testing & debugging',
        tools: 'Tools',
        ai: 'AI-assisted development',
      },
      education: {
        university: {
          program: 'Bachelor of Science in Computer Science',
          location: 'Baybay City, Leyte, Philippines',
        },
      },
      contact: {
        email: 'Email',
        phone: 'Phone',
        linkedin: 'LinkedIn',
        github: 'GitHub',
      },
    },
  },
} as const;
