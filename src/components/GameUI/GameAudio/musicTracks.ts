import { gameCatalog } from '@/features/home/model/gameCatalog';

export interface GameMusicTrack {
  gameType: string; title: string; isrc: string; url: string; source: string; license: string;
  mood: string; instruments: string; duration: string;
}

// Original recordings are licensed by Kevin MacLeod under CC BY 4.0.
// Ark Nova is prepared for its pending game registration.
export const gameMusicTracks: readonly GameMusicTrack[] = [
  {
    "gameType": "arknova",
    "title": "Carefree",
    "isrc": "USUAN1400037",
    "url": "/game-music/arknova-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400037",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bouncy, Bright, Calming, Uplifting",
    "instruments": "Ukulele, Guitar, Marimba, Glockenspiel, Percussion",
    "duration": "00:03:25"
  },
  {
    "gameType": "cascadia",
    "title": "Morning",
    "isrc": "USUAN2300003",
    "url": "/game-music/cascadia-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2300003",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Calming, Relaxed",
    "instruments": "Classical Guitar, Harp, Flutes",
    "duration": "00:02:33"
  },
  {
    "gameType": "hunao",
    "title": "Meatball Parade",
    "isrc": "USUAN1500014",
    "url": "/game-music/hunao-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500014",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Humorous, Bright, Bouncy",
    "instruments": "Drums, Bass, Ukulele, Trumpet, Trombone",
    "duration": "00:03:25"
  },
  {
    "gameType": "goldminer",
    "title": "Bit Quest",
    "isrc": "USUAN1500073",
    "url": "/game-music/goldminer-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500073",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bouncy, Bright",
    "instruments": "Synths, Percussion",
    "duration": "00:03:12"
  },
  {
    "gameType": "yahtzee",
    "title": "Bossa Antigua",
    "isrc": "USUAN1700069",
    "url": "/game-music/yahtzee-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700069",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Grooving, Relaxed",
    "instruments": "Guitar, Bass, Drums",
    "duration": "00:04:43"
  },
  {
    "gameType": "sevenwonders",
    "title": "Royal Coupling",
    "isrc": "USUAN1900054",
    "url": "/game-music/sevenwonders-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900054",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Calming",
    "instruments": "Flutes, Clarinets, French Horns, Basses, Cellos, Violins, Violas, Tuba, Trombones, Percussion",
    "duration": "00:02:14"
  },
  {
    "gameType": "carcassonne",
    "title": "Village Consort",
    "isrc": "USUAN1700007",
    "url": "/game-music/carcassonne-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700007",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bouncy, Bright, Relaxed",
    "instruments": "Guitar, Recorders, Gemshorn, Drums",
    "duration": "00:03:35"
  },
  {
    "gameType": "catan",
    "title": "Island Meet and Greet",
    "isrc": "USUAN2000004",
    "url": "/game-music/catan-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2000004",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bouncy, Bright, Grooving",
    "instruments": "Steel Drum, Marimba, Ukulele, Bass, Percussion",
    "duration": "00:03:37"
  },
  {
    "gameType": "azul",
    "title": "BossaBossa",
    "isrc": "USUAN1600055",
    "url": "/game-music/azul-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600055",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Calming, Grooving, Bright",
    "instruments": "Piano, Bass, Drums, Guitar",
    "duration": "00:02:47"
  },
  {
    "gameType": "acquire",
    "title": "Backbay Lounge",
    "isrc": "USUAN1700068",
    "url": "/game-music/acquire-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700068",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Grooving, Relaxed",
    "instruments": "Piano, Guitar, Drums, Bass",
    "duration": "00:04:27"
  },
  {
    "gameType": "davinci",
    "title": "Marty Gots a Plan",
    "isrc": "USUAN1500015",
    "url": "/game-music/davinci-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500015",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Humorous, Bouncy, Mysterious",
    "instruments": "Cello, Viola, Violin, English Horn, Alto Flute, Percussion, Marimba",
    "duration": "00:02:48"
  },
  {
    "gameType": "splendor",
    "title": "Master of the Feast",
    "isrc": "USUAN1400019",
    "url": "/game-music/splendor-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400019",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bouncy, Bright, Humorous, Uplifting",
    "instruments": "Crumhorns, Lute, Guitar, Zither, Flute, Percussion",
    "duration": "00:03:48"
  },
  {
    "gameType": "yinsh",
    "title": "Dreamy Flashback",
    "isrc": "USUAN1100532",
    "url": "/game-music/yinsh-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100532",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bouncy, Bright, Mystical",
    "instruments": "Harp, Bells, Pizzicato Strings",
    "duration": "00:02:07"
  },
  {
    "gameType": "othello",
    "title": "Plucky Daisy",
    "isrc": "USUAN1100110",
    "url": "/game-music/othello-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100110",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Bouncy",
    "instruments": "Piano",
    "duration": "00:02:51"
  },
  {
    "gameType": "hex",
    "title": "Almost New",
    "isrc": "USUAN1800008",
    "url": "/game-music/hex-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1800008",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Calming, Mysterious",
    "instruments": "Piano, Basses",
    "duration": "00:03:23"
  },
  {
    "gameType": "quoridor",
    "title": "Enchanted Journey",
    "isrc": "USUAN1100799",
    "url": "/game-music/quoridor-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100799",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Calming, Mystical, Uplifting",
    "instruments": "Harp",
    "duration": "00:04:30"
  },
  {
    "gameType": "onitama",
    "title": "Ishikari Lore",
    "isrc": "USUAN1100192",
    "url": "/game-music/onitama-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100192",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Calming, Mystical, Relaxed",
    "instruments": "Koto, Flute, Percussion",
    "duration": "00:02:44"
  },
  {
    "gameType": "hive",
    "title": "Rainbows",
    "isrc": "USUAN1600063",
    "url": "/game-music/hive-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600063",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Calming, Grooving",
    "instruments": "Marimba, Ukulele, Cello, Drums, Percussion",
    "duration": "00:03:39"
  },
  {
    "gameType": "warchest",
    "title": "Industrious Ferret",
    "isrc": "USUAN1700067",
    "url": "/game-music/warchest-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700067",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bouncy, Grooving, Relaxed",
    "instruments": "Lute, English Horn, Cellos, Violas, Percussion",
    "duration": "00:03:37"
  },
  {
    "gameType": "forsale",
    "title": "Local Forecast - Slower",
    "isrc": "USUAN1300011",
    "url": "/game-music/forsale-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1300011",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bouncy, Bright, Grooving",
    "instruments": "Piano, Bass, Drum Kit, Electric Piano, Flute, Trumpet, Percussion, Guitar",
    "duration": "00:03:20"
  },
  {
    "gameType": "loveletter",
    "title": "Crinoline Dreams",
    "isrc": "USUAN1700073",
    "url": "/game-music/loveletter-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700073",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Calming, Relaxed",
    "instruments": "Piano, Violin, Viola, Bass, Cello, Double Bass",
    "duration": "00:04:06"
  },
  {
    "gameType": "sixnimmt",
    "title": "Olde Timey",
    "isrc": "USUAN1100126",
    "url": "/game-music/sixnimmt-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100126",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bouncy, Humorous",
    "instruments": "Piano",
    "duration": "00:03:15"
  },
  {
    "gameType": "cantstop",
    "title": "Life of Riley",
    "isrc": "USUAN1400054",
    "url": "/game-music/cantstop-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400054",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Relaxed, Uplifting",
    "instruments": "Glockenspiel, Ukulele, Guitar, Percussion",
    "duration": "00:03:55"
  },
  {
    "gameType": "fugitive",
    "title": "Covert Affair",
    "isrc": "USUAN1100795",
    "url": "/game-music/fugitive-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100795",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bouncy, Suspenseful",
    "instruments": "Bass, Electric Piano, Drum Kit, Trumpet",
    "duration": "00:03:14"
  },
  {
    "gameType": "tickettoride",
    "title": "On My Way",
    "isrc": "USUAN1600062",
    "url": "/game-music/tickettoride-v1.mp3",
    "source": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600062",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "mood": "Bright, Calming, Grooving",
    "instruments": "Bass, Guitar, Flutes, Clarinets, Vibraphone, Drums",
    "duration": "00:04:13"
  }
];

const tracksByGame = new Map(gameMusicTracks.map(track => [track.gameType, track]));
const registeredGames = new Set<string>(gameCatalog.map(game => game.key));
export const gameMusicForPath = (pathname: string): GameMusicTrack | undefined => {
  const id = pathname.match(/^\/game\/([a-z0-9]+)(?:\/|$)/)?.[1];
  return id && registeredGames.has(id) ? tracksByGame.get(id) : undefined;
};
