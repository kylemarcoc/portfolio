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
      label: 'Pangunahing nabigasyon',
      homeLabel: '{{name}}, pumunta sa home page',
      work: 'Mga gawa',
      about: 'Tungkol',
      experience: 'Karanasan',
      contact: 'Makipag-ugnayan',
      language: 'Wika',
      switchToDark: 'Lumipat sa madilim na mode',
      switchToLight: 'Lumipat sa maliwanag na mode',
    },
    notFound: {
      title: 'Hindi makita ang pahina',
      description: 'Wala ang pahinang hiniling mo.',
      home: 'Bumalik sa home',
    },
    about: {
      label: 'Tungkol',
      builtWith: 'Ginamit na teknolohiya',
      backHome: 'Bumalik sa home',
      shopDemo: 'Tingnan ang demo ng tindahan',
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
        storefront: {
          title: 'Interactive na tindahan',
          description:
            'Mag-browse ng mga sample na produkto, i-filter ayon sa availability, at pamahalaan ang cart.',
        },
      },
    },
    home: {
      heroEyebrow: 'Frontend development',
      since2017: 'Mula 2017',
      currentExperience:
        'Kasalukuyang nasa <company>{{company}}</company> bilang <role>{{role}}</role>.',
      previousExperience:
        'Dati akong {{felixRole}} sa <felix>{{felixCompany}}</felix>, at {{fujitsuRole}} sa <fujitsu>{{fujitsuCompany}}</fujitsu>',
      portraitAlt: 'Larawan ni {{name}}',
      heroDescription:
        'Ginagawa kong responsive na React interface ang mga disenyo sa Figma at ikinokonekta ang mga ito sa REST API.',
      contact: 'Mag-email sa akin',
      aboutEyebrow: 'Profile',
      aboutTitle: 'Tungkol sa akin',
      experienceEyebrow: 'Mga naging trabaho',
      experienceTitle: 'Karanasan',
      aboutDescription:
        'Senior Frontend Developer na may mahigit 9 na taong karanasan sa software development, kabilang ang mahigit 7 taon sa pagbuo ng mga React at TypeScript application. Gumawa ako ng mga proof of concept sa KPMG na nakatulong upang makuha ang isang proyekto at maaprubahan ang pondo para sa isa pa. Dati akong isa sa apat na team lead sa isang banking project para sa kliyenteng Hapones, na gumabay sa 5 hanggang 8 developer habang patuloy na nagsusulat ng code. Kabilang sa aking karanasan ang frontend performance, testing, at paghahatid sa production.',
      education: 'Edukasyon',
      expertise: 'Kasanayang teknikal',
      technologies: 'Mga teknolohiya',
      contactTitle: 'Makipag-ugnayan',
      contactEyebrow: 'Magpadala ng mensahe',
      contactHeadline: 'May proyekto, oportunidad, o ideya ka ba?',
      contactDescription:
        'Gusto kong marinig ang tungkol dito. Magpadala ng mensahe at sasagot ako sa lalong madaling panahon.',
      sendMessage: 'Magpadala ng mensahe',
      messageDeliveryHint: 'Bubuksan ang email app mo kasama ang mensaheng handa nang ipadala.',
      name: 'Pangalan',
      email: 'Email',
      subject: 'Paksa',
      message: 'Mensahe',
      namePlaceholder: 'Iyong pangalan',
      emailPlaceholder: 'Iyong email',
      subjectCollaboration: 'Pakikipagtulungan sa proyekto',
      subjectOpportunity: 'Oportunidad sa trabaho',
      subjectOther: 'Iba pa',
      messagePlaceholder: 'Ikuwento ang iyong proyekto, oportunidad, o ideya…',
      openEmailApp: 'Buksan ang email app',
      resumeLink: 'Resume (PDF)',
      backToTop: 'Bumalik sa itaas',
      validation: {
        nameRequired: 'Ilagay ang iyong pangalan.',
        emailRequired: 'Ilagay ang iyong email address.',
        emailInvalid: 'Maglagay ng wastong email address.',
        subjectRequired: 'Pumili ng paksa.',
        messageRequired: 'Ilagay ang iyong mensahe.',
      },
    },
    footer: {
      poweredBy: 'Pinapagana ng',
    },
    portfolio: {
      profile: {
        role: 'Senior na Frontend Developer | React at TypeScript',
        summary:
          'Nakagawa ako ng mga de-kalidad na frontend experience sa mga moderno at legacy na application.',
        footerRole: 'Frontend Developer',
      },
      present: 'Kasalukuyan',
      experience: {
        kpmg: {
          role: 'Senior na Frontend Developer',
          location: 'Hybrid · Makati City, Pilipinas',
          highlights: {
            prototypeConversion:
              'Ginawang React at TypeScript proof of concept ang isang Lovable prototype gamit ang TanStack Query, Zustand, at Tailwind CSS. Gumawa ng mga prompt at migration workflow para sa conversion. Nakatulong ang proof of concept upang makuha ang proyekto.',
            documentReview:
              'Binuo ang mga interface para sa landing, upload, analysis, pagsusuri ng findings, at export ng isang document review proof of concept. Nagdagdag ng awtomatikong pag-highlight ng teksto, pag-edit ng findings batay sa seleksyon, at anonymization at redaction sa export. Naaprubahan ang pondo para sa konsepto at nagpapatuloy ang development.',
            documentScanner:
              'Nagpatupad ng pila ng mga dokumento sa frontend gamit ang TanStack Query at Zustand. Inayos ang isyu sa React Hook Form na humaharang sa mga bagong upload pagkatapos ng error at pinahusay ang mga validation message sa engagement form.',
            auditWorkflow:
              'Bumuo ng mga nae-edit at may paunang datos na client form, mga workflow page, at stepper navigation para sa proseso ng audit. Nagdagdag ng mga Recharts visualization at reusable na Storybook component.',
            codeReviewsAndTesting:
              'Nagsusuri ng code ng mga kasamahan, nag-aayos ng mga isyu sa state management at debugging, at bumubuo ng mga interface gamit ang Material UI at Redux Toolkit. Nagsusulat ng mga test gamit ang Jest at React Testing Library.',
          },
        },
        felix: {
          role: 'Frontend Developer',
          location: 'Remote',
          highlights: {
            dropdownOptimization:
              'Pinahusay ang pagtugon ng mga dropdown na may 5,000 record sa pamamagitan ng pag-render lamang ng mga nakikitang row gamit ang react-virtualized.',
            tenderRequests:
              'Bumuo at nag-release ng feature para makahiling ang mga organisasyon ng binagong quote, presyo, dokumento, at paglilinaw mula sa mga napiling vendor matapos magsara ang RFQ. In-update ang legacy na CodeIgniter code para suportahan ang release.',
            uiAndFeatures:
              'Naghatid ng mga responsive na React at TypeScript feature mula sa mga disenyo sa Figma, kabilang ang pamamahala ng user at panel na nakakonekta sa REST API. Binuo ang login page gamit ang Auth0.',
            microfrontend:
              'Gumawa ng shared na Tailwind CSS configuration para sa mga repository ng legacy frontend, Storybook, at microfrontend. Nagdagdag ng mga bagong feature sa microfrontend application.',
            qualityAndOnboarding:
              'Sinuri ang mga isyu sa performance gamit ang React Profiler at Redux DevTools, nagsulat ng mga test gamit ang Jest at React Testing Library, nagsuri ng code, at gumabay sa isang developer sa mga gawain sa repository.',
            deliveryAndLegacy:
              'Naghatid ng mga pagbabago mula sa estimation hanggang CI/CD at production release. Sumuporta sa mga Laravel at CodeIgniter system, kabilang ang data migration at troubleshooting.',
          },
        },
        fujitsu: {
          role: 'Application Systems Engineer',
          location: 'Cebu City, Pilipinas',
          highlights: {
            bankingProject:
              'Mula sa React at TypeScript banking team na may apat na miyembro, naging isa sa apat na team lead. Gumabay sa 5 hanggang 8 developer habang patuloy na nagsusulat ng code, at tumulong sa review, testing, paglilipat ng kaalaman, at pagsasanay sa React Hooks, Redux, at component lifecycle.',
            bankingPrototype:
              'Naging pangunahing frontend developer para sa isang React at TypeScript banking proof of concept gamit ang Redux-Saga. Nagsanay ng mga bagong miyembro habang lumalawak ang proyekto matapos itong makuha.',
            earlierWork:
              'Gumawa ng dokumentasyon para sa isang legacy na VB.NET application at nagsagawa ng isang taong manual software testing.',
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
        university: { program: 'Batsilyer ng Agham sa Computer Science' },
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
