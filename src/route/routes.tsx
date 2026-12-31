import CascadiaLobby from '@/features/cascadia/pages/Lobby';
import { Rankings as CascadiaRankings, Guide as CascadiaGuide, My as CascadiaMy } from '@/features/cascadia/pages/Community';
import CascadiaSession from '@/features/cascadia/pages/Session';
import CascadiaReplay from '@/features/cascadia/pages/Replay';
import HunaoLobby from "@/features/hunao/pages/Lobby";
import HunaoSession from "@/features/hunao/pages/Session";
import HunaoReplay from "@/features/hunao/pages/Replay";
import { Guide as HunaoGuide, Rankings as HunaoRankings, My as HunaoMy } from "@/features/hunao/pages/Community";
import GoldMinerLobby from "@/features/goldminer/pages/Lobby";
import GoldMinerSession from "@/features/goldminer/pages/Session";
import GoldMinerReplay from "@/features/goldminer/pages/Replay";
import {Guide as GoldMinerGuide, Rankings as GoldMinerRankings, My as GoldMinerMy} from "@/features/goldminer/pages/Community";
import SevenWondersLobby from '@/features/sevenwonders/pages/Lobby';
import { Guide as SevenWondersGuide, My as SevenWondersMy, Rankings as SevenWondersRankings } from '@/features/sevenwonders/pages/Community';
import YahtzeeLobby from '@/features/yahtzee/pages/Lobby';
import YahtzeeSession from '@/features/yahtzee/pages/Session';
import YahtzeeReplay from '@/features/yahtzee/pages/Replay';
import { Rankings as YahtzeeRankings, Guide as YahtzeeGuide, My as YahtzeeMy } from '@/features/yahtzee/pages/Community';
import TicketToRideLobby from '@/features/tickettoride/pages/Lobby';
import TicketToRideSession from '@/features/tickettoride/pages/Session';
import TicketToRideReplay from '@/features/tickettoride/pages/Replay';
import { Rankings as TicketToRideRankings, Guide as TicketToRideGuide, My as TicketToRideMy } from '@/features/tickettoride/pages/Community';
import CarcassonneLobby from '@/features/carcassonne/pages/Lobby';
import { Rankings as CarcassonneRankings, Guide as CarcassonneGuide, My as CarcassonneMy } from '@/features/carcassonne/pages/Community';
import CatanLobby from '@/features/catan/pages/Lobby';
import CatanSession from '@/features/catan/pages/Session';
import CatanReplay from '@/features/catan/pages/Replay';
import { Rankings as CatanRankings, Guide as CatanGuide, My as CatanMy } from '@/features/catan/pages/Community';
import AzulLobby from '@/features/azul/pages/Lobby';
import { Rankings as AzulRankings, Guide as AzulGuide, My as AzulMy } from '@/features/azul/pages/Community';
import AcquireLobby from "@/features/acquire/pages/Lobby";
import {
  Guide as AcquireGuide,
  My as AcquireMy,
  Rankings as AcquireRankings,
} from "@/features/acquire/pages/Community";
import DavinciLobby from "@/features/davinci/pages/Lobby";
import {
  Guide as DavinciGuide,
  My as DavinciMy,
  Rankings as DavinciRankings,
} from "@/features/davinci/pages/Community";
import SplendorLobby from "@/features/splendor/pages/Lobby";
import {
  Guide as SplendorGuide,
  My as SplendorMy,
  Rankings as SplendorRankings,
} from "@/features/splendor/pages/Community";
import YinshLobby from "@/features/yinsh/pages/Lobby";
import {
  Guide as YinshGuide,
  My as YinshMy,
  Rankings as YinshRankings,
} from "@/features/yinsh/pages/Community";
import OthelloLobby from "@/features/othello/pages/Lobby";
import {
  Guide as OthelloGuide,
  My as OthelloMy,
  Rankings as OthelloRankings,
} from "@/features/othello/pages/Community";
import QuoridorLobby from "@/features/quoridor/pages/Lobby";
import {
  Guide as QuoridorGuide,
  My as QuoridorMy,
  Rankings as QuoridorRankings,
} from "@/features/quoridor/pages/Community";
import HexLobby from "@/features/hex/pages/Lobby";
import { Guide as HexGuide, My as HexMy, Rankings as HexRankings } from "@/features/hex/pages/Community";
import OnitamaLobby from "@/features/onitama/pages/Lobby";
import {
  Guide as OnitamaGuide,
  My as OnitamaMy,
  Rankings as OnitamaRankings,
} from "@/features/onitama/pages/Community";
import HiveLobby from "@/features/hive/pages/Lobby";
import {
  Guide as HiveGuide,
  My as HiveMy,
  Rankings as HiveRankings,
} from "@/features/hive/pages/Community";
import FugitiveLobby from "@/features/fugitive/pages/Lobby";
import FugitiveGuide from "@/features/fugitive/pages/Guide";
import FugitiveCardLibrary from "@/features/fugitive/pages/CardLibrary";
import FugitiveRankings from "@/features/fugitive/pages/Rankings";
import FugitiveProfile from "@/features/fugitive/pages/Profile";
import WarChestLobby from "@/features/warchest/pages/Lobby";
import {
  Army as WarChestArmy,
  Guide as WarChestGuide,
  My as WarChestMy,
  Rankings as WarChestRankings,
} from "@/features/warchest/pages/Community";
import LoveLetterLobby from "@/features/loveletter/pages/Lobby";
import {
  Guide as LoveLetterGuide,
  My as LoveLetterMy,
  Rankings as LoveLetterRankings,
} from "@/features/loveletter/pages/Community";
import SixNimmtLobby from "@/features/sixnimmt/pages/Lobby";
import {
  Guide as SixNimmtGuide,
  My as SixNimmtMy,
  Rankings as SixNimmtRankings,
} from "@/features/sixnimmt/pages/Community";
import CantStopLobby from "@/features/cantstop/pages/Lobby";
import {
  Guide as CantStopGuide,
  My as CantStopMy,
  Rankings as CantStopRankings,
} from "@/features/cantstop/pages/Community";
import ForSaleLobby from "@/features/forsale/pages/Lobby";
import {
  Guide as ForSaleGuide,
  My as ForSaleMy,
  Rankings as ForSaleRankings,
} from "@/features/forsale/pages/Community";
import React, { lazy } from "react";
import { Navigate } from "react-router-dom";
const CarcassonneSession = lazy(() => import('@/features/carcassonne/pages/Session'));
const CarcassonneReplay = lazy(() => import('@/features/carcassonne/pages/Replay'));
const Home = lazy(() => import("@/features/home/pages/Home"));
const AdminApp = lazy(() => import("@/features/admin/AdminApp"));
const AcquireSession = lazy(() => import("@/features/acquire/pages/Session"));
const AcquireReplayPage = lazy(() => import("@/features/acquire/pages/Replay"));
const SplendorSession = lazy(() => import("@/features/splendor/pages/Session"));
const SplendorReplay = lazy(() => import("@/features/splendor/pages/Replay"));
const DavinciSession = lazy(() => import("@/features/davinci/pages/Session"));
const YinshSession = lazy(() => import("@/features/yinsh/pages/Session"));
const YinshReplay = lazy(() => import("@/features/yinsh/pages/Replay"));
const OthelloSession = lazy(() => import("@/features/othello/pages/Session"));
const OthelloReplay = lazy(() => import("@/features/othello/pages/Replay"));
const QuoridorSession = lazy(() => import("@/features/quoridor/pages/Session"));
const QuoridorReplay = lazy(() => import("@/features/quoridor/pages/Replay"));
const HexSession = lazy(() => import("@/features/hex/pages/Session"));
const HexReplay = lazy(() => import("@/features/hex/pages/Replay"));
const OnitamaSession = lazy(() => import("@/features/onitama/pages/Session"));
const OnitamaReplay = lazy(() => import("@/features/onitama/pages/Replay"));
const HiveSession = lazy(() => import("@/features/hive/pages/Session"));
const HiveReplay = lazy(() => import("@/features/hive/pages/Replay"));
const FugitiveSession = lazy(() => import("@/features/fugitive/pages/Session"));
const WarChestSession = lazy(() => import("@/features/warchest/pages/Session"));
const WarChestReplay = lazy(() => import("@/features/warchest/pages/Replay"));
const LoveLetterSession = lazy(() => import("@/features/loveletter/pages/Session"));
const LoveLetterReplay = lazy(() => import("@/features/loveletter/pages/Replay"));
const SixNimmtSession = lazy(() => import("@/features/sixnimmt/pages/Session"));
const SixNimmtReplay = lazy(() => import("@/features/sixnimmt/pages/Replay"));
const AzulSession = lazy(() => import("@/features/azul/pages/Session"));
const AzulReplay = lazy(() => import("@/features/azul/pages/Replay"));
const CantStopSession = lazy(() => import("@/features/cantstop/pages/Session"));
const CantStopReplay = lazy(() => import("@/features/cantstop/pages/Replay"));
const ForSaleSession = lazy(() => import("@/features/forsale/pages/Session"));
const ForSaleReplay = lazy(() => import("@/features/forsale/pages/Replay"));

