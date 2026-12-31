export const athletes = [
  {
    "id": "alchemist",
    "name": "炼金术士",
    "english": "Alchemist",
    "power": "点石成跑",
    "kind": "可选",
    "ability": "主移动掷出 1 或 2 时，可以改为前进 4 格。",
    "detail": "只替换主移动的步数，不是把骰子的点数改成 4。"
  },
  {
    "id": "baba_yaga",
    "name": "芭芭雅嘎",
    "english": "Baba Yaga",
    "power": "别踩我家",
    "kind": "被动",
    "ability": "其他选手停在我这一格，或我停在他们的格子时，使他们绊倒。",
    "detail": "同时到达同一格不触发共同停格能力；绊倒不截断当前移动。"
  },
  {
    "id": "banana",
    "name": "香蕉",
    "english": "Banana",
    "power": "蕉个朋友",
    "kind": "被动",
    "ability": "任何越过我的选手都会绊倒。",
    "detail": "对方完成这次移动后才绊倒，下次跳过主移动，其他能力仍然有效。"
  },
  {
    "id": "blimp",
    "name": "飞艇",
    "english": "Blimp",
    "power": "前快后慢",
    "kind": "被动",
    "ability": "回合开始时在赛道第二个拐角前，主移动 +3；在拐角或之后，主移动 −1。",
    "detail": "以原赛道第15格为第二拐角：位置0–14时主移动+3，15及以后−1。依据回合开始位置判断，手机折返排布不改变这个位置。"
  },
  {
    "id": "centaur",
    "name": "半人马",
    "english": "Centaur",
    "power": "后踢两步",
    "kind": "被动",
    "ability": "我越过一名选手时，使对方后退 2 格。",
    "detail": "后退不能越过起点；与其他能力的后续连锁依次结算。"
  },
  {
    "id": "cheerleader",
    "name": "啦啦队长",
    "english": "Cheerleader",
    "power": "一起加油",
    "kind": "可选",
    "ability": "回合开始时，可让最后一名的所有选手前进 2 格，然后我前进 1 格。",
    "detail": "并列最后都前进，我仍只前进 1 格；为自己加油时，2 格与 1 格是两次移动。"
  },
  {
    "id": "coach",
    "name": "教练",
    "english": "Coach",
    "power": "再跑一步",
    "kind": "被动",
    "ability": "与我同格的所有选手，主移动 +1，包括我自己。",
    "detail": "加的是主移动步数，不改变骰子点数。"
  },
  {
    "id": "copycat",
    "name": "模仿猫",
    "english": "Copy Cat",
    "power": "照着学",
    "kind": "被动",
    "ability": "持续拥有当前领先选手的能力；并列时由我选择一位。",
    "detail": "不复制赛前能力；一次动作过程中不能因并列切换能力。独自领先时保留最近复制的能力，这是 Gamebus 的平台约定。"
  },
  {
    "id": "dicemonger",
    "name": "骰子商人",
    "english": "Dicemonger",
    "power": "再试一次",
    "kind": "被动",
    "ability": "任何选手每回合可重掷一次主移动；其他人这样做时，我前进 1 格。",
    "detail": "我先移动，再由对方移动；被重掷的旧点数视为未发生。"
  },
  {
    "id": "duelist",
    "name": "决斗家",
    "english": "Duelist",
    "power": "来决斗",
    "kind": "可选",
    "ability": "同格时可发起决斗；双方掷骰，高者前进 2 格，平局我赢。",
    "detail": "一回合可决斗多次，但不能打断正在进行的动作。"
  },
  {
    "id": "egg",
    "name": "蛋",
    "english": "Egg",
    "power": "破壳惊喜",
    "kind": "赛前",
    "ability": "赛前抽 3 名新选手，选一名获得其能力。",
    "detail": "仍使用蛋的棋子，也获得被选角色的赛前能力。"
  },
  {
    "id": "flip_flop",
    "name": "人字拖",
    "english": "Flip Flop",
    "power": "互换位置",
    "kind": "可选",
    "ability": "可以不掷主移动骰，改为与另一名选手交换位置。",
    "detail": "交换是同时传送，不算移动，也不曾与目标共同停格。"
  },
  {
    "id": "genius",
    "name": "天才",
    "english": "Genius",
    "power": "猜中再来",
    "kind": "可选",
    "ability": "掷主移动骰前预测点数；猜对时，获得额外一回合。",
    "detail": "船长的后触发能力可能抢走下一回合。"
  },
  {
    "id": "gunk",
    "name": "黏液怪",
    "english": "Gunk",
    "power": "黏住你",
    "kind": "被动",
    "ability": "其他选手的主移动 −1。",
    "detail": "减少步数而非骰子点数，掷出 6 仍会触发侍从。"
  },
  {
    "id": "hare",
    "name": "兔子",
    "english": "Hare",
    "power": "骄傲的快腿",
    "kind": "被动",
    "ability": "主移动 +2；若回合开始时独自领先，跳过主移动。",
    "detail": "领先不计已冲线的选手；跳过主移动时不掷骰。"
  },
  {
    "id": "heckler",
    "name": "起哄者",
    "english": "Heckler",
    "power": "幸灾乐祸",
    "kind": "被动",
    "ability": "任意选手结束回合时，若距其回合起点不超过 1 格，我前进 2 格。",
    "detail": "包括我自己的回合；从绊倒中恢复的选手同样可能触发。"
  },
  {
    "id": "huge_baby",
    "name": "大宝宝",
    "english": "Huge Baby",
    "power": "挤一挤",
    "kind": "被动",
    "ability": "除起点外，其他选手不能与我同格；他们会被放到我后面一格。",
    "detail": "被挤后移不算移动；若我越过香蕉，仍会绊倒。"
  },
  {
    "id": "hypnotist",
    "name": "催眠师",
    "english": "Hypnotist",
    "power": "靠过来",
    "kind": "可选",
    "ability": "回合开始时，可以把一名选手传送到我的格子。",
    "detail": "传送不视为移动，不触发越过。"
  },
  {
    "id": "inchworm",
    "name": "尺蠖",
    "english": "Inchworm",
    "power": "借你一步",
    "kind": "被动",
    "ability": "其他选手主移动掷出 1 时，跳过那次移动，我前进 1 格。",
    "detail": "我先动，然后船长才可能抢走下一回合。"
  },
  {
    "id": "lackey",
    "name": "侍从",
    "english": "Lackey",
    "power": "好的大人",
    "kind": "被动",
    "ability": "其他选手主移动掷出 6 时，我前进 2 格。",
    "detail": "我先完成移动，然后掷骰者才移动。"
  },
  {
    "id": "leaptoad",
    "name": "跳跳蛙",
    "english": "Leaptoad",
    "power": "跳过你",
    "kind": "被动",
    "ability": "移动时跳过被其他选手占据的格子。",
    "detail": "后退也会跳过；每跳过一格可分别触发挪挪怪。"
  },
  {
    "id": "legs",
    "name": "长腿",
    "english": "Legs",
    "power": "固定配速",
    "kind": "可选",
    "ability": "可以不掷主移动骰，直接前进 5 格。",
    "detail": "这仍是主移动，会受到黏液怪与教练修正。"
  },
  {
    "id": "lovable_loser",
    "name": "可爱输家",
    "english": "Loveable Loser",
    "power": "慢慢赚",
    "kind": "被动",
    "ability": "回合开始时，若我独自在最后一名，获得 1 积分。",
    "detail": "积分保留至整局结算，不需要冲线。"
  },
  {
    "id": "magician",
    "name": "魔术师",
    "english": "Magician",
    "power": "再变一次",
    "kind": "可选",
    "ability": "自己的主移动最多可重掷两次。",
    "detail": "必须使用最后一次的骰子结果，不能选回旧结果。"
  },
  {
    "id": "mastermind",
    "name": "策划大师",
    "english": "Mastermind",
    "power": "胜者预言",
    "kind": "赛中",
    "ability": "首个回合开始时预测冠军；猜对后比赛立即结束，我获得第二名。",
    "detail": "可以预测自己，并同时得到第一名和第二名。"
  },
  {
    "id": "mouth",
    "name": "大嘴",
    "english": "M.O.U.T.H.",
    "power": "一口一个",
    "kind": "被动",
    "ability": "我停在恰好有一名其他选手的格子时，将其淘汰。",
    "detail": "淘汰后对方能力失效，且不再参与本场比赛。"
  },
  {
    "id": "party_animal",
    "name": "派对动物",
    "english": "Party Animal",
    "power": "都过来玩",
    "kind": "被动",
    "ability": "回合开始时所有选手向我移动 1 格；每名同格选手使我的主移动 +1。",
    "detail": "多人同时到格，不触发以共同停格为条件的能力。"
  },
  {
    "id": "rocket_scientist",
    "name": "火箭科学家",
    "english": "Rocket Scientist",
    "power": "加倍起飞",
    "kind": "可选",
    "ability": "掷骰后，可以把主移动点数翻倍；这样做会绊倒。",
    "detail": "先掷骰再决定；完成整次移动后绊倒，下次跳过主移动。"
  },
  {
    "id": "romantic",
    "name": "浪漫家",
    "english": "Romantic",
    "power": "正好一对",
    "kind": "被动",
    "ability": "任意格子有一名选手停下，恰与另一名选手同格时，我前进 2 格。",
    "detail": "两名选手同时到达不触发本能力。"
  },
  {
    "id": "scoocher",
    "name": "挪挪怪",
    "english": "Scoocher",
    "power": "顺便挪挪",
    "kind": "被动",
    "ability": "其他选手的能力发生时，我前进 1 格。",
    "detail": "一次能力引起多次独立效果时分别响应；无限循环只完整执行一轮。"
  },
  {
    "id": "sisyphus",
    "name": "西西弗斯",
    "english": "Sisyphus",
    "power": "再来一次",
    "kind": "赛前",
    "ability": "赛前获得 4 积分；主移动掷出 6 时，不移动，传送回起点并失去 1 分。",
    "detail": "传送不触发越过；仍有积分时会继续失分。"
  },
  {
    "id": "skipper",
    "name": "船长",
    "english": "Skipper",
    "power": "我先来",
    "kind": "被动",
    "ability": "任何选手主移动掷出 1，我成为下一个行动者。",
    "detail": "我的回合后，从我左侧继续轮转。"
  },
  {
    "id": "stickler",
    "name": "较真怪",
    "english": "Stickler",
    "power": "刚刚好",
    "kind": "被动",
    "ability": "其他选手必须刚好移动到终点；超过所需步数时整次不移动。",
    "detail": "适用于主移动和能力移动；我自己不受限制。"
  },
  {
    "id": "suckerfish",
    "name": "吸盘鱼",
    "english": "Suckerfish",
    "power": "搭个便车",
    "kind": "可选",
    "ability": "与我同格的选手开始移动时，可以跟随其完整移动。",
    "detail": "同时到格，结算与冲线时对方先处理；中途不能下车。"
  },
  {
    "id": "third_wheel",
    "name": "第三轮",
    "english": "Third Wheel",
    "power": "凑个热闹",
    "kind": "可选",
    "ability": "回合开始时，可传送到恰有两名选手的格子。",
    "detail": "传送后仍可进行自己的主移动。"
  },
  {
    "id": "twin",
    "name": "双胞胎",
    "english": "Twin",
    "power": "再赢一遍",
    "kind": "赛前",
    "ability": "赛前可选择一名之前场次的冠军，使用其能力参赛。",
    "detail": "仍用双胞胎棋子，仍可触发被复制者的赛前能力。"
  }
] as const;
export type Athlete = typeof athletes[number];
// The original prototype assigns these six paper colors in roster order.
const athleteColors = ['#e9edba', '#eed8df', '#dce8ef', '#f4d8b9', '#ded9f0', '#d9e8cd'];
export const athleteColor = (id: string) => athleteColors[Math.max(0, athletes.findIndex(a => a.id === id)) % athleteColors.length];
const playerColors = ['#e17553', '#8277b5', '#49856c', '#ac8128', '#508aa2', '#a16687'];
export const playerColor = (index: number) => playerColors[index % playerColors.length];
const artwork=import.meta.glob<string>("../assets/*.webp",{eager:true,query:"?url",import:"default"});
export const athlete=(id:string)=>athletes.find(a=>a.id===id);
export const athleteArt=(id:string)=>artwork[`../assets/${id}.webp`];
export const wildTiles:Record<number,{kind:string;value:number}>={1:{kind:"star",value:1},5:{kind:"trip",value:0},7:{kind:"arrow",value:3},11:{kind:"arrow",value:1},13:{kind:"star",value:1},16:{kind:"arrow",value:-3},18:{kind:"trip",value:0},23:{kind:"arrow",value:2},24:{kind:"arrow",value:-3},26:{kind:"trip",value:0}};
