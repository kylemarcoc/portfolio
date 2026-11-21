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
      currentExperience: 'Currently at <company>{{company}}</company> as a <role>{{role}}</role>.',
      previousExperience:
        'Previously, I was a {{felixRole}} at <felix>{{felixCompany}}</felix>, and an {{fujitsuRole}} at <fujitsu>{{fujitsuCompany}}</fujitsu>.',
      portraitAlt: 'Portrait of {{name}}',
      contact: 'Email me',
      aboutEyebrow: 'Profile',
      aboutTitle: 'About me',
      experienceEyebrow: 'Where I’ve worked',
      experienceTitle: 'Experience',
      aboutDescription:
        'Senior Frontend Developer with 9+ years of software development experience, including 7+ years building React and TypeScript applications. I developed proof-of-concept solutions at KPMG that supported a project win and a separate funding approval. Previously, I served as one of four team leads on a banking project for a Japanese client, guiding 5 to 8 developers while contributing code. My experience spans frontend performance, testing, and production delivery.',
      education: 'Education',
      expertise: 'Technical expertise',
      technologies: 'Technologies',
      contactTitle: 'Contact',
      contactEyebrow: 'Message me',
      contactHeadline: 'Have a project, opportunity, or idea in mind?',
      contactDescription:
        "I'd love to hear from you. Send me a message and I'll get back to you as soon as possible.",
      sendMessage: 'Send a message',
      messageDeliveryHint: 'Your email app will open with your message ready to send.',
      name: 'Name',
      email: 'Email',
      subject: 'Subject',
      message: 'Message',
      namePlaceholder: 'Your name',
      emailPlaceholder: 'Your email',
      subjectCollaboration: 'Project collaboration',
      subjectOpportunity: 'Job opportunity',
      subjectOther: 'Something else',
      messagePlaceholder: 'Tell me about your project, opportunity, or idea…',
      openEmailApp: 'Open email app',
      clearForm: 'Clear form',
      copyMessage: 'Copy message',
      messageCopied: 'Message copied to clipboard.',
      copyFailed: 'Could not copy automatically. You can email {{email}} directly.',
      draftReady:
        'Your email draft for {{email}} is ready. If your email app did not open, copy the message below.',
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
              'Converted a Lovable prototype into a React and TypeScript proof of concept using TanStack Query, Zustand, and Tailwind CSS. Developed prompts and migration workflows for the conversion. The proof of concept helped secure the project.',
            documentReview:
              'Built landing, upload, analysis, findings review, and export interfaces for a document review proof of concept. Added automatic text highlighting, selection-based editing of findings, and anonymization and redaction on export. The concept was approved for funding, with development ongoing.',
            documentScanner:
              'Implemented frontend document queueing with TanStack Query and Zustand. Fixed a React Hook Form issue that blocked new uploads after an error and improved validation messages on the engagement form.',
            auditWorkflow:
              'Built editable, prefilled client forms, workflow pages, and stepper navigation for an audit process. Added Recharts visualizations and reusable Storybook components.',
            codeReviewsAndTesting:
              'Review code from teammates, troubleshoot state management and debugging issues, and build interfaces with Material UI and Redux Toolkit. Write tests using Jest and React Testing Library.',
          },
        },
        felix: {
          role: 'Frontend Developer',
          location: 'Remote',
          highlights: {
            dropdownOptimization:
              'Improved responsiveness for dropdown lists of 5,000 records by rendering only visible rows with react-virtualized.',
            tenderRequests:
              'Built and released a feature that lets organizations request revised quotes, pricing, documents, and clarifications from selected vendors after an RFQ closes. Updated legacy CodeIgniter code to support the release.',
            uiAndFeatures:
              'Delivered responsive React and TypeScript features from Figma designs, including user and panel management connected to REST APIs. Implemented the login page with Auth0.',
            microfrontend:
              'Created a shared Tailwind CSS configuration across legacy frontend, Storybook, and microfrontend repositories. Contributed new features to the microfrontend application.',
            qualityAndOnboarding:
              'Diagnosed performance issues using React Profiler and Redux DevTools, wrote Jest and React Testing Library tests, reviewed code, and onboarded a developer to repository practices.',
            deliveryAndLegacy:
              'Delivered changes from estimation through CI/CD and production release. Supported Laravel and CodeIgniter systems, including data migration and troubleshooting.',
          },
        },
        fujitsu: {
          role: 'Application Systems Engineer',
          location: 'Cebu City, Philippines',
          highlights: {
            bankingProject:
              'Progressed from a four-person React and TypeScript banking team to one of four team leads. Guided 5 to 8 developers while continuing to code, and supported reviews, testing, knowledge transfer, and training on React Hooks, Redux, and component lifecycle.',
            bankingPrototype:
              'Served as the main frontend developer for a React and TypeScript banking proof of concept using Redux-Saga. Trained new team members as the project expanded following the win.',
            earlierWork:
              'Documented a legacy VB.NET application and completed one year of manual software testing.',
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
