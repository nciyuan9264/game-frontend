export default {
    plugins: {
        'postcss-pxtorem': {
            rootValue: 16,
            unitPrecision: 5,
            propList: ['*'],
            selectorBlackList: [],
            replace: true,
            mediaQuery: false,
            minPixelValue: 0,
            exclude: /(?:(?:^|[\\/])src[\\/]features[\\/](?:cascadia|splendor|othello|yinsh|quoridor|hex|hive|fugitive|warchest|loveletter|sixnimmt|forsale|onitama|cantstop|sevenwonders|azul|catan|carcassonne|goldminer|hunao|yahtzee|tickettoride|game-core)[\\/]|[\\/]src[\\/](?:features[\\/](?:acquire|davinci|home)|components[\\/]GameUI)[\\/]|[\\/]src[\\/]styles[\\/]game-(?:mobile-layout|form-controls)\.css$)/,
        },
    },
};
