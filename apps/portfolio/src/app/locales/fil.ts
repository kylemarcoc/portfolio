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
      realtimeDemo: 'Realtime na Demo · Tic Tac Toe',
    },
    ticTacToe: {
      eyebrow: 'Realtime na Demo',
      title: 'Tic Tac Toe',
      description:
        'Maglaro nang solo laban sa lokal na AI o makipaglaro sa ibang manlalaro online gamit ang Supabase Realtime na may custom na pangalan, kulay, tile effects, at kasaysayan ng laro.',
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
          'I-customize ang iyong pangalan at kulay sa itaas, pagkatapos ay gumawa ng room o sumali gamit ang code o link.',
        createRoom: 'Gumawa ng online room',
        visibilityLabel: 'Visibility ng room',
        visibilityPublic: 'Pampubliko',
        visibilityPrivate: 'Pribado (invite lang)',
        visibilityPublicHint:
          'Makikita sa Mga bukas na room sa ibaba para makasali ang kahit sino.',
        visibilityPrivateHint:
          'Nakatago sa listahan ng mga room — makakasali lang gamit ang room code o invite link.',
        availableRoomsTitle: 'Mga bukas na room',
        availableRoomsCount: '{{count}} bukas',
        availableRoomsLive: 'Live',
        availableRoomsLoading: 'Kumokonekta…',
        availableRoomsLoadingDescription: 'Sinusuri ang mga bukas na pampublikong room…',
        availableRoomsEmpty:
          'Walang bukas na pampublikong room ngayon. Gumawa ng pampublikong room sa itaas o sumali sa pribadong room gamit ang code o link.',
        availableRoomsError:
          'Hindi ma-load ang mga bukas na room ngayon. Maaari ka pa ring sumali gamit ang room code o invite link.',
        joinListedRoom: 'Sumali',
        joinListedRoomAria: 'Sumali kay {{player}} sa room {{code}}',
        joinPrompt:
          'I-customize ang iyong pangalan at kulay sa itaas, pagkatapos ay sumali sa room.',
        roomCodeLabel: 'Sumali gamit ang room code o invite link',
        roomCodePlaceholder: 'hal. K7M9P2 o i-paste ang invite link',
        joinRoom: 'Sumali sa room',
        roomBadge: 'Room {{code}}',
        copyLink: 'Kopyahin ang invite link',
        copiedLink: 'Nakopya ang link!',
        copyCode: 'Kopyahin ang code',
        copiedCode: 'Nakopya ang code!',
        reconnect: 'Kumonekta muli',
        leaveRoom: 'Umalis sa room',
        statusIdle: 'Gumawa ng online room para makapaglaro',
        statusConnecting: 'Kumokonekta sa room {{code}}…',
        statusWaitingOpponent: 'Naghihintay ng kalaban sa room {{code}}…',
        statusConnected: 'Nakakonekta · 2 manlalaro sa room',
        waitingRoomTitle: 'Naghihintay sa pagsali ng iyong kalaban',
        waitingRoomDescription:
          'Ibahagi ang room code o invite link sa ibaba. Kusang magsisimula ang laro kapag sumali na ang iyong kalaban.',
        waitingRoomReady: 'Handa na',
        waitingRoomOpponentPending: 'Naghihintay na sumali…',
        waitingRoomErrorTitle: 'Hindi makakonekta sa room',
        opponentLabel: 'Kalaban',
        yourTurn: 'Tira mo na · {{player}} ({{mark}})',
        opponentTurn: 'Naghihintay sa kalaban · {{player}} ({{mark}})…',
        errors: {
          missing_config:
            'Hindi pa naka-configure ang Supabase Realtime. Idagdag ang VITE_SUPABASE_URL at VITE_SUPABASE_PUBLISHABLE_KEY.',
          invalid_room_code:
            'Maglagay ng wastong 4–12 karakter na room code o mag-paste ng wastong room invite link.',
          room_not_found:
            'Hindi umiiral ang room na ito o walang aktibong host. Magpagawa muna ng room at gamitin ang invite link.',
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
        editProfile: 'I-edit ang profile',
        restartRound: 'Ulitin ang round',
        playAgain: 'Maglaro muli',
      },
      dialogs: {
        closeLabel: 'Isara ang dialog ng kumpirmasyon',
        leaveRoom: {
          title: 'Umalis sa room na ito?',
          activeDescription:
            'Mapuputol ang koneksyon mo sa laro kapag umalis ka. Mabubura ang talaan ng iskor at kasaysayan ng mga laro sa room na ito at hindi ito naka-save sa database.',
          waitingDescription:
            'Aalis ka sa room {{code}} at babalik sa setup. Hindi na makakakonekta sa iyo ang naibahaging invite link.',
          confirm: 'Umalis sa room',
          cancel: 'Manatili sa room',
        },
        restartRound: {
          title: 'Ulitin ang round na ito?',
          description:
            'Buburahin nito ang kasalukuyang board para sa parehong manlalaro at random na pipili kung sino ang unang titira. Mananatili ang mga natapos na laro sa talaan ng iskor.',
          confirm: 'Ulitin ang round',
          cancel: 'Ipagpatuloy ang laro',
        },
        editProfile: {
          title: 'I-edit ang iyong profile',
          description:
            'Kusang ia-update ang pangalan at kulay ng tanda mo para sa parehong manlalaro sa room na ito.',
          soloDescription: 'Ina-update ang iyong pangalan at kulay ng tanda para sa solo na laro.',
          nameLabel: 'Pangalan ng manlalaro',
          closeLabel: 'Isara ang pag-edit ng profile',
          done: 'Tapos na',
        },
        joinRoom: {
          title: 'Sumali sa isang room',
          description:
            'Maglagay ng room code o mag-paste ng invite link upang makasali sa iyong kalaban.',
          closeLabel: 'Isara ang dialog ng pagsali sa room',
          cancel: 'Kanselahin',
        },
      },
      scoreboard: {
        title: 'Talaan ng Iskor',
        totalMatches: '{{count}} laro',
        draws: 'Tabla',
      },
      history: {
        panelAria: 'Iskor at kasaysayan ng laro',
        roomOnlyBadge: 'Sa room lang na ito',
        roomOnlyTitle: 'Sa room lang na ito — hindi naka-save sa database.',
        roomOnlyDescription:
          'Ang talaan ng iskor at kasaysayan ng mga laro ay para lamang sa room na ito at mawawala kapag umalis ka.',
        moveLogTitle: 'Mga tira sa kasalukuyang laro',
        moveLogCaption: 'Talaan ng bawat tira sa kasalukuyang laro ng Tic Tac Toe',
        moveLogEmpty: 'Pumili ng kahit anong tile sa board upang maitala ang unang tira.',
        matchHistoryTitle: 'Kasaysayan ng mga laro',
        matchHistoryCaption: 'Mga natapos na laro ng Tic Tac Toe at ang mga nanalo',
        matchHistoryEmpty:
          'Tapusin ang isang round upang maitala ang resulta para sa room lang na ito (walang naka-save sa database).',
        matchHistoryEmptyLocal:
          'Tapusin ang isang round upang maitala ang resulta para sa session na ito.',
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
      techStack: {
        eyebrow: 'Mga Teknolohiya',
        title: 'Mga teknolohiyang ginagamit sa pahinang ito',
        description:
          'Binuo gamit ang client-side na browser APIs at pansamantalang realtime messaging—walang custom na backend server o database na kailangan.',
        items: {
          reactTypescript: {
            name: 'React 19 at TypeScript',
            detail:
              'Estruktura ng mga component, reducer-based na estado ng laro, at typed na beripikasyon ng realtime protocol.',
          },
          supabaseRealtime: {
            name: 'Supabase Realtime',
            detail:
              'Pansamantalang Presence at Broadcast channels para sa dalawang manlalaro, live na tira, at rematch sync.',
          },
          tailwindUi: {
            name: 'Tailwind CSS at @portfolio/ui',
            detail:
              'Responsive na layout, shared na accessible UI components, theme tokens, at CSS Module tile effects.',
          },
          webAudio: {
            name: 'Web Audio API',
            detail:
              'Tunog na nililikha mismo sa browser para sa bawat tira, panalo, at tabla nang walang external audio files.',
          },
          webCrypto: {
            name: 'Web Crypto API',
            detail:
              'Cryptographically random na room codes, client IDs, at random na pagpili ng unang titira.',
          },
          routerI18n: {
            name: 'React Router at i18next',
            detail:
              'Naibabahaging ?room= invite links at live na pagsasalin sa Ingles at Filipino.',
          },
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
