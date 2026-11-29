import type { en } from './en';

type LocaleShape<T> = {
  [Key in keyof T]: T[Key] extends string
    ? string
    : T[Key] extends object
      ? LocaleShape<T[Key]>
      : T[Key];
};

export const fil: LocaleShape<typeof en> = {
  translation: {
    navigation: {
      skipToContent: 'Lumaktaw sa pangunahing nilalaman',
      primary: 'Pangunahing nabigasyon',
      home: 'Home',
      homeLabel: '{{name}}, pumunta sa home page',
      language: 'Wika',
      switchToDark: 'Lumipat sa madilim na mode',
      switchToLight: 'Lumipat sa maliwanag na mode',
    },
    notFound: {
      pageTitle: 'Hindi makita ang pahina - {{name}}',
      title: 'Hindi makita ang pahina',
      description: 'Wala ang pahinang hiniling mo.',
      home: 'Bumalik sa home',
    },
    errorBoundary: {
      title: 'May nangyaring problema',
      description:
        'Nagkaroon ng hindi inaasahang aberya sa pahinang ito. Subukan muli upang maibalik ang nilalaman.',
      retry: 'Subukan muli',
    },
    about: {
      label: 'Tungkol',
      builtWith: 'Ginamit na teknolohiya',
      backHome: 'Bumalik sa home',
      highlights: {
        experience: {
          title: 'Propesyonal na karanasan',
          description:
            'Tingnan ang takbo ng aking karera sa frontend, mula sa mga unang proyekto sa React hanggang sa trabaho sa mga product team.',
        },
        toolkit: {
          title: 'Mga gamit sa frontend',
          description:
            'Tuklasin ang mga teknolohiyang ginagamit ko sa paggawa ng mga interface, mula sa React at TypeScript hanggang sa mga testing tool.',
        },
        education: {
          title: 'Edukasyon at mga interes',
          description:
            'Tingnan ang aking edukasyon at mga interes sa labas ng frontend development.',
        },
      },
    },
    home: {
      pageTitle: '{{name}} - Portfolio',
      heroEyebrow: 'Frontend development',
      since2017: 'Mula 2017',
      facts: {
        experienceLabel: 'Karanasan',
        experienceValue: '9+ taon · 7+ React at TypeScript',
        currentLabel: 'Kasalukuyan',
        currentValue: 'KPMG · Makati, PH',
        focusLabel: 'Tuon',
        focusValue: 'Frontend architecture at testing',
      },
      currentExperience:
        'Kasalukuyang nasa <company>{{company}}</company> bilang <role>{{role}}</role>.',
      previousExperience:
        'Dati akong {{felixRole}} sa <felix>{{felixCompany}}</felix> at {{fujitsuRole}} sa <fujitsu>{{fujitsuCompany}}</fujitsu>.',
      portraitAlt: 'Larawan ni {{name}}',
      contact: 'Email',
      aboutEyebrow: 'Pagpapakilala',
      aboutTitle: 'Tungkol',
      experienceEyebrow: 'Kasaysayan ng trabaho',
      experienceTitle: 'Karanasan',
      aboutDescription:
        'Senior Frontend Developer na may mahigit 9 na taong karanasan sa software development, kabilang ang mahigit 7 taon sa pagbuo ng mga React at TypeScript application. Sa KPMG, bumuo ako ng mga proof of concept na nakatulong upang makuha ang isang proyekto at maaprubahan ang pondo para sa isa pa. Dati akong isa sa apat na team lead sa isang banking project para sa kliyenteng Hapones, na gumabay sa 5 hanggang 8 developer habang nagsusulat ng production code. Nakatuon ang trabaho ko sa frontend performance, automated testing, at paghahatid sa production.',
      education: 'Edukasyon',
      expertise: 'Mga kasanayang teknikal',
      technologies: 'Mga teknolohiya',
      contactTitle: 'Kontak',
      contactEyebrow: 'Mga katanungan',
      contactHeadline: 'Makipag-ugnayan',
      contactDescription: 'Mag-email nang direkta o gamitin ang form sa ibaba.',
      sendMessage: 'Magpadala ng mensahe',
      messageDeliveryHint: 'Magbubukas ng handang draft sa iyong email app.',
      name: 'Pangalan',
      email: 'Email',
      subject: 'Paksa',
      message: 'Mensahe',
      namePlaceholder: 'Iyong pangalan',
      emailPlaceholder: 'pangalan@example.com',
      subjectCollaboration: 'Katanungan sa proyekto',
      subjectOpportunity: 'Katanungan sa posisyon',
      subjectOther: 'Pangkalahatang katanungan',
      messagePlaceholder: 'Isulat ang iyong mensahe…',
      openEmailApp: 'Buksan ang email app',
      clearForm: 'Burahin',
      copyMessage: 'Kopyahin ang draft',
      messageCopied: 'Nakopya sa clipboard.',
      copyFailed: 'Hindi makopya. Mag-email nang direkta sa {{email}}.',
      draftReady:
        'Handa na ang draft para sa {{email}}. Kopyahin ito sa ibaba kung hindi bumukas ang email app mo.',
      draftTo: 'Para kay',
      resumeLink: 'Resume (PDF)',
      opensInNewTab: 'Magbubukas sa bagong tab',
      validation: {
        nameRequired: 'Ilagay ang iyong pangalan.',
        nameMaxLength: 'Ang pangalan ay dapat {{max}} karakter o mas kaunti.',
        emailRequired: 'Ilagay ang iyong email address.',
        emailInvalid: 'Maglagay ng wastong email address.',
        emailMaxLength: 'Ang email address ay dapat {{max}} karakter o mas kaunti.',
        subjectRequired: 'Pumili ng paksa.',
        messageRequired: 'Ilagay ang iyong mensahe.',
        messageMaxLength: 'Ang mensahe ay dapat {{max}} karakter o mas kaunti.',
      },
    },
    footer: {
      poweredBy: 'Pinapagana ng',
      realtimeDemo: 'Realtime na Demo · Tic Tac Toe',
    },
    portfolio: {
      profile: {
        role: 'Senior Frontend Developer | React at TypeScript',
        footerRole: 'Frontend Developer',
      },
      present: 'Kasalukuyan',
      experience: {
        kpmg: {
          role: 'Senior Frontend Developer',
          location: 'Hybrid · Makati City, Pilipinas',
          highlights: {
            prototypeConversion:
              'Muling binuo ang isang Lovable prototype bilang React at TypeScript proof of concept gamit ang TanStack Query, Zustand, at Tailwind CSS, kasama ang mga migration prompt at workflow na nakatulong upang makuha ang proyekto.',
            documentReview:
              'Binuo ang mga flow para sa upload, analysis, pagsusuri, at export ng isang document review proof of concept na may text highlighting, inline na pag-edit ng findings, at redaction sa export; naaprubahan para sa pondo at patuloy na development.',
            documentScanner:
              'Nagdagdag ng frontend document queueing gamit ang TanStack Query at Zustand, nag-ayos ng bug sa React Hook Form na humaharang sa muling pag-upload pagkatapos ng error, at ginawang mas malinaw ang validation sa engagement form.',
            auditWorkflow:
              'Bumuo ng mga prefilled client form, multi-step na audit workflow, mga Recharts visualization, at reusable na Storybook component.',
            codeReviewsAndTesting:
              'Bumubuo ng mga interface gamit ang Material UI at Redux Toolkit, nagsusuri ng mga pull request, nag-aayos ng mga isyu sa state, at nagpapanatili ng mga test gamit ang Jest at React Testing Library.',
          },
        },
        felix: {
          role: 'Frontend Developer',
          location: 'Remote',
          highlights: {
            dropdownOptimization:
              'Ginamit ang react-virtualized sa mga dropdown na may 5,000 record upang mga nakikitang row lamang ang ma-render.',
            tenderRequests:
              'Naglabas ng post-RFQ vendor request workflow para sa binagong quote, presyo, dokumento, at paglilinaw, kasama ang kaukulang update sa legacy CodeIgniter code.',
            uiAndFeatures:
              'Nagpatupad ng mga responsive na React at TypeScript feature mula sa Figma, kabilang ang user at panel management na nakakonekta sa REST API at Auth0 login.',
            microfrontend:
              'Pinag-isa ang Tailwind CSS configuration sa mga repository ng legacy frontend, Storybook, at microfrontend, at nagdagdag ng mga feature sa microfrontend app.',
            qualityAndOnboarding:
              'Sinuri ang mga bottleneck sa rendering at state gamit ang React Profiler at Redux DevTools, nagsulat ng mga test sa Jest at React Testing Library, nagsuri ng code, at nag-onboard ng bagong developer.',
            deliveryAndLegacy:
              'Namahala sa paghahatid mula sa estimation hanggang CI/CD release at nagpanatili ng mga Laravel at CodeIgniter system, kabilang ang data migration at pag-aayos ng bug.',
          },
        },
        fujitsu: {
          role: 'Application Systems Engineer',
          location: 'Cebu City, Pilipinas',
          highlights: {
            bankingProject:
              'Mula sa apat na miyembrong React at TypeScript banking team, naging isa sa apat na team lead na gumabay sa 5–8 developer habang nagsusulat ng code at nagsasagawa ng review, testing, at pagsasanay sa React at Redux.',
            bankingPrototype:
              'Pangunahing frontend developer para sa isang React, TypeScript, at Redux-Saga banking proof of concept, at nagsanay ng mga bagong engineer habang lumalaki ang proyekto.',
            earlierWork:
              'Gumawa ng dokumentasyon para sa isang legacy VB.NET application at nagsagawa ng isang taong manual software testing.',
          },
        },
      },
      skills: {
        frontend: 'Frontend development',
        stateDataForms: 'State, data at mga form',
        architectureDelivery: 'Arkitektura at paghahatid',
        testingDebugging: 'Testing at pag-debug',
        tools: 'Mga tool',
        ai: 'Development sa tulong ng AI',
      },
      education: {
        university: {
          program: 'Batsilyer ng Agham sa Computer Science',
          location: 'Baybay City, Leyte, Pilipinas',
        },
      },
      contact: {
        email: 'Email',
        phone: 'Telepono',
        linkedin: 'LinkedIn',
        github: 'GitHub',
      },
    },
  },
};
