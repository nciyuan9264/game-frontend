import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    include: [
      'src/components/GameUI/**/*.test.{ts,tsx}',
      'src/features/game-core/**/*.test.{ts,tsx}',
      'src/features/acquisition-survey/**/*.test.{ts,tsx}',
      'src/features/admin/**/*.test.{ts,tsx}',
      'src/features/{cascadia,acquire,davinci,splendor,yinsh,othello,fugitive,warchest,quoridor,hex,hive,loveletter,sixnimmt,forsale,onitama,cantstop,hunao,goldminer,yahtzee,sevenwonders,azul,catan,carcassonne,tickettoride}/**/*.test.{ts,tsx}',
    ],
    restoreMocks: true,
    clearMocks: true,
  },
});