export interface AppRoute {
  path: string;
  element: React.ReactNode;
  auth?: boolean;
  children?: AppRoute[];
}

const developmentRoutes: AppRoute[] = import.meta.env.DEV
  ? [
      {
        path: "/__dev/game",
        element: React.createElement(lazy(() =>
          import("@/features/dev-preview/Redirect"))),
      },
      {
        path: "/__dev/acquire-result",
        element: React.createElement(lazy(() =>
          import("@/features/dev-preview/AcquireResultPreview"))),
      },
      {
        path: "/__dev/othello",
        element: React.createElement(lazy(() =>
          import("@/features/othello/dev/Preview"))),
      },
    ]
  : [];

const SevenWondersSession = lazy(() => import('@/features/sevenwonders/pages/Session'));
const SevenWondersReplay = lazy(() => import('@/features/sevenwonders/pages/Replay'));
export const routes: AppRoute[] = [
  { path: '/game/sevenwonders', element: <SevenWondersLobby /> },
  { path: '/game/sevenwonders/guide', element: <SevenWondersGuide /> },
  { path: '/game/sevenwonders/rankings', element: <SevenWondersRankings /> },
  { path: '/game/sevenwonders/me', element: <SevenWondersMy /> },
  { path: '/game/sevenwonders/match', element: <SevenWondersSession /> },
  { path: '/game/sevenwonders/replay/:gameId', element: <SevenWondersReplay /> },
  { path: '/game/carcassonne', element: <CarcassonneLobby /> },
  { path: '/game/carcassonne/rankings', element: <CarcassonneRankings /> },
  { path: '/game/carcassonne/guide', element: <CarcassonneGuide /> },
  { path: '/game/carcassonne/me', element: <CarcassonneMy /> },
  { path: '/game/carcassonne/match', element: <CarcassonneSession /> },
  { path: '/game/carcassonne/replay/:gameId', element: <CarcassonneReplay /> },
  {
    path: "/admin/*",
    element: <AdminApp />
  },
  {
    path: "/game/acquire",
    element: <AcquireLobby />
  },
  { path: "/game/acquire/rankings", element: <AcquireRankings /> },
  { path: "/game/acquire/guide", element: <AcquireGuide /> },
  { path: "/game/acquire/me", element: <AcquireMy /> },
  {
    path: "/game/acquire/match",
    element: <AcquireSession />
  },
  {
    path: "/game/acquire/replay/:gameId",
    element: <AcquireReplayPage />
  },
  {
    path: "/game/davinci",
    element: <DavinciLobby />
  },
  { path: "/game/davinci/rankings", element: <DavinciRankings /> },
  { path: "/game/davinci/guide", element: <DavinciGuide /> },
  { path: "/game/davinci/me", element: <DavinciMy /> },
  {
    path: "/game/davinci/match",
    element: <DavinciSession />
  },
  {
    path: "/game/splendor",
    element: <SplendorLobby />
  },
  { path: "/game/splendor/rankings", element: <SplendorRankings /> },
  { path: "/game/splendor/guide", element: <SplendorGuide /> },
  { path: "/game/splendor/me", element: <SplendorMy /> },
  { path: "/game/splendor/match", element: <SplendorSession /> },
  { path: "/game/splendor/replay/:gameId", element: <SplendorReplay /> },
  {
    path: "/game/yinsh",
    element: <YinshLobby />
  },
  { path: "/game/yinsh/rankings", element: <YinshRankings /> },
  { path: "/game/yinsh/guide", element: <YinshGuide /> },
  { path: "/game/yinsh/me", element: <YinshMy /> },
  { path: "/game/yinsh/match", element: <YinshSession /> },
  { path: "/game/yinsh/replay/:gameId", element: <YinshReplay /> },
  {
    path: "/game/othello",
    element: <OthelloLobby />
  },
  { path: "/game/othello/rankings", element: <OthelloRankings /> },
  { path: "/game/othello/guide", element: <OthelloGuide /> },
  { path: "/game/othello/me", element: <OthelloMy /> },
  { path: "/game/othello/match", element: <OthelloSession /> },
  { path: "/game/othello/replay/:gameId", element: <OthelloReplay /> },
  {
    path: "/game/quoridor",
    element: <QuoridorLobby />
  },
  { path: "/game/quoridor/rankings", element: <QuoridorRankings /> },
  { path: "/game/quoridor/guide", element: <QuoridorGuide /> },
  { path: "/game/quoridor/me", element: <QuoridorMy /> },
  { path: "/game/quoridor/match", element: <QuoridorSession /> },
  { path: "/game/quoridor/replay/:gameId", element: <QuoridorReplay /> },
  { path: "/game/hex", element: <HexLobby /> },
  { path: "/game/hex/rankings", element: <HexRankings /> },
  { path: "/game/hex/guide", element: <HexGuide /> },
  { path: "/game/hex/me", element: <HexMy /> },
  { path: "/game/hex/match", element: <HexSession /> },
  { path: "/game/hex/replay/:gameId", element: <HexReplay /> },
  { path: "/game/onitama", element: <OnitamaLobby /> },
  { path: "/game/onitama/rankings", element: <OnitamaRankings /> },
  { path: "/game/onitama/guide", element: <OnitamaGuide /> },
  { path: "/game/onitama/me", element: <OnitamaMy /> },
  { path: "/game/onitama/match", element: <OnitamaSession /> },
  { path: "/game/onitama/replay/:gameId", element: <OnitamaReplay /> },
  {
    path: "/game/hive",
    element: <HiveLobby />
  },
  { path: "/game/hive/rankings", element: <HiveRankings /> },
  { path: "/game/hive/guide", element: <HiveGuide /> },
  { path: "/game/hive/me", element: <HiveMy /> },
  { path: "/game/hive/match", element: <HiveSession /> },
  { path: "/game/hive/replay/:gameId", element: <HiveReplay /> },
  {
    path: "/game/fugitive",
    element: <FugitiveLobby />
  },
  { path: "/game/fugitive/rankings", element: <FugitiveRankings /> },
  { path: "/game/fugitive/guide", element: <FugitiveGuide /> },
  { path: "/game/fugitive/cards", element: <FugitiveCardLibrary /> },
  { path: "/game/fugitive/me", element: <FugitiveProfile /> },
  { path: "/game/fugitive/match", element: <FugitiveSession /> },
  { path: "/game/warchest", element: <WarChestLobby /> },
  { path: "/game/warchest/army", element: <WarChestArmy /> },
  { path: "/game/warchest/rankings", element: <WarChestRankings /> },
  { path: "/game/warchest/guide", element: <WarChestGuide /> },
  { path: "/game/warchest/me", element: <WarChestMy /> },
  { path: "/game/warchest/match", element: <WarChestSession /> },
  { path: "/game/warchest/replay/:gameId", element: <WarChestReplay /> },
  { path: "/game/loveletter", element: <LoveLetterLobby /> },
  { path: "/game/loveletter/rankings", element: <LoveLetterRankings /> },
  { path: "/game/loveletter/guide", element: <LoveLetterGuide /> },
  { path: "/game/loveletter/me", element: <LoveLetterMy /> },
  { path: "/game/loveletter/match", element: <LoveLetterSession /> },
  { path: "/game/loveletter/replay/:gameId", element: <LoveLetterReplay /> },
  { path: "/game/sixnimmt", element: <SixNimmtLobby /> },
  { path: "/game/sixnimmt/rankings", element: <SixNimmtRankings /> },
  { path: "/game/sixnimmt/guide", element: <SixNimmtGuide /> },
  { path: "/game/sixnimmt/me", element: <SixNimmtMy /> },
  { path: "/game/sixnimmt/match", element: <SixNimmtSession /> },
  { path: "/game/sixnimmt/replay/:gameId", element: <SixNimmtReplay /> },
  { path: "/game/azul", element: <AzulLobby /> },
  { path: "/game/azul/rankings", element: <AzulRankings /> },
  { path: "/game/azul/guide", element: <AzulGuide /> },
  { path: "/game/azul/me", element: <AzulMy /> },
  { path: "/game/azul/match", element: <AzulSession /> },
  { path: "/game/azul/replay/:gameId", element: <AzulReplay /> },
  { path: "/game/cantstop", element: <CantStopLobby /> },
  { path: "/game/cantstop/rankings", element: <CantStopRankings /> },
  { path: "/game/cantstop/guide", element: <CantStopGuide /> },
  { path: "/game/cantstop/me", element: <CantStopMy /> },
  { path: "/game/cantstop/match", element: <CantStopSession /> },
  { path: "/game/cantstop/replay/:gameId", element: <CantStopReplay /> },
  { path: "/game/forsale", element: <ForSaleLobby /> },
  { path: "/game/forsale/rankings", element: <ForSaleRankings /> },
  { path: "/game/forsale/guide", element: <ForSaleGuide /> },
  { path: "/game/forsale/me", element: <ForSaleMy /> },
  { path: "/game/forsale/match", element: <ForSaleSession /> },
  { path: "/game/forsale/replay/:gameId", element: <ForSaleReplay /> },
  { path: '/game/tickettoride', element: <TicketToRideLobby /> },
  { path: '/game/tickettoride/rankings', element: <TicketToRideRankings /> },
  { path: '/game/tickettoride/guide', element: <TicketToRideGuide /> },
  { path: '/game/tickettoride/me', element: <TicketToRideMy /> },
  { path: '/game/tickettoride/match', element: <TicketToRideSession /> },
  { path: '/game/tickettoride/replay/:gameId', element: <TicketToRideReplay /> },
   {path:'/game/cascadia',element:<CascadiaLobby/>},
  {path:'/game/cascadia/match',element:<CascadiaSession/>},
  {path:'/game/cascadia/guide',element:<CascadiaGuide/>},
  {path:'/game/cascadia/rankings',element:<CascadiaRankings/>},
  {path:'/game/cascadia/me',element:<CascadiaMy/>},
  {path:'/game/cascadia/replay/:gameId',element:<CascadiaReplay/>},
 {path:"/game/hunao",element:<HunaoLobby/>},
 {path:"/game/hunao/match",element:<HunaoSession/>},
 {path:"/game/hunao/guide",element:<HunaoGuide/>},
 {path:"/game/hunao/rankings",element:<HunaoRankings/>},
 {path:"/game/hunao/me",element:<HunaoMy/>},
 {path:"/game/hunao/replay/:gameId",element:<HunaoReplay/>},
  {path:'/game/goldminer',element:<GoldMinerLobby/>},
  {path:'/game/goldminer/match',element:<GoldMinerSession/>},
  {path:'/game/goldminer/guide',element:<GoldMinerGuide/>},
  {path:'/game/goldminer/rankings',element:<GoldMinerRankings/>},
  {path:'/game/goldminer/me',element:<GoldMinerMy/>},
  {path:'/game/goldminer/replay/:gameId',element:<GoldMinerReplay/>},
  { path: '/game/yahtzee', element: <YahtzeeLobby /> },
  { path: '/game/yahtzee/rankings', element: <YahtzeeRankings /> },
  { path: '/game/yahtzee/guide', element: <YahtzeeGuide /> },
  { path: '/game/yahtzee/me', element: <YahtzeeMy /> },
  { path: '/game/yahtzee/match', element: <YahtzeeSession /> },
  { path: '/game/yahtzee/replay/:gameId', element: <YahtzeeReplay /> },
  { path: '/game/catan', element: <CatanLobby /> },
  { path: '/game/catan/rankings', element: <CatanRankings /> },
  { path: '/game/catan/guide', element: <CatanGuide /> },
  { path: '/game/catan/me', element: <CatanMy /> },
  { path: '/game/catan/match', element: <CatanSession /> },
  { path: '/game/catan/replay/:gameId', element: <CatanReplay /> },
  ...developmentRoutes,
  {
    path: "/",
    element: <Home />
  },
  {
    path: "*",
    element: <Navigate to="/" replace />
  }
];
