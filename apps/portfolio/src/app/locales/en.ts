export const en = {
  translation: {
    navigation: {
      skipToContent: 'Skip to main content',
      primary: 'Primary navigation',
      home: 'Home',
      ticTacToe: 'Tic Tac Toe',
      homeLabel: '{{name}}, home',
      language: 'Language',
      switchToDark: 'Switch to dark mode',
      switchToLight: 'Switch to light mode',
    },
    notFound: {
      title: 'Page not found',
      description: 'The page you requested does not exist.',
      home: 'Go home',
    },
    about: {
      label: 'About',
      builtWith: 'Built with',
      backHome: 'Back home',
      shopDemo: 'View shop demo',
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
        storefront: {
          title: 'Interactive storefront',
          description: 'Browse sample products, filter availability, and manage a cart.',
        },
      },
    },
    home: {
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
      resumeLink: 'Resume (PDF)',
      opensInNewTab: 'Opens in a new tab',
      validation: {
        nameRequired: 'Enter your name.',
        emailRequired: 'Enter your email address.',
        emailInvalid: 'Enter a valid email address.',
        subjectRequired: 'Choose a subject.',
        messageRequired: 'Enter a message.',
      },
    },
    footer: {
      poweredBy: 'Powered By',
      realtimeDemo: 'Realtime Demo · Tic Tac Toe',
    },
    ticTacToe: {
      eyebrow: 'Realtime Demo',
      title: 'Tic Tac Toe',
      description:
        'Play solo against a local AI opponent or challenge another player online via Supabase Realtime with custom names, colors, tile effects, and live match history.',
      defaults: {
        player1: 'Player 1',
        player2: 'Player 2',
        bot: 'Bot',
      },
      modes: {
        single: 'Single player',
        multiplayer: 'Multiplayer',
        online: 'Online',
      },
      difficulty: {
        easy: 'Easy',
        medium: 'Medium',
        hard: 'Hard',
      },
      colors: {
        teal: 'Teal',
        cobalt: 'Cobalt',
        violet: 'Violet',
        rose: 'Rose',
        amber: 'Amber',
        cyan: 'Cyan',
        orange: 'Orange',
        emerald: 'Emerald',
      },
      setup: {
        modeGroupLabel: 'Game mode',
        difficultyLabel: 'AI difficulty',
        soundOn: 'Sound effects on',
        soundOff: 'Sound effects muted',
        player1Label: 'Player 1',
        player2Label: 'Player 2',
        botLabel: 'AI Opponent',
        youBadge: 'You',
        liveBadge: 'Online',
        yourProfileLabel: 'Your online profile',
        opponentSlotLabel: 'Online opponent',
        pendingMarkLabel: 'Seat assigned in room',
        waitingOpponentCardTitle: 'Waiting for opponent to join',
        waitingOpponentCardHint:
          'Share your invite link. Their name, mark color, and moves sync live.',
        preJoinOpponentCardHint:
          'Create a room or accept an invitation link to pair up with another player online.',
        markLabel: 'Mark: {{mark}}',
        colorLabel: 'Player color',
        customColor: 'Custom',
        customColorAria: 'Custom color for {{player}}',
        colorPresetsAria: 'Preset colors for {{player}}',
      },
      online: {
        panelTitle: 'Online room · Supabase Realtime',
        notConfiguredTitle: 'Supabase environment variables required for Online mode',
        notConfiguredDescription:
          'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in apps/portfolio/.env.local to connect online rooms.',
        notConfiguredShort: 'Add Supabase public env vars to play online',
        createPrompt:
          'Customize your player name and color above, then create a room or join with a code or link.',
        createRoom: 'Create online room',
        visibilityLabel: 'Room visibility',
        visibilityPublic: 'Public',
        visibilityPrivate: 'Private (invite-only)',
        visibilityPublicHint: 'Listed in Available rooms below so anyone can join.',
        visibilityPrivateHint:
          'Hidden from Available rooms — joinable only with the room code or invite link.',
        availableRoomsTitle: 'Available rooms',
        availableRoomsCount: '{{count}} open',
        availableRoomsLive: 'Live',
        availableRoomsLoading: 'Connecting…',
        availableRoomsLoadingDescription: 'Checking for open public rooms…',
        availableRoomsEmpty:
          'No public rooms open right now. Create a public room above or join a private room with a code or link.',
        availableRoomsError:
          'Unable to load available rooms right now. You can still join with a room code or invite link.',
        joinListedRoom: 'Join',
        joinListedRoomAria: 'Join {{player}} in room {{code}}',
        joinPrompt: 'Customize your player name and color above, then join this room.',
        roomCodeLabel: 'Join with room code or invite link',
        roomCodePlaceholder: 'e.g. K7M9P2 or paste invite link',
        joinRoom: 'Join room',
        roomBadge: 'Room {{code}}',
        copyLink: 'Copy invite link',
        copiedLink: 'Invite link copied!',
        copyCode: 'Copy code',
        copiedCode: 'Code copied!',
        reconnect: 'Reconnect',
        leaveRoom: 'Leave room',
        statusIdle: 'Create an online room to start playing',
        statusConnecting: 'Connecting to room {{code}}…',
        statusWaitingOpponent: 'Waiting for opponent in room {{code}}…',
        statusConnected: 'Connected · 2 players in room',
        waitingRoomTitle: 'Waiting for your opponent to join',
        waitingRoomDescription:
          'Share the room code or invite link below. The game starts automatically as soon as your opponent joins.',
        waitingRoomReady: 'Ready',
        waitingRoomOpponentPending: 'Waiting to join…',
        waitingRoomErrorTitle: 'Unable to connect to room',
        opponentLabel: 'Opponent',
        yourTurn: 'Your turn · {{player}} ({{mark}})',
        opponentTurn: 'Waiting for opponent · {{player}} ({{mark}})…',
        errors: {
          missing_config:
            'Supabase Realtime is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
          invalid_room_code:
            'Enter a valid 4–12 character room code or paste a valid room invite link.',
          room_not_found:
            'This room does not exist or has no active host. Ask a player to create a room and share the invite link.',
          room_full: 'This room already has two players connected. Leave and try another room.',
          channel_error: 'Unable to reach Supabase Realtime. Check your connection and try again.',
          timed_out: 'Connection to the online room timed out. Please try again.',
          disconnected: 'Disconnected from the online room.',
        },
      },
      status: {
        turn: "{{player}}'s turn ({{mark}})",
        botThinking: '{{player}} is thinking…',
        won: '{{player}} ({{mark}}) wins!',
        draw: "It's a draw!",
      },
      board: {
        gridLabel: 'Tic Tac Toe board',
        moveCount: '{{count}} / 9 moves',
        emptyCellAria: 'Row {{row}}, Column {{column}} ({{code}}), empty',
        occupiedCellAria: 'Row {{row}}, Column {{column}} ({{code}}), {{mark}} by {{player}}',
        undo: 'Undo move',
        editProfile: 'Edit profile',
        restartRound: 'Restart round',
        playAgain: 'Play again',
      },
      dialogs: {
        closeLabel: 'Close confirmation dialog',
        leaveRoom: {
          title: 'Leave this room?',
          activeDescription:
            'Leaving disconnects you from the match. This room’s scoreboard and game history will be cleared and are not saved to a database.',
          waitingDescription:
            'You will leave room {{code}} and return to setup. Any shared invite link will no longer connect to you.',
          confirm: 'Leave room',
          cancel: 'Stay in room',
        },
        restartRound: {
          title: 'Restart this round?',
          description:
            'This clears the current board for both players and randomly chooses who moves first. Completed games on the scoreboard stay intact.',
          confirm: 'Restart round',
          cancel: 'Keep playing',
        },
        editProfile: {
          title: 'Edit your profile',
          description: 'Updates your name and mark color live for both players in this room.',
          soloDescription: 'Updates your name and mark color for solo matches.',
          nameLabel: 'Player name',
          closeLabel: 'Close profile editor',
          done: 'Done',
        },
        joinRoom: {
          title: 'Join a room',
          description: 'Enter a room code or paste an invite link to join your opponent.',
          closeLabel: 'Close join room dialog',
          cancel: 'Cancel',
        },
      },
      scoreboard: {
        title: 'Scoreboard',
        totalMatches: '{{count}} games',
        draws: 'Draws',
      },
      history: {
        panelAria: 'Game scoreboard and history',
        roomOnlyBadge: 'This room only',
        roomOnlyTitle: 'This room only — not saved to a database.',
        roomOnlyDescription:
          'The scoreboard and game history stay in this room only and reset once you leave.',
        moveLogTitle: 'Current game moves',
        moveLogCaption: 'Move-by-move history of the active Tic Tac Toe round',
        moveLogEmpty: 'Select any tile on the board to record the first move.',
        matchHistoryTitle: 'Game history',
        matchHistoryCaption: 'Completed Tic Tac Toe games and winners',
        matchHistoryEmpty:
          'Finish a round to record its result for this room only (nothing is saved to a database).',
        matchHistoryEmptyLocal: 'Finish a round to record its result for this session.',
        clearHistory: 'Clear history',
        rewind: 'Rewind',
        latestMove: 'Latest',
        modeBot: 'Bot · {{difficulty}}',
        versus: 'vs',
        drawBadge: 'Draw',
        columns: {
          turn: '#',
          player: 'Player',
          tile: 'Tile',
          action: 'Action',
          game: '#',
          mode: 'Match',
          result: 'Winner',
          moves: 'Moves',
        },
      },
      techStack: {
        eyebrow: 'Tech Stack',
        title: 'Technologies powering this page',
        description:
          'Built with client-side browser APIs and ephemeral realtime messaging—no custom backend server or database required.',
        items: {
          reactTypescript: {
            name: 'React 19 & TypeScript',
            detail:
              'Component architecture, reducer-managed match state, and typed realtime protocol validation.',
          },
          supabaseRealtime: {
            name: 'Supabase Realtime',
            detail:
              'Ephemeral Presence and Broadcast channels for 2-player rooms, live moves, and rematch sync.',
          },
          tailwindUi: {
            name: 'Tailwind CSS & @portfolio/ui',
            detail:
              'Responsive layout, shared accessible UI components, theme tokens, and CSS Module tile effects.',
          },
          webAudio: {
            name: 'Web Audio API',
            detail:
              'Browser-synthesized sound effects for moves, wins, and draws with zero external audio files.',
          },
          webCrypto: {
            name: 'Web Crypto API',
            detail:
              'Cryptographically random room codes, client IDs, and randomized opening turns.',
          },
          routerI18n: {
            name: 'React Router & i18next',
            detail: 'Shareable ?room= invite links and live English/Filipino localization.',
          },
        },
      },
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
