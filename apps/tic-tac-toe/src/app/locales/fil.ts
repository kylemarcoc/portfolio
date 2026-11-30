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
      backToPortfolio: 'Portfolio',
      backToPortfolioLabel: 'Bumalik sa Portfolio',
      language: 'Wika',
      switchToDark: 'Lumipat sa madilim na mode',
      switchToLight: 'Lumipat sa maliwanag na mode',
    },
    errorBoundary: {
      title: 'May nangyaring problema',
      description:
        'Nagkaroon ng hindi inaasahang aberya sa laro. Subukan muli upang maibalik ang pahina.',
      retry: 'Subukan muli',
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
          'Ilagay ang VITE_SUPABASE_URL at VITE_SUPABASE_PUBLISHABLE_KEY sa apps/tic-tac-toe/.env.local para makakonekta sa online rooms.',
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
            name: 'URL API at i18next',
            detail:
              'Naibabahaging ?room= invite links at live na pagsasalin sa Ingles at Filipino.',
          },
        },
      },
    },
  },
};
