import cascadia from '@/features/cascadia/assets/landscape.webp';
import hunao from "@/features/hunao/assets/hero.webp";
import goldminer from '@/features/goldminer/assets/characters/miner.png';
import carcassonne from '../assets/covers/carcassonne.webp';
import yahtzee from '../assets/covers/yahtzee.webp';
import sevenwonders from '../assets/covers/sevenwonders.webp';
import catan from '../assets/covers/catan.webp';
import azul from '../assets/covers/azul.webp';
import acquire from '../assets/covers/acquire.webp';
import davinci from '../assets/covers/davinci.webp';
import splendor from '../assets/covers/splendor.webp';
import yinsh from '../assets/covers/yinsh.webp';
import othello from '../assets/covers/othello.webp';
import hex from '../assets/covers/hex.webp';
import quoridor from '../assets/covers/quoridor.webp';
import onitama from '../assets/covers/onitama.webp';
import hive from '../assets/covers/hive.webp';
import warchest from '../assets/covers/warchest.webp';
import forsale from '../assets/covers/forsale.webp';
import loveletter from '../assets/covers/loveletter.webp';
import sixnimmt from '../assets/covers/sixnimmt.webp';
import cantstop from '../assets/covers/cantstop.webp';
import fugitive from '../assets/covers/fugitive.webp';
import tickettoride from '../assets/covers/tickettoride.webp';
import catanHero from '../assets/heroes/catan.webp';
import azulHero from '../assets/heroes/azul.webp';
import fugitiveHero from '../assets/heroes/fugitive.webp';
import { featuredGameKey, gameCatalog, type GameKey } from './gameCatalog';
export type GalleryCategory = 'strategy' | 'deduction' | 'abstract' | 'party';
interface GamePresentation {
    testing?: boolean;
    category: GalleryCategory;
    genre: string;
    level: 1 | 2 | 3 | 4;
    accent: string;
    tint: string;
    tintText?: string;
    image: string;
    hero?: string;
    crop?: string;
    artBackground?: string;
    artFit?: 'cover' | 'contain';
    tagline: string;
    rules: readonly string[];
}
// 首页宣传素材独立于各游戏的局内主题；身份和真实入口来自唯一游戏目录。
const presentation: Record<GameKey, GamePresentation> = {
  cascadia: { testing: true, category: 'strategy', genre: '生态拼接', level: 1, accent: '#d8bb7e', tint: '#223f32', image: cascadia, crop: '50% 56%', tagline: '山川相连，万物自有归处。', rules: ['选择一组栖地与动物，拼接自己的六角地图。', '按五种动物目标与最大栖地廊道规划得分。', '每人二十手，好友、AI 或单人漫游使用经典基础版规则。'] },
 hunao:{ testing: true,category:"party",genre:"奇趣竞速",level:2,accent:"#dce875",tint:"#dce1c1",tintText:"#415632",image:hunao,crop:"center",artFit:"contain",artBackground:"#f7f6ef",tagline:"怪队友到齐，意外才开场。",rules:["两轮招募，每人组成四名选手的队伍。","每场秘密派出一名选手，掷骰并结算能力连锁。","四场累计名次与能力积分，最高分获胜。"]},
 goldminer:{ testing: true,category:"party",genre:"实时采矿",level:1,accent:"#ffe333",tint:"#211b0d",image:goldminer,artFit:"contain",artBackground:"#080705",crop:"50% 50%",tagline:"瞄准金脉，一起开工。",rules:["自动摆钩，点击放钩，拉回矿物才入账。","合作汇总财富达标，对抗未达标永久出局。","回合间购买五种经典道具，现金跨回合累计。"]},
    carcassonne: { testing: true, category: 'strategy', genre: '地块拼接', level: 1, accent: '#bbca91', tint: '#343c2e', image: carcassonne, crop: '68% 53%', tagline: '一块地，一个新世界。', rules: ['抽取并拼放地块，让道路、城墙和草地彼此衔接。', '派出有限的随从，占领道路、城堡、修道院或农田。', '完成区域获得分数，终局计分后，总分最高的玩家获胜。'] },
    catan: { testing: true, category: 'strategy', genre: '资源经营', level: 2, accent: '#eabd76', tint: '#44372a', image: catan, hero: catanHero, crop: '72% 61%', tagline: '从第一座村庄，到你的整座海岛。', rules: ['掷骰决定资源产出，从相邻地块收集木材、砖、羊毛、麦和矿石。', '与玩家或港口交易资源，修建道路、村庄与城市。', '积累建设与成就带来的胜利点，在自己的回合达到获胜条件。'] },
    azul: { category: 'strategy', genre: '花砖艺术', level: 1, accent: '#a7bbf0', tint: '#283654', image: azul, hero: azulHero, crop: '70% 51%', tagline: '一片花砖，一手巧思。', rules: ['从工厂盘或中央区域拿取同一种颜色的花砖。', '把花砖放入一行图案线，尽量填满且避免多余花砖落地。', '完成的图案线会将花砖铺上墙面，通过相邻组合与终局奖励得分。'] },
    splendor: { category: 'strategy', genre: '引擎构筑', level: 2, accent: '#d4afe9', tint: '#42314e', image: splendor, crop: '75% 56%', tagline: '从一颗宝石，到一座商业帝国。', rules: ['每回合选择拿取宝石、购买发展卡或预留一张卡牌。', '购入的发展卡提供永久的宝石折扣，帮助你获得更高价值的卡。', '达成贵族条件并累积声望；有人达到 15 分后完成本轮，再比较得分。'] },
    sevenwonders: { testing: true, category: 'strategy', genre: '文明对决', level: 3, accent: '#ddc598', tint: '#413d30', image: sevenwonders, crop: '72% 50%', tagline: '两座文明，一场跨越时代的对决。', rules: ['轮流从公共牌阵中选择可拿取的卡牌。', '建造建筑或奇迹，发展资源、科技、军力与城市声望。', '军事或科技优势可带来即时胜利，否则在第三时代结束后比较分数。'] },
    yahtzee: { category: 'party', genre: '骰子挑战', level: 1, accent: '#f0bc84', tint: '#4b3429', image: yahtzee, artBackground: '#274539', crop: '50% 47%', tagline: '好运要掷，好分要想。', rules: ['每回合最多掷骰三次，自由留下或重掷部分骰子。', '从计分表中选择一个尚未使用的项目，记录这轮得分。', '十三个项目填写完毕后结算，总分最高者获胜。'] },
    tickettoride: { testing: true, category: 'strategy', genre: '路线规划', level: 2, accent: '#cec28c', tint: '#3e4030', image: tickettoride, crop: '68% 50%', tagline: '从一张车票，去你想去的远方。', rules: ['选择抽取火车牌、占据一段路线，或抽取新的目的地车票。', '打出对应颜色和数量的车牌，在地图上放置自己的火车。', '通过路线和完成车票得分，同时注意未完成车票的扣分。'] },
    fugitive: { category: 'deduction', genre: '非对称推理', level: 2, accent: '#c2bb98', tint: '#3c4035', image: fugitive, hero: fugitiveHero, crop: '75% 51%', tagline: '这一夜，你追，还是我逃？', rules: ['分别扮演逃亡者与追捕者，掌握不同的信息与行动方式。', '逃亡者秘密铺设路线，借助手牌不断向终点推进。', '追捕者推断并揭开藏身点，在对方成功逃脱前追上完整路线。'] },
    acquire: { category: 'strategy', genre: '商业经营', level: 3, accent: '#8fcac8', tint: '#274141', image: acquire, crop: '65% 50%', tagline: '下一座城，属于谁？', rules: ['落下地块，创建或扩张酒店集团。', '购买股票，在集团合并时争取大股东与小股东奖励。', '根据持股与现金安排投资，终局清算后资产最多者获胜。'] },
    davinci: { category: 'deduction', genre: '逻辑推理', level: 1, accent: '#d8c8b4', tint: '#403a33', image: davinci, tagline: '黑白之间，藏着答案。', rules: ['把自己的数字牌依规则排序，牌面朝向自己保密。', '根据已公开的信息与排列顺序，推测对手某一张牌的数字。', '谨慎决定是否继续猜测，率先揭开对手全部密码。'] },
    yinsh: { category: 'abstract', genre: '圆环对弈', level: 4, accent: '#e2adbe', tint: '#482f3d', image: yinsh, tagline: '留下轨迹，跳出圈套。', rules: ['在自己的圆环里放下棋子，沿直线移动圆环。', '移动途中越过的棋子会翻面，改变双方的局势。', '形成连续五枚同色棋子后取走一环，率先取走三环获胜。'] },
    othello: { category: 'abstract', genre: '翻转策略', level: 2, accent: '#b8d5bd', tint: '#2d4033', image: othello, tagline: '一子落下，局势翻转。', rules: ['在能够夹住对方棋子的位置落下己方棋子。', '沿横、竖或斜线，翻转被己方棋子夹住的所有对方棋子。', '双方都无法落子时结束对局，盘面棋子更多的一方获胜。'] },
    hex: { category: 'abstract', genre: '连接策略', level: 3, accent: '#eab0a7', tint: '#493835', image: hex, tagline: '每一步，都在连接与阻断。', rules: ['双方分别对应棋盘上的一组对边。', '轮流在空的六边形格中放置一枚自己的棋子。', '率先以连续同色棋子连接己方两条对边，即获得胜利。'] },
    quoridor: { category: 'abstract', genre: '路径策略', level: 3, accent: '#d8b88b', tint: '#433a2d', image: quoridor, tagline: '走自己的路，也改写对手的路。', rules: ['每回合选择移动棋子，或在棋盘上放置一面围墙。', '围墙可以让对手绕路，但必须为双方保留至少一条通路。', '率先让自己的棋子抵达对面一边，即赢得比赛。'] },
    onitama: { category: 'abstract', genre: '招式流转', level: 2, accent: '#bbc4e4', tint: '#343b4d', image: onitama, tagline: '五张招式，万般变化。', rules: ['从自己面前的两张招式卡中选择一张，依图示移动一枚棋子。', '用过的招式卡与公共牌交换，成为之后可能到对手手中的招式。', '擒获对方宗师，或让己方宗师进入对方山门，即可获胜。'] },
    hive: { category: 'abstract', genre: '虫群策略', level: 3, accent: '#e9c571', tint: '#443c29', image: hive, tagline: '没有棋盘，也能步步为营。', rules: ['放置或移动昆虫棋块，让所有棋块始终保持连通。', '利用蚂蚁、蜘蛛、甲虫等昆虫各自不同的移动方式。', '用棋块围住对方蜂后的六个相邻位置，即可获胜。'] },
    warchest: { testing: true, category: 'strategy', genre: '战术调遣', level: 3, accent: '#d6c58c', tint: '#3d402f', image: warchest, crop: '78% 55%', tagline: '方寸战场，尽在掌握。', rules: ['从自己的军袋中抽取兵种筹码，规划这一轮行动。', '用筹码部署、增援或指挥部队，发挥不同兵种的能力。', '占领控制点，率先完成六面控制旗的部署。'] },
    forsale: { testing: true, category: 'party', genre: '竞价经营', level: 1, accent: '#f0b295', tint: '#49382e', image: forsale, crop: '68% 52%', tagline: '好房在手，好戏开场。', rules: ['第一阶段公开竞价，用有限金币买入不同价值的房产。', '第二阶段同时选择房产出牌，交换市场中的支票。', '结合剩余金币与卖房所得，最终财富最多者获胜。'] },
    loveletter: { testing: true, category: 'deduction', genre: '隐藏身份', level: 2, accent: '#dda6ad', tint: '#473238', image: loveletter, crop: '68% 50%', tagline: '一封密信，几分心计。', rules: ['轮到自己时抽一张牌，再选择一张手牌打出。', '执行角色能力，推断、保护或淘汰其他玩家。', '争取留到回合最后，凭存活或牌面比较赢取好感。'] },
    sixnimmt: { category: 'party', genre: '同时选牌', level: 2, accent: '#e9be72', tint: '#463c2c', image: sixnimmt, crop: '54% 53%', tagline: '别做第六个，让牛头去别人家。', rules: ['每位玩家同时从手牌中暗选一张，再一起翻开。', '按数字从小到大，把卡牌放入对应的牌列。', '成为一列的第六张就要收下前面的牌，尽量减少累计牛头罚分。'] },
    cantstop: { category: 'party', genre: '风险登顶', level: 2, accent: '#c3d5c2', tint: '#354139', image: cantstop, crop: 'center', artFit: 'contain', artBackground: '#f3ecde', tagline: '再掷一次，还是见好就收？', rules: ['掷四枚骰子，将它们分成两对，按点数和推进对应路线。', '选择继续冒险或停止并保存进度；无路可走时会失去本轮进度。', '率先登顶并占领三条路线，即获得胜利。'] },
};
function numericRange(label: string) {
    const values = label.match(/\d+/g)?.map(Number) ?? [0];
    return [values[0], values[1] ?? values[0]] as const;
}
export const galleryGames = (Object.keys(presentation) as GameKey[])
    .sort((left, right) => Number(right === featuredGameKey) - Number(left === featuredGameKey))
    .map(id => {
    const catalog = gameCatalog.find(game => game.key === id)!;
    const [minPlayers, maxPlayers] = numericRange(catalog.players);
    const [minTime, maxTime] = numericRange(catalog.duration);
    const testing = !!presentation[id].testing;
    return {
        ...presentation[id], ...catalog, id, testing,
        tags: testing ? ['内测中', ...catalog.tags] : catalog.tags,
        name: catalog.title, english: catalog.englishTitle,
        minPlayers, maxPlayers, minTime, maxTime,
    };
});
export type GalleryGame = typeof galleryGames[number];
export const galleryCategories = [
    { id: 'all', label: '全部游戏' }, { id: 'easy', label: '轻松入门' },
    { id: 'strategy', label: '策略经营' }, { id: 'deduction', label: '推理博弈' },
    { id: 'abstract', label: '抽象对弈' }, { id: 'party', label: '派对同乐' },
] as const;
export type GalleryCategoryFilter = typeof galleryCategories[number]['id'];
