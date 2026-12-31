import { CascadiaMark } from '@/features/cascadia/components/Artwork';
import cascadiaImage from '@/features/cascadia/assets/landscape.webp';
import hunaoImage from "@/features/hunao/assets/hero.webp";
import { Flag } from "lucide-react";
import goldminerImage from '@/features/goldminer/assets/characters/miner.png';
import { gamePresentation } from "./presentation";
import { originalHeroAppearance } from "./heroAppearance";
import { originalGameThemes } from "./themes";
import { Pickaxe, Beef, Building2, CircleDot, Dices, Flower2, Footprints, Gem, Grid3X3, Heart, House, Hexagon, KeyRound, Landmark, Mountain, Move, Puzzle, Shield, Ship, Swords, TrainFront } from 'lucide-react';
import { gameCatalog } from '@/features/home/model/gameCatalog';
import type { GameUIConfig, GameUIID, GameMarkProps, GameThemeStyle } from './types';
import acquireImage from '@/features/acquire/assets/city-art.webp';
import davinciImage from '@/features/davinci/assets/hero.jpg';
import splendorImage from '@/features/splendor/assets/hero.webp';
import fugitiveImage from '@/features/fugitive/assets/hero.webp';
import warchestImage from '@/features/warchest/assets/campaign.webp';
import loveletterImage from '@/features/loveletter/assets/hero.webp';
import sixnimmtImage from '@/features/sixnimmt/assets/hero.webp';
import cantstopImage from '@/features/cantstop/assets/camp.webp';
import forsaleImage from '@/features/forsale/assets/neighborhood.webp';
import azulImage from '@/features/azul/assets/hero.webp';
import catanImage from '@/features/catan/assets/hero.webp';
import carcassonneImage from '@/features/carcassonne/assets/hero.webp';
import sevenwondersImage from '@/features/sevenwonders/assets/coast.webp';
import tickettorideImage from '@/features/tickettoride/assets/hero.webp';
import yahtzeeImage from '@/features/yahtzee/assets/hero.webp';
function OthelloMark({ size = 24, className }: GameMarkProps) { return <svg width={size} height={size} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" /></svg>; }
const marks: Record<GameUIID, GameUIConfig['Mark']> = {
 cascadia: CascadiaMark,
 hunao: Flag,
 goldminer: Pickaxe,
 acquire: Building2, davinci: KeyRound, splendor: Gem, yinsh: CircleDot, othello: OthelloMark,
 hex: Hexagon, quoridor: Move, hive: Flower2, onitama: Swords, fugitive: Footprints, warchest: Shield,
 loveletter: Heart, sixnimmt: Beef, cantstop: Mountain, forsale: House, azul: Grid3X3, catan: Ship,
 carcassonne: Puzzle, sevenwonders: Landmark, tickettoride: TrainFront, yahtzee: Dices,
};
const images: Partial<Record<GameUIID, string>> = {
 cascadia: cascadiaImage,
 hunao: hunaoImage,
 goldminer: goldminerImage, acquire: acquireImage, davinci: davinciImage, splendor: splendorImage, fugitive: fugitiveImage, warchest: warchestImage, loveletter: loveletterImage, sixnimmt: sixnimmtImage, cantstop: cantstopImage, forsale: forsaleImage, azul: azulImage, catan: catanImage, carcassonne: carcassonneImage, sevenwonders: sevenwondersImage, tickettoride: tickettorideImage, yahtzee: yahtzeeImage };
const lobbyCopy = {
 cascadia: {eyebrow:'THE PACIFIC NORTHWEST',titleLines:['山川相连，','万物自有归处。'],description:'拼接一片属于你的山野，让每一种生命找到自己的家。',caption:'A LANDSCAPE WORTH SHARING'},
 hunao:{eyebrow:"THE WEIRD TEAM CLUB",titleLines:["怪队友到齐，","意外才开场。"],description:"招募四名选手，赢下四场比赛。"},
 goldminer:{eyebrow:"CLASSIC GOLD MINER",titleLines:["瞄准金脉，","一起开工。"],description:"同图抢矿，合作达标或争夺最多财富。"},
  "acquire": {
    "eyebrow": "YOUR NEXT CITY STARTS HERE",
    "titleLines": [
      "落下一块地，",
      "下一座城属于你。"
    ],
    "description": "从第一块地开始，经营你们的城市。"
  },
  "davinci": {
    "eyebrow": "THE CIPHER TABLE",
    "caption": "OBSERVE · DEDUCE · REVEAL",
    "titleLines": [
      "达芬奇密码"
    ],
    "description": "隐藏序列，观察试探，先破解对手的密码。"
  },
  "splendor": {
    "eyebrow": "THE ART OF PROSPERITY",
    "caption": "THE GILDED HOUR",
    "titleLines": [
      "从一颗宝石，",
      "到一座商业帝国。"
    ],
    "description": "收集宝石，拓展商路，赢得贵族青睐。"
  },
  "yinsh": {
    "eyebrow": "THE ART OF BALANCE",
    "caption": "YINSH / THE QUIET COLLECTION",
    "titleLines": [
      "进退之间，",
      "自有胜负。"
    ],
    "description": "在黑白翻转之间，找到下一步。"
  },
  "othello": {
    "eyebrow": "THE QUIET COLLECTION / 02",
    "caption": "OTHELLO / THE QUIET COLLECTION",
    "titleLines": [
      "黑白之间，",
      "总有转机。"
    ],
    "description": "黑白翻转，六十四格里的下一步。"
  },
  "hex": {
    "eyebrow": "THE QUIET COLLECTION / 05",
    "caption": "HEX / THE QUIET COLLECTION",
    "titleLines": [
      "连成一条路，",
      "抵达另一边。"
    ],
    "description": "为自己的颜色连通两岸。"
  },
  "quoridor": {
    "eyebrow": "THE QUIET COLLECTION / 03",
    "caption": "QUORIDOR / THE QUIET COLLECTION",
    "titleLines": [
      "路不止一条，",
      "终点只有一个。"
    ],
    "description": "移动一步或落一道墙，找到最短的路。"
  },
  "hive": {
    "eyebrow": "THE QUIET COLLECTION / 06",
    "caption": "HIVE / THE QUIET COLLECTION",
    "titleLines": [
      "一巢相连，",
      "每只虫都有路。"
    ],
    "description": "棋子就是边界，围住对方蜂后。"
  },
  "onitama": {
    "eyebrow": "THE QUIET COLLECTION / 04",
    "caption": "ONITAMA / THE QUIET COLLECTION",
    "titleLines": [
      "一招一式，",
      "皆有回响。"
    ],
    "description": "用五张招式，读懂对手的下一步。"
  },
  "fugitive": {
    "eyebrow": "A TWO-PLAYER GAME OF CAT & MOUSE",
    "caption": "THE MIDNIGHT RUN",
    "titleLines": [
      "下一步，",
      "让他猜。"
    ],
    "description": "一个制造谜题，一个追寻答案。"
  },
  "warchest": {
    "eyebrow": "THE ART OF COMMAND",
    "caption": "A QUIET MIND. A DECISIVE MOVE.",
    "titleLines": [
      "方寸之间，",
      "运筹千军。"
    ],
    "description": "调遣兵种，用每一枚指令赢下战场。"
  },
  "loveletter": {
    "eyebrow": "A LETTER. A LITTLE INTRIGUE.",
    "caption": "PALM LETTER / THE QUIET COURT",
    "titleLines": [
      "一封密信，",
      "几分心计。"
    ],
    "description": "摸一张，打出一张，让心意抵达终点。"
  },
  "sixnimmt": {
    "eyebrow": "A LITTLE BLUFF. A LOT OF FUN.",
    "caption": "LESS IS MORE FUN",
    "titleLines": [
      "别做第六个。",
      "让牛头，去别人家。"
    ],
    "description": "同时选牌，避开第六张与更多牛头。"
  },
  "cantstop": {
    "eyebrow": "ONE MORE ROLL. ONE MORE SUMMIT.",
    "caption": "THE SUMMIT CLUB",
    "titleLines": [
      "再高一点，",
      "还是见好就收？"
    ],
    "description": "继续登高或见好就收，先占三条路线。"
  },
  "forsale": {
    "eyebrow": "A LITTLE BID. A BIG DEAL.",
    "caption": "THE SUNDAY AUCTION / ONLINE",
    "titleLines": [
      "好房在手，",
      "好戏开场。"
    ],
    "description": "买得聪明，卖得漂亮。"
  },
  "azul": {
    "eyebrow": "AZULEJO ATELIER",
    "caption": "A LITTLE COLOUR. A CLEVER MOVE.",
    "titleLines": [
      "一片花砖，",
      "一手巧思。"
    ],
    "description": "拿整组，放一行，铺成自己的作品。"
  },
  "catan": {
    "eyebrow": "CATAN EXPEDITION",
    "caption": "BUILD. TRADE. BELONG.",
    "titleLines": [
      "从一座村庄，",
      "到你的海岛。"
    ],
    "description": "掷骰、交换与建造，率先达到十分。"
  },
  "carcassonne": {
    "eyebrow": "CARCASSONNE LANDSCAPE",
    "caption": "ONE TILE. A NEW WORLD.",
    "titleLines": [
      "一块地，",
      "一个新世界。"
    ],
    "description": "拼接地块，用随从连成一片风景。"
  },
  "sevenwonders": {
    "eyebrow": "7 WONDERS DUEL",
    "caption": "TWO CITIES. ONE CIVILIZATION.",
    "titleLines": [
      "两座文明，",
      "一个时代。"
    ],
    "description": "建造奇迹，在三个时代里发展文明。"
  },
  "tickettoride": {
    "eyebrow": "TICKET TO RIDE · CLASSIC USA",
    "caption": "ONE TICKET. A WORLD OF JOURNEYS.",
    "titleLines": [
      "从一张车票，",
      "去你想去的远方。"
    ],
    "description": "收集火车牌，连接城市与目的地。"
  },
  "yahtzee": {
    "eyebrow": "YAHTZEE DICE TABLE",
    "caption": "ROLL. KEEP. MAKE IT COUNT.",
    "titleLines": [
      "好运要掷。",
      "好分要想。"
    ],
    "description": "五颗骰子，三次机会，好分要想。"
  }
} satisfies Record<GameUIID, { titleLines: readonly string[]; description: string; eyebrow?: string; caption?: string }>;
const tableGames = new Set<GameUIID>(['davinci', 'loveletter', 'sixnimmt', 'cantstop', 'forsale', 'yahtzee', 'sevenwonders']);
const capabilities: Record<GameUIID, GameUIConfig['play']['capabilities']> = {
 cascadia:['rules','hint','history','result'],
 hunao: ['rules','activity'],
 goldminer:['rules','activity','result'],
  "forsale": [
    "activity",
    "rules"
  ],
  "acquire": [
    "rules",
    "activity",
    "result",
    "end-vote"
  ],
  "azul": [
    "rules",
    "settings"
  ],
  "cantstop": [
    "rules",
    "settings"
  ],
  "carcassonne": [
    "rules"
  ],
  "catan": [
    "rules"
  ],
  "davinci": [
    "result",
    "rules"
  ],
  "fugitive": [
    "activity",
    "rules"
  ],
  "hex": [
    "rules",
    "resign",
    "result"
  ],
  "hive": [
    "activity",
    "rules",
    "resign",
    "result"
  ],
  "loveletter": [
    "activity",
    "rules"
  ],
  "onitama": [
    "activity",
    "rules",
    "result",
    "resign"
  ],
  "othello": [
    "resign",
    "result"
  ],
  "quoridor": [
    "activity",
    "rules",
    "resign",
    "result"
  ],
  "sevenwonders": [
    "settings",
    "activity",
    "rules"
  ],
  "sixnimmt": [
    "result",
    "rules"
  ],
  "splendor": [
    "activity",
    "rules",
    "result"
  ],
  "tickettoride": [
    "activity",
    "rules"
  ],
  "warchest": [
    "rules",
    "result",
    "settings"
  ],
  "yahtzee": [
    "rules"
  ],
  "yinsh": [
    "activity",
    "rules",
    "resign",
    "result"
  ]
};
export const gameUIRegistry = Object.fromEntries(gameCatalog.map(game => {

 const config: GameUIConfig = {
  presentation: gamePresentation[game.key], gameType: game.key, name: game.title, brand: game.englishTitle, Mark: marks[game.key],
  theme: originalGameThemes[game.key],
  lobby: { ...lobbyCopy[game.key], image: images[game.key] },
  play: {
   layout: game.key === 'acquire' ? 'board-with-two-rails' : tableGames.has(game.key) ? 'table' : 'board-with-sidebar',
   capabilities: capabilities[game.key],
   heightPriority: {
    essential: game.key === 'sevenwonders' ? ['board', 'resource-production', 'current-task', 'primary-action'] : ['board', 'current-task', 'primary-action'], secondary: ['player-details', 'activity', 'quick-reference'],
    decorative: ['caption', 'large-artwork', 'legend'],
    compact: game.key === 'cascadia' ? '保留生态地图、四组市场与确认；目标、对手详情和日志进入固定面板，长候选在操作正文内滚动' : game.key === 'sevenwonders' ? '固定保留玩家、五种产能与行动；完整奇迹/日志进入弹窗，牌阵按可用宽高适配并可局部放大' : game.key === 'acquire' ? '合并行情与玩家摘要，隐藏装饰说明，使用棋盘可用宽高' : game.key === 'hunao' ? '保留全局赛道与固定行动区；长能力选项在具名模块内滚动，同格详情与完整记录进入弹窗' : game.key === 'yahtzee' ? '保留骰盘与确认区，计分类别内部滚动' : game.key === 'carcassonne' || game.key === 'catan' || game.key === 'tickettoride' ? '地图局部视口，操作明细内部滚动，保留确认行动' : '隐藏装饰与重复说明，次要信息进入固定能力面板',
   },
  },
 };
 return [game.key, config];
})) as Record<GameUIID, GameUIConfig>;
export function getGameUIConfig(gameType: GameUIID): GameUIConfig;
export function getGameUIConfig(gameType: string): GameUIConfig | undefined;
export function getGameUIConfig(gameType: string) { return Object.prototype.hasOwnProperty.call(gameUIRegistry, gameType) ? gameUIRegistry[gameType as GameUIID] : undefined; }
export function gameThemeStyle(config: GameUIConfig): GameThemeStyle {
 const theme = typeof window !== 'undefined' && window.innerWidth < 768 && config.theme.mobile ? config.theme.mobile : config.theme;
 const vars: GameThemeStyle = {
  '--game-ui-background': theme.background, '--game-ui-text': theme.text,
  '--game-ui-muted': theme.muted, '--game-ui-accent': theme.accent,
  '--game-ui-panel': theme.panel ?? theme.background, '--game-ui-line': theme.line ?? theme.muted,
 };
 if (config.gameType !== 'acquire') Object.assign(vars, {
  '--game-room-card-background': 'var(--game-panel-gradient,var(--game-panel,' + (theme.panel ?? theme.background) + '))',
  '--game-room-card-border': 'var(--game-line,' + (theme.line ?? theme.muted) + ')',
  '--game-room-card-hover-border': 'var(--game-accent,' + theme.accent + ')',
  '--game-room-card-title': 'var(--game-text,'+theme.text+')',
  '--game-room-card-owner': 'var(--game-text,'+theme.text+')',
  '--game-room-card-muted': 'var(--game-muted,'+theme.muted+')',
  '--game-room-card-mode': 'var(--game-muted,'+theme.muted+')',
  '--game-room-card-ready': 'var(--game-success,'+theme.text+')',
  '--game-room-card-playing': 'var(--game-muted,'+theme.muted+')',
  '--game-room-card-track': 'var(--game-line,'+(theme.line ?? theme.muted)+')',
  '--game-room-card-progress': 'var(--game-accent,'+theme.accent+')',
  '--game-room-card-action-bg': 'var(--game-button-bg,'+(theme.panel ?? theme.background)+')',
  '--game-room-card-action-border': 'var(--game-button-border,'+(theme.line ?? theme.muted)+')',
  '--game-room-card-action-text': 'var(--game-button-text,'+theme.text+')',
  '--game-room-card-action-hover-background': 'var(--game-button-hover-bg,var(--game-button-bg,'+(theme.panel ?? theme.background)+'))',
  '--game-room-card-action-hover-border': 'var(--game-button-hover-border,var(--game-accent,'+theme.accent+'))',
 });
 if (config.gameType === 'acquire') Object.assign(vars, {
  '--game-public-hero-bg': '#10242d', '--game-public-hero-text': '#f2e8d6',
  '--game-public-hero-muted': '#9db0b8', '--game-public-hero-shade': 'linear-gradient(90deg,#10222c 3%,#10222ced 26%,#10222c00 69%)',
  '--game-public-hero-media-width': '82%', '--game-public-hero-media-position': '70% 51%',
  '--game-public-hero-media-opacity': '1', '--game-public-hero-weight': '500',
  '--game-room-panel': '#142d31', '--game-room-line': '#3a5157',
 });
 const appearance = (originalHeroAppearance as Partial<Record<GameUIID, {mobile?: {root?: {background?:string};title?: {color?:string;fontFamily?:string;fontWeight?:string};description?: {color?:string};shade?:string};desktop?: {root?: {background?:string};title?: {color?:string;fontFamily?:string;fontWeight?:string};description?: {color?:string};shade?:string}}>>)[config.gameType];
 const old = typeof window !== 'undefined' && window.innerWidth < 768 ? appearance?.mobile : appearance?.desktop;
 if (old) Object.assign(vars, {
  '--game-ui-hero-background': old.root?.background ?? theme.background,
  '--game-ui-hero-text': old.title?.color ?? theme.text,
  '--game-ui-hero-muted': old.description?.color ?? theme.muted,
  '--game-ui-hero-shade': old.shade ?? 'none',
  '--game-ui-hero-font': old.title?.fontFamily ?? 'inherit',
  '--game-ui-hero-weight': old.title?.fontWeight ?? '500',
 });
 return vars;
}
