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
      ticTacToe: 'Tic Tac Toe',
      homeLabel: '{{name}}, pumunta sa home page',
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
        'Dati akong {{felixRole}} sa <felix>{{felixCompany}}</felix>, at {{fujitsuRole}} sa <fujitsu>{{fujitsuCompany}}</fujitsu>.',
      portraitAlt: 'Larawan ni {{name}}',
      contact: 'Mag-email sa akin',
      aboutEyebrow: 'Pagpapakilala',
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
      opensInNewTab: 'Magbubukas sa bagong tab',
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
    ticTacToe: {
      eyebrow: 'Interactive na Laro',
      title: 'Tic Tac Toe',
      description:
        'Makipaglaro sa ibang manlalaro online gamit ang Supabase Realtime na may custom na pangalan, kulay, tile effects, at kasaysayan ng laro.',
      defaults: {
        player1: 'Manlalaro 1',
        player2: 'Manlalaro 2',
        bot: 'Bot',
      },
      modes: {
        single: 'Isang manlalaro',
        multiplayer: 'Dalawang manlalaro',
        online: 'Online',
      },
      difficulty: {
        easy: 'Madali',
        medium: 'Katamtaman',
        hard: 'Mahirap',
      },
      colors: {
        teal: 'Teal',
        cobalt: 'Cobalt',
        violet: 'Lila',
        rose: 'Rosas',
        amber: 'Amber',
        cyan: 'Cyan',
        orange: 'Kahel',
        emerald: 'Esmeralda',
      },
      setup: {
        modeGroupLabel: 'Paraan ng paglalaro',
        difficultyLabel: 'Antas ng AI',
        soundOn: 'May tunog ang effects',
        soundOff: 'Naka-mute ang tunog',
        player1Label: 'Manlalaro 1',
        player2Label: 'Manlalaro 2',
        botLabel: 'Kalabang AI',
        youBadge: 'Ikaw',
        liveBadge: 'Online',
        yourProfileLabel: 'Iyong profile sa online',
        opponentSlotLabel: 'Kalaban online',
        pendingMarkLabel: 'Itatakda sa silid',
        waitingOpponentCardTitle: 'Naghihintay sa pagsali ng kalaban',
        waitingOpponentCardHint:
          'Ibahagi ang invite link. Kusang magsi-sync ang pangalan, kulay, at tira niya.',
        preJoinOpponentCardHint:
          'Gumawa ng room o tanggapin ang invite link para makipaglaro sa ibang tao online.',
        markLabel: 'Tanda: {{mark}}',
        colorLabel: 'Kulay ng manlalaro',
        customColor: 'Custom',
        customColorAria: 'Custom na kulay para kay {{player}}',
        colorPresetsAria: 'Mga nakahandang kulay para kay {{player}}',
      },
      online: {
        panelTitle: 'Online na silid · Supabase Realtime',
        notConfiguredTitle: 'Kailangan ng Supabase environment variables para sa Online mode',
        notConfiguredDescription:
          'Ilagay ang VITE_SUPABASE_URL at VITE_SUPABASE_PUBLISHABLE_KEY sa apps/portfolio/.env.local para makakonekta sa online rooms.',
        notConfiguredShort: 'Idagdag ang Supabase public env vars para maglaro online',
        createPrompt:
          'I-customize ang iyong pangalan at kulay sa itaas, pagkatapos ay gumawa ng room para makakuha ng invite link.',
        createRoom: 'Gumawa ng online room',
        joinPrompt:
          'I-customize ang iyong pangalan at kulay sa itaas, pagkatapos ay sumali sa room.',
        roomCodeLabel: 'Sumali gamit ang room code',
        roomCodePlaceholder: 'hal. K7M9P2',
        joinRoom: 'Sumali sa room',
        roomBadge: 'Room {{code}}',
        copyLink: 'Kopyahin ang invite link',
        copiedLink: 'Nakopya ang link!',
        leaveRoom: 'Umalis sa room',
        statusIdle: 'Gumawa ng online room para makapaglaro',
        statusConnecting: 'Kumokonekta sa room {{code}}…',
        statusWaitingOpponent: 'Naghihintay ng kalaban sa room {{code}}…',
        statusConnected: 'Nakakonekta · 2 manlalaro sa room',
        yourTurn: 'Tira mo na · {{player}} ({{mark}})',
        opponentTurn: 'Naghihintay kay {{player}} ({{mark}})…',
        errors: {
          missing_config:
            'Hindi pa naka-configure ang Supabase Realtime. Idagdag ang VITE_SUPABASE_URL at VITE_SUPABASE_PUBLISHABLE_KEY.',
          invalid_room_code:
            'Maglagay ng wastong 4–12 karakter na room code gamit ang mga letra at numero.',
          room_full:
            'Puno na ang room na ito (dalawang manlalaro ang nakakonekta). Subukan ang iba.',
          channel_error:
            'Hindi makakonekta sa Supabase Realtime. Suriin ang koneksyon at subukan muli.',
          timed_out: 'Nag-time out ang koneksyon sa online room. Subukan muli.',
          disconnected: 'Naputol ang koneksyon sa online room.',
        },
      },
      status: {
        turn: 'Tira ni {{player}} ({{mark}})',
        botThinking: 'Nag-iisip si {{player}}…',
        won: 'Panalo si {{player}} ({{mark}})!',
        draw: 'Tabla ang laro!',
      },
      board: {
        gridLabel: 'Board ng Tic Tac Toe',
        moveCount: '{{count}} / 9 tira',
        emptyCellAria: 'Hilera {{row}}, Hanay {{column}} ({{code}}), walang laman',
        occupiedCellAria: 'Hilera {{row}}, Hanay {{column}} ({{code}}), {{mark}} ni {{player}}',
        undo: 'Ibalik ang tira',
        restartRound: 'Ulitin ang round',
        playAgain: 'Maglaro muli',
      },
      scoreboard: {
        title: 'Talaan ng Iskor',
        totalMatches: '{{count}} laro',
        draws: 'Tabla',
      },
      history: {
        panelAria: 'Iskor at kasaysayan ng laro',
        moveLogTitle: 'Mga tira sa kasalukuyang laro',
        moveLogCaption: 'Talaan ng bawat tira sa kasalukuyang laro ng Tic Tac Toe',
        moveLogEmpty: 'Pumili ng kahit anong tile sa board upang maitala ang unang tira.',
        matchHistoryTitle: 'Kasaysayan ng mga laro',
        matchHistoryCaption: 'Mga natapos na laro ng Tic Tac Toe at ang mga nanalo',
        matchHistoryEmpty:
          'Tapusin ang isang round upang maisave ang resulta sa talahanayan ng kasaysayan.',
        clearHistory: 'Burahin',
        rewind: 'Balikan',
        latestMove: 'Pinakabago',
        modeBot: 'Bot · {{difficulty}}',
        versus: 'laban kay',
        drawBadge: 'Tabla',
        columns: {
          turn: '#',
          player: 'Manlalaro',
          tile: 'Tile',
          action: 'Aksyon',
          game: '#',
          mode: 'Laro',
          result: 'Nanalo',
          moves: 'Tira',
        },
      },
    },
    portfolio: {
      profile: {
        role: 'Senior na Frontend Developer | React at TypeScript',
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
