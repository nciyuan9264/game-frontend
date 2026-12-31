import { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';

export type GameType =
  | 'cascadia'
  | 'hunao'
  | 'yahtzee'
 | 'goldminer'
  | 'acquire'
  | 'splendor'
  | 'davinci'
  | 'yinsh'
  | 'othello'
  | 'fugitive'
  | 'warchest'
  | 'quoridor'
  | 'loveletter'
  | 'sixnimmt'
  | 'cantstop'
  | 'hex'
  | 'forsale'
  | 'onitama'
  | 'hive'
  | 'sevenwonders'
  | 'azul'
  | 'catan'
  | 'carcassonne'
  | 'tickettoride';
export enum GameTypeEnum {
  Cascadia = 'cascadia',
  Acquire = 'acquire',
  Splendor = 'splendor',
  Davinci = 'davinci',
  Yinsh = 'yinsh',
  Othello = 'othello',
  Fugitive = 'fugitive',
  WarChest = 'warchest',
  Quoridor = 'quoridor',
  LoveLetter = 'loveletter',
  SixNimmt = 'sixnimmt',
  CantStop = 'cantstop',
  Hex = 'hex',
  ForSale = 'forsale',
  Onitama = 'onitama',
  Hive = 'hive',
  SevenWonders = 'sevenwonders',
  Azul = 'azul',
  Catan = 'catan',
  Carcassonne = 'carcassonne',
  Hunao = 'hunao',
  Yahtzee = 'yahtzee',
 GoldMiner = 'goldminer',
  TicketToRide = 'tickettoride',
}

const gameTypes: GameType[] = [
  'cascadia',
  GameTypeEnum.Acquire,
  GameTypeEnum.Splendor,
  GameTypeEnum.Davinci,
  GameTypeEnum.Yinsh,
  GameTypeEnum.Othello,
  GameTypeEnum.Fugitive,
  GameTypeEnum.WarChest,
  GameTypeEnum.Quoridor,
  GameTypeEnum.LoveLetter,
  GameTypeEnum.SixNimmt,
  GameTypeEnum.CantStop,
  GameTypeEnum.Hex,
  GameTypeEnum.ForSale,
  GameTypeEnum.Onitama,
  GameTypeEnum.Hive,
  GameTypeEnum.SevenWonders,
  GameTypeEnum.Azul,
  GameTypeEnum.Catan,
  GameTypeEnum.TicketToRide,
  GameTypeEnum.Yahtzee,
 GameTypeEnum.GoldMiner,
];

export const useGameType = () => {
  const [gameType, setGameType] = useState<GameType>('acquire');
  const location = useLocation();

  // 使用useMemo缓存路径解析结果，避免不必要的计算
  const currentGameType = useMemo<GameType>(() => {
    const pathname = location.pathname;
    const parts = pathname.split('/').filter(Boolean);
    const matchedGameType = parts.find((part): part is GameType =>
      gameTypes.includes(part as GameType)
    );
    if (matchedGameType) {
      return matchedGameType;
    }
    return GameTypeEnum.Acquire; // 默认返回acquire
  }, [location.pathname]);

  // 当解析出的游戏类型变化时，更新状态
  useEffect(() => {
    setGameType(currentGameType);
  }, [currentGameType]);

  return gameType;
};
