import type { GameUIID } from "./types";
// Existing game copy and chapter metadata; runtime decisions remain in the feature.
export const gamePresentation = {
 cascadia:{room:{gameLabel:'山野旅程',ownerActionLabel:'开始旅程',summaryTitle:'同行者到齐，就走进山野。',ownerHint:'每人二十手，好友和 AI 使用相同规则。'},profile:{eyebrow:'YOUR FIELD JOURNAL',historyTitle:'旅程手记'},guide:{chapters:[],eyebrow:'THE CASCADIA GUIDE'}},
 hunao:{room:{gameLabel:"胡闹运动会",ownerActionLabel:"开始招募",summaryTitle:"怪队友到齐，就开场。",ownerHint:"标准3–6人，36名选手，四场赛程。"},profile:{eyebrow:"YOUR RACE RECORD",historyTitle:"赛事记录"},guide:{chapters:[],eyebrow:"THE WEIRD TEAM GUIDE"}},
 goldminer:{room:{gameLabel:"矿友营地",ownerActionLabel:"开始采矿",summaryTitle:"矿友到齐，就开工。",ownerHint:"合作1–8人，对抗2–8人；最多八关，现金累计。"},profile:{eyebrow:"MINER PROFILE",historyTitle:"采矿记录"},guide:{chapters:[],eyebrow:"MINING GUIDE"}},
  "forsale": {
    "room": {
      "kicker": "THE SUNDAY AUCTION · 房间号",
      "gameLabel": "经典拍卖",
      "summaryEyebrow": "BEFORE THE FIRST BID",
      "summaryTitle": "邻居都到了，就等一声落槌。",
      "ownerHint": "实际开局人数决定金币、移除牌和每阶段轮数。真人与 AI 使用同一权威规则。",
      "memberHint": "准备好后等待房主开拍。隐藏资产按席位隔离。",
      "readyTitle": "所有买家已准备，可以开拍。",
      "ownerDescription": "你是房主，由你开启这一局。",
      "memberReadyDescription": "你已准备，等待房主开拍。",
      "memberWaitingDescription": "准备好后，告诉房主你已就绪。",
      "ownerActionLabel": "开始拍卖"
    },
    "profile": {
      "eyebrow": "THE WEEKEND BUYER",
      "historyTitle": "成交档案",
      "statLabels": [
        "完成对局",
        "第一名",
        "平均财富"
      ]
    },
    "guide": {
      "chapters": [
        {
          "tab": "目标",
          "title": "用一笔本金，做两轮买卖。",
          "text": "先用金币竞价购买房产，再同时暗选房产换取支票。最终财富最高的人获胜。"
        },
        {
          "tab": "竞价",
          "title": "知道什么时候加价，也知道什么时候收手。",
          "text": "轮到你时提高总出价，或退出拿走剩余最低房产。再次加价只补差额。"
        },
        {
          "tab": "出售",
          "title": "同一刻出牌，各有各的打算。",
          "text": "每人暗选一张房产。全部锁定后一起揭晓，最高房产领取最高支票。"
        },
        {
          "tab": "结算",
          "title": "好买卖，最后用数字说话。",
          "text": "所有房产售出后，支票合计加剩余金币就是最终财富。"
        }
      ]
    }
  },
  "acquire": {
    "room": {
      "kicker": "CLASSIC TABLE · 房间号",
      "gameLabel": "经典对局",
      "summaryTitle": "人齐了，就开场。"
    },
    "profile": {
      "eyebrow": "THE CITY PARTNER",
      "historyTitle": "对局记录",
      "statLabels": [
        "对局",
        "胜场",
        "平均资产"
      ]
    },
    "guide": {
      "chapters": [
        {
          "tab": "开始",
          "title": "先建一张桌，再造一座城。",
          "text": "2–6 位合伙人各自获得 $6,000 起始资金和 6 块地。每个回合依次完成落地、公司处理与买股。"
        },
        {
          "tab": "建造",
          "title": "让一块地，成为一家公司的起点。",
          "text": "相邻的独立地块可以成立公司。创始人在库存允许时获得 1 股奖励；公司规模增长，股价随之变化。"
        },
        {
          "tab": "并购",
          "title": "合并，不只是把颜色连起来。",
          "text": "规模更大的公司继续存在；规模相同时由当前玩家选择。被并公司的股东先结算奖励，再处理手中股票。"
        },
        {
          "tab": "结束",
          "title": "一城落定，看看谁的眼光更远。",
          "text": "达到终局条件后，全体真人玩家可以共同决定是否结束；一致同意后，在当前玩家完整结束本回合时结算。"
        }
      ],
      "eyebrow": "THE ESSENTIALS"
    }
  },
  "azul": {
    "room": {
      "kicker": "AZULEJO ATELIER · 房间号",
      "gameLabel": "经典花砖",
      "summaryTitle": "伙伴就位，就差你了。",
      "ownerHint": "邀请朋友或添加 AI，一起开始这份作品。",
      "memberHint": "准备好后，等待房主开始创作。",
      "readyTitle": "工匠们都已准备，可以开局。",
      "ownerDescription": "你是房主，由你开启工坊。",
      "memberReadyDescription": "你已准备，等待房主开局。",
      "memberWaitingDescription": "准备好了吗？从第一片花砖开始。"
    },
    "profile": {
      "eyebrow": "YOUR AZULEJO COLLECTION",
      "historyTitle": "作品档案"
    },
    "guide": {
      "chapters": [
        {
          "tab": "拿砖",
          "eyebrow": "01 / PICK A COLOUR",
          "title": "拿整组，放一行。",
          "text": "从一间工坊或中央区，拿走全部同色花砖。工坊剩余的颜色移到中央，不能跨来源或只拿其中几块。"
        },
        {
          "tab": "花纹行",
          "eyebrow": "02 / FIND THE RIGHT LINE",
          "title": "刚好填满，才是真的巧。",
          "text": "花纹行容量依次为 1–5，只容纳同色。对应墙面横行已经有这个颜色，就不能再放。"
        },
        {
          "tab": "铺墙",
          "eyebrow": "03 / TILE YOUR WALL",
          "title": "相邻的花砖，会连成分数。",
          "text": "公共砖源拿空后，满行从上到下移一砖上墙。同一行其余砖进入弃砖区。"
        },
        {
          "tab": "终局",
          "eyebrow": "04 / FINISH YOUR WORK",
          "title": "一整行，开启最后的计分。",
          "text": "任何玩家完成整条墙面横行后，先完成本轮所有玩家的铺墙和扣分，再算终局奖励。"
        }
      ]
    }
  },
  "cantstop": {
    "room": {
      "kicker": "THE PLAYFUL TABLE · 房间号",
      "gameLabel": "经典登山",
      "summaryEyebrow": "BEFORE THE FIRST ROLL",
      "summaryTitle": "伙伴就位，就差你了。",
      "ownerHint": "骰子、合法路线和结算由服务端权威处理。邀请朋友或添加公平 AI 后，由你开局。",
      "memberHint": "准备好后等待房主开局。AI 只基于公开状态决策。",
      "readyTitle": "所有在座玩家已准备，可以攀登。",
      "ownerDescription": "你是房主，由你开启这一局。",
      "memberReadyDescription": "你已准备，等待房主开局。",
      "memberWaitingDescription": "确认准备后，由房主开始对局。"
    },
    "profile": {
      "eyebrow": "ONLINE CLIMBER",
      "historyTitle": "牌局档案",
      "statLabels": [
        "完成对局",
        "胜场",
        "平均占列"
      ]
    },
    "guide": {
      "chapters": [
        {
          "tab": "掷骰",
          "eyebrow": "01 / ROLL FOUR DICE",
          "title": "四枚骰子，三种配对。",
          "text": "每回合同时掷出四枚六面骰，再把它们两两分组。每组点数和对应 2 到 12 号路线。"
        },
        {
          "tab": "路线",
          "eyebrow": "02 / THREE RUNNERS",
          "title": "每回合最多三条路线。",
          "text": "临时攀登者代表本回合尚未保存的进度。一个回合里最多只能启用三条不同路线。"
        },
        {
          "tab": "收手",
          "eyebrow": "03 / BANK OR BUST",
          "title": "再高一点，还是见好就收。",
          "text": "成功推进后，可以继续掷骰，也可以收手保存本回合进度。若下一掷没有任何合法配对，本回合临时进度全部失去。"
        },
        {
          "tab": "登顶",
          "eyebrow": "04 / CLAIM A COLUMN",
          "title": "到顶之后，还要收手。",
          "text": "临时标记到达路线终点，只是暂时登顶。选择收手后才正式占领该路线，并关闭这条路线。"
        },
        {
          "tab": "公平",
          "eyebrow": "05 / SERVER AUTHORITY",
          "title": "骰子、合法操作和结算都在服务端。",
          "text": "前端只展示权威状态并提交玩家选择；骰子、路线推进、失手、收手和历史回放均由服务端记录。"
        }
      ]
    }
  },
  "carcassonne": {
    "room": {
      "kicker": "CARCASSONNE LANDSCAPE · 房间号",
      "gameLabel": "经典基础",
      "summaryTitle": "伙伴就位，就差你了。",
      "ownerHint": "邀请朋友或添加 AI，一起开始这片风景。",
      "memberHint": "准备好后，等待房主开始拼城。",
      "readyTitle": "建筑师们都已准备，可以开局。",
      "ownerDescription": "你是房主，由你开启牌桌。",
      "memberReadyDescription": "你已准备，等待房主开局。",
      "memberWaitingDescription": "准备好了吗？从第一片地块开始。"
    },
    "profile": {
      "eyebrow": "YOUR CARCASSONNE COLLECTION",
      "historyTitle": "牌局档案"
    },
    "guide": {
      "chapters": [
        {
          "tab": "拼接",
          "eyebrow": "01 / BUILD THE LANDSCAPE",
          "title": "一块地，一个新世界。",
          "text": "抽一块地，可旋转；至少与已有地块共用一条边。所有相邻边的地形都必须匹配，不能只接角。"
        },
        {
          "tab": "随从",
          "eyebrow": "02 / CHOOSE YOUR ROLE",
          "title": "七枚随从，守住你的选择。",
          "text": "拼入地块后可放一枚随从，也可跳过。只能放在新地块上；对应的整个连通区域不能有任何随从，包括自己的。"
        },
        {
          "tab": "计分",
          "eyebrow": "03 / EVERY POINT COUNTS",
          "title": "每一分，都有来处。",
          "text": "城市完成时，每块地和每个纹章各 2 分；道路每块地 1 分。修道院由本格及周围八格组成，完整得 9 分。"
        },
        {
          "tab": "农田",
          "eyebrow": "04 / THE FARMERS",
          "title": "留到终局，收获整片田。",
          "text": "农夫躺在农田里，直到终局才收回。田地被城市与道路分隔；相连田地上的随从也按多数和并列计分。"
        }
      ]
    }
  },
  "catan": {
    "room": {
      "kicker": "CATAN EXPEDITION · 房间号",
      "gameLabel": "经典海岛",
      "summaryTitle": "伙伴就位，就差你了。",
      "ownerHint": "邀请朋友或添加 AI，一起开始这份远征。",
      "memberHint": "准备好后，等待房主开始远征。",
      "readyTitle": "船员们都已准备，可以开局。",
      "ownerDescription": "你是房主，由你开启海岛。",
      "memberReadyDescription": "你已准备，等待房主开局。",
      "memberWaitingDescription": "准备好了吗？从第一座村庄开始。"
    },
    "profile": {
      "eyebrow": "YOUR CATAN EXPEDITIONS",
      "historyTitle": "远征日志"
    },
    "guide": {
      "chapters": [
        {
          "tab": "登岛",
          "eyebrow": "01 / SET SAIL",
          "title": "从两座村庄，开始远征。",
          "text": "3–4 位船员先顺序、再反向放置村庄和相连道路。只有第二座起始村庄领取相邻地形的资源。"
        },
        {
          "tab": "产出",
          "eyebrow": "02 / ROLL & GATHER",
          "title": "掷骰，让海岛醒来。",
          "text": "两颗骰子的点数决定产出地形：村庄领取一张、城市领取两张。强盗所在的地形不产出。"
        },
        {
          "tab": "建设",
          "eyebrow": "03 / BUILD YOUR ISLAND",
          "title": "把资源，变成你的海岛。",
          "text": "道路连接本方网络，村庄连接本方道路并满足间距，城市升级自己的村庄。选点后先看费用，再确认建设。"
        },
        {
          "tab": "交易",
          "eyebrow": "04 / TRADE & CONNECT",
          "title": "交换资源，也交换下一步。",
          "text": "当前回合玩家可以与同桌交易。报价和接受不扣资源，发起者选择一位回应者并确认，才会真正成交。"
        },
        {
          "tab": "强盗",
          "eyebrow": "05 / FACE THE ROBBER",
          "title": "遇见强盗，也别慌。",
          "text": "掷出 7 时，所有资源超过 7 张的玩家先弃一半，向下取整。随后当前玩家移动强盗，并随机偷取一位相邻对手的资源。"
        },
        {
          "tab": "发展卡",
          "eyebrow": "06 / LEAVE A HIDDEN LINE",
          "title": "给手里，留一条暗线。",
          "text": "用羊毛 1、麦子 1、矿石 1 购买发展卡。每回合最多打出一张旧行动卡，可以在掷骰前使用。"
        },
        {
          "tab": "获胜",
          "eyebrow": "07 / BECOME THE ISLANDER",
          "title": "在你的回合，赢得海岛。",
          "text": "村庄 1 分，城市 2 分；最长道路和最大骑士团各 2 分，秘密胜利点也计入本人总分。在自己的回合达到 10 分获胜。"
        }
      ]
    }
  },
  "davinci": {
    "room": {
      "kicker": "CIPHER ROOM · 房间号",
      "gameLabel": "经典解码",
      "summaryEyebrow": "BEFORE THE FIRST GUESS",
      "summaryTitle": "人齐了，就开场。",
      "ownerHint": "邀请朋友入座，或添加自动准备的人机棋手，由你开启对局。",
      "memberHint": "准备好后等待房主开局。只有房主可以管理席位。",
      "readyTitle": "双方就绪，密码对决即将开始。",
      "ownerDescription": "你是房主，由你开启这场密码对决。",
      "memberReadyDescription": "你已准备，等待房主开始。",
      "memberWaitingDescription": "准备好后告诉房主你已就绪。"
    },
    "profile": {
      "eyebrow": "THE CODE BREAKER",
      "historyTitle": "最近对局",
      "statLabels": [
        "对局",
        "胜场",
        "胜率"
      ]
    },
    "guide": {
      "chapters": [
        {
          "tab": "牌序",
          "title": "先读懂序列，才有可能破解它。",
          "text": "每人持有 5 张密码牌。数字从小到大排列；数字相同时，黑牌在白牌之前。"
        },
        {
          "tab": "抽牌",
          "title": "每一次抽牌，都会增加新的线索。",
          "text": "轮到你时，先从中央公共牌池抽取一张牌。你知道它的数字，对手只知道颜色。"
        },
        {
          "tab": "猜牌",
          "title": "猜对可以继续，猜错就会暴露自己。",
          "text": "选择对手一张未公开的牌，猜测 0–11 或 JOKER。"
        },
        {
          "tab": "收手",
          "title": "知道什么时候停，比猜中一次更重要。",
          "text": "猜对后可以继续，也可以把新牌放回自己的密码序列并结束回合。"
        }
      ],
      "eyebrow": "THE ESSENTIALS"
    }
  },
  "fugitive": {
    "room": {
      "kicker": "BEFORE THE CHASE · 房间号",
      "gameLabel": "二版基础规则",
      "summaryEyebrow": "BEFORE THE CHASE",
      "summaryTitle": "为下一场追逐，选好身份。",
      "ownerHint": "手牌、抽牌号码和暗置路线按身份隔离；开局后身份锁定。",
      "memberHint": "你的身份由房主选择。准备后等待房主开始追逐。",
      "readyTitle": "双方已准备，可以开始追逐。",
      "ownerDescription": "你是房主，由你开始这场追逐。",
      "memberReadyDescription": "你已准备，等待房主开始。",
      "memberWaitingDescription": "准备好后，由房主开始对局。"
    },
    "profile": {
      "eyebrow": "ONLINE FIELD AGENT",
      "historyTitle": "追逃档案",
      "statLabels": [
        "完成对局",
        "获胜",
        "胜率"
      ]
    },
    "guide": {
      "chapters": [
        {
          "tab": "身份",
          "eyebrow": "TWO SIDES OF THE SAME NIGHT",
          "title": "一个制造谜题，一个解开它。",
          "hintTitle": "先手有一点不同"
        },
        {
          "tab": "暗置",
          "eyebrow": "KEEP THEM GUESSING",
          "title": "用更少的线索，走更远的路。",
          "hintTitle": "潜伏也有收获"
        },
        {
          "tab": "搜查",
          "eyebrow": "TRUST THE EVIDENCE",
          "title": "猜的不是位置，是号码。",
          "hintTitle": "失败不等于永久排除"
        },
        {
          "tab": "追缉",
          "eyebrow": "THE LAST CHANCE",
          "title": "越接近自由，越要小心。",
          "hintTitle": "最后一次机会"
        }
      ]
    }
  },
  "hex": {
    "room": {
      "kicker": "A TABLE FOR TWO · 房间号",
      "gameLabel": "经典连边棋",
      "summaryEyebrow": "BEFORE THE FIRST STEP",
      "summaryTitle": "人齐了，就开场。",
      "ownerHint": "邀请朋友入座，或添加自动准备的人机棋手，由你开启对局。",
      "memberHint": "准备好后等待房主开局。只有房主可以管理席位。",
      "readyTitle": "双方就绪，好局即将开始。",
      "ownerDescription": "你是房主，由你落下开局指令。",
      "memberReadyDescription": "你已准备，等待房主开始。",
      "memberWaitingDescription": "准备好后告诉房主你已就绪。"
    },
    "profile": {
      "eyebrow": "THE HEX PLAYER",
      "historyTitle": "过去的棋局",
      "statLabels": [
        "对局",
        "胜场",
        "胜率"
      ]
    },
    "guide": {
      "chapters": [
        {
          "name": "目标与回合",
          "title": "先连接，先抵达。",
          "copy": "经典棋盘为 11 × 11。陶红连接南北两岸，湖绿连接东西两岸；双方轮流在任意空格放下一枚自己颜色的棋子。",
          "note": "首局先手随机，后续对局轮换先手；每回合固定 60 秒，超时由服务端自动代下。"
        },
        {
          "name": "六向相邻",
          "title": "共用一条边，才算相连。",
          "copy": "每个内部六角格有六个相邻格。路径可以转弯，但只靠近一个角点并不相连；棋子落定后不会移动，也不会被移除。",
          "note": "客户端只提交落点，空格、回合归属与获胜路径均由服务端权威判断。"
        },
        {
          "name": "交换规则",
          "title": "后手，也有一次选择。",
          "copy": "先手落下第一子后，后手可以正常落子，也可以交换双方颜色与目标边。首子留在原位，交换本身消耗这一手。",
          "note": "线上对局始终启用 Pie rule，交换机会只在第一子之后出现一次。"
        },
        {
          "name": "连接与胜负",
          "title": "一条不断开的路，就是终点。",
          "copy": "最先用同色棋子连通自己两条对边的一方立即获胜。Hex 不比较棋子数量，也不存在双方都无法获胜的平局。",
          "note": "主动认输和超时托管都会写入正式棋谱，终局可逐手回放。"
        }
      ],
      "eyebrow": "THE HEX HANDBOOK"
    }
  },
  "hive": {
    "room": {
      "kicker": "A TABLE FOR TWO · 房间号",
      "gameLabel": "基础虫棋",
      "summaryEyebrow": "BEFORE THE FIRST STEP",
      "summaryTitle": "人齐了，就开场。",
      "ownerHint": "邀请朋友入座，或添加自动准备的人机棋手，由你开启对局。",
      "memberHint": "准备好后等待房主开局。只有房主可以管理席位。",
      "readyTitle": "双方就绪，好局即将开始。",
      "ownerDescription": "你是房主，由你落下开局指令。",
      "memberReadyDescription": "你已准备，等待房主开始。",
      "memberWaitingDescription": "准备好后告诉房主你已就绪。"
    },
    "profile": {
      "eyebrow": "THE HIVE PLAYER",
      "historyTitle": "过去的棋局",
      "statLabels": [
        "对局",
        "胜场",
        "胜率"
      ]
    },
    "guide": {
      "chapters": [
        {
          "name": "目标与蜂巢",
          "title": "没有棋盘，棋子本身就是边界。",
          "copy": "双方各有 11 枚棋子。所有入场棋子必须始终连成一片蜂巢；率先占满对方蜂后周围六个气口者获胜。",
          "note": "双方蜂后在同一步中同时被围住则和棋。盘面与胜负均由服务端权威判定。"
        },
        {
          "name": "部署",
          "title": "接住己方，不要贴近对方。",
          "copy": "首枚棋子落在中央。此后新棋子必须与己方相邻，且不能接触对方棋子；蜂后不能首手部署，必须在本方第 2 至第 4 手入场。",
          "note": "蜂后未入场前不能移动己方棋子；第 4 手尚未落后时，本手只能部署蜂后。"
        },
        {
          "name": "五类步法",
          "title": "每只虫，都有自己的路。",
          "copy": "蜂后滑行一格；蚂蚁沿外围任意步；甲虫一步且可登顶；蚱蜢直线越过连续棋子；蜘蛛沿外围恰好三步。",
          "note": "任何移动都必须保持一巢相连，并遵守六边形门缝与滑行限制。"
        },
        {
          "name": "过手与胜负",
          "title": "无路可走时，系统替你过手。",
          "copy": "当前方没有任何合法部署或移动时，服务端自动记录过手并轮到对方；双方连续无合法行动时和棋。",
          "note": "线上固定 120 秒权威回合。超时自动行动、过手与认输都会写入正式棋谱。"
        }
      ],
      "eyebrow": "THE HIVE HANDBOOK"
    }
  },
  "loveletter": {
    "room": {
      "kicker": "THE ROSE COURT · 房间号",
      "gameLabel": "21 张牌新版",
      "summaryEyebrow": "BEFORE THE FIRST LETTER",
      "summaryTitle": "人已入席，信待启封。",
      "ownerHint": "实际开局人数决定好感目标。邀请朋友或添加公平 AI 后，由你启封。",
      "memberHint": "准备好后等待房主启封。自己的手牌只对当前席位可见。",
      "readyTitle": "所有在座玩家已准备，可以启封。",
      "ownerDescription": "你是房主，由你开启这一局。",
      "memberReadyDescription": "你已准备，等待房主启封。",
      "memberWaitingDescription": "确认准备后，由房主开始对局。"
    },
    "profile": {
      "eyebrow": "ONLINE LETTER KEEPER",
      "historyTitle": "信件档案",
      "statLabels": [
        "完成对局",
        "胜场",
        "平均好感"
      ]
    },
    "guide": {
      "chapters": [
        {
          "tab": "上手",
          "eyebrow": "01 / HOW TO PLAY",
          "title": "摸一张，打出一张。",
          "text": "每轮开始时，每人持有 1 张牌。轮到你时先摸 1 张，再从两张中打出 1 张并结算角色效果。"
        },
        {
          "tab": "角色",
          "eyebrow": "02 / TEN CONFIDANTS",
          "title": "十位角色，十种心意。",
          "text": "21 张牌包含密探到公主十种角色。点数决定轮末比较，效果决定你如何留在局中。"
        },
        {
          "tab": "特殊",
          "eyebrow": "03 / UNSPOKEN RULES",
          "title": "有些选择，不只看点数。",
          "text": "伯爵夫人、公主、大臣和王子会改变普通的摸一张、打一张节奏。"
        },
        {
          "tab": "好感",
          "eyebrow": "04 / FAVORS & VICTORY",
          "title": "把心意，一枚一枚收好。",
          "text": "一场线上对局由多轮组成。达到人数对应的好感目标，即赢得整场。"
        }
      ]
    }
  },
  "onitama": {
    "room": {
      "kicker": "A TABLE FOR TWO · 房间号",
      "gameLabel": "经典御神乐棋",
      "summaryEyebrow": "BEFORE THE FIRST STEP",
      "summaryTitle": "人齐了，就开场。",
      "ownerHint": "邀请朋友入座，或添加自动准备的人机棋手，由你开启对局。",
      "memberHint": "准备好后等待房主开局。只有房主可以管理席位。",
      "readyTitle": "双方就绪，好局即将开始。",
      "ownerDescription": "你是房主，由你落下开局指令。",
      "memberReadyDescription": "你已准备，等待房主开始。",
      "memberWaitingDescription": "准备好后告诉房主你已就绪。"
    },
    "profile": {
      "eyebrow": "THE ONITAMA PLAYER",
      "historyTitle": "过去的棋局",
      "statLabels": [
        "对局",
        "胜场",
        "胜率"
      ]
    },
    "guide": {
      "chapters": [
        {
          "name": "认识棋盘",
          "title": "十枚棋子，两座山门。",
          "copy": "棋盘为 5 × 5。每方一名宗师与四名弟子，宗师从己方底线中央山门出发；所有棋子都使用相同的招式卡移动。",
          "note": "蓝方从下向上看，红方视角旋转 180°。宗师以高冠与“宗”字双重区分。"
        },
        {
          "name": "招式流转",
          "title": "出一式，也传一式。",
          "copy": "基础版 16 张卡中随机取 5 张，双方各持 2 张，第 5 张放在公共区。走棋后，用过的卡与公共牌交换。",
          "note": "公共牌印记决定先手。所有手牌公开，没有隐藏信息；前端方向图只用于展示。"
        },
        {
          "name": "两条胜路",
          "title": "不止擒王，也可入门。",
          "copy": "用任意己方棋子擒获对方宗师，达成石之道；或让自己的宗师进入对方起始山门，达成流水之道。",
          "note": "达成任一条件立即结束。弟子进入山门不算胜利，也不需要吃掉所有弟子。"
        },
        {
          "name": "边界与例外",
          "title": "只看落点，边界清楚。",
          "copy": "棋子可以越过途中棋子，但不能走出棋盘或落在己方棋子上。只有两张手牌对所有己方棋子都无合法走法时，才能换牌跳过。",
          "note": "线上每回合固定 60 秒。合法落点、擒获、换牌与胜负全部由服务端验证。"
        }
      ],
      "eyebrow": "THE ONITAMA HANDBOOK"
    }
  },
  "othello": {
    "room": {
      "kicker": "A TABLE FOR TWO · 房间号",
      "gameLabel": "经典黑白棋",
      "summaryEyebrow": "BEFORE THE FIRST DISC",
      "summaryTitle": "人齐了，就开场。",
      "ownerHint": "邀请朋友入座，或添加自动准备的人机棋手，由你开启对局。",
      "memberHint": "准备好后等待房主开局。只有房主可以管理席位。",
      "readyTitle": "双方就绪，好局即将开始。",
      "ownerDescription": "你是房主，由你落下开局指令。",
      "memberReadyDescription": "你已准备，等待房主开始。",
      "memberWaitingDescription": "准备好后告诉房主你已就绪。"
    },
    "profile": {
      "eyebrow": "THE OTHELLO PLAYER",
      "historyTitle": "过去的棋局",
      "statLabels": [
        "对局",
        "胜场",
        "胜率"
      ]
    },
    "guide": {
      "chapters": [
        {
          "name": "开局与落子",
          "title": "从中心四子，走出第一步。",
          "copy": "标准棋盘为 8 × 8，中央预置黑白各两子，黑方先行。每一步都必须落在能够夹住对方棋子的空格。",
          "note": "线上棋盘只高亮服务端确认的合法落点，客户端不自行决定合法性。"
        },
        {
          "name": "夹击与翻转",
          "title": "一枚落下，八方判断。",
          "copy": "从新落下的棋子向横、竖、斜八个方向检查。被新棋与己方棋子夹住的连续对方棋子必须全部翻面。",
          "note": "一次落子可以同时形成多条夹线，所有方向都会在同一步完成翻转。"
        },
        {
          "name": "跳过回合",
          "title": "无子可下，停一回合。",
          "copy": "当前方没有任何合法落点时必须跳过。如果对方仍有合法落点，对局继续由对方行棋。",
          "note": "有合法落点时不能主动跳过；倒计时结束后由服务端自动处理。"
        },
        {
          "name": "终局与计分",
          "title": "最后的多，才是真正的多。",
          "copy": "双方都没有合法落点时对局结束。按盘面实际黑白棋子数比较，多者获胜，数量相同则平局。",
          "note": "空格不补给任何一方；认输时胜者由认输规则决定，当前盘面子数仍写入棋谱。"
        }
      ],
      "eyebrow": "THE OTHELLO HANDBOOK"
    }
  },
  "quoridor": {
    "room": {
      "kicker": "A TABLE FOR TWO · 房间号",
      "gameLabel": "经典步步为营",
      "summaryEyebrow": "BEFORE THE FIRST STEP",
      "summaryTitle": "人齐了，就开场。",
      "ownerHint": "邀请朋友入座，或添加自动准备的人机棋手，由你开启对局。",
      "memberHint": "准备好后等待房主开局。只有房主可以管理席位。",
      "readyTitle": "双方就绪，好局即将开始。",
      "ownerDescription": "你是房主，由你落下开局指令。",
      "memberReadyDescription": "你已准备，等待房主开始。",
      "memberWaitingDescription": "准备好后告诉房主你已就绪。"
    },
    "profile": {
      "eyebrow": "THE QUORIDOR PLAYER",
      "historyTitle": "过去的棋局",
      "statLabels": [
        "对局",
        "胜场",
        "胜率"
      ]
    },
    "guide": {
      "chapters": [
        {
          "name": "目标与回合",
          "title": "从自己的起点，走到对边。",
          "copy": "标准棋盘为 9 × 9。双方从各自底边中央出发，各持 10 道围墙；每回合只能移动棋子或放置一道围墙。",
          "note": "先手与南北方由服务端按局公平轮换，线上对局固定为 60 秒权威回合。"
        },
        {
          "name": "围墙",
          "title": "可以设障，不能绝路。",
          "copy": "一墙横跨两格，可以横放或竖放，但不能与已有围墙重叠、交叉，也不能封死任一方到达对边的全部通路。",
          "note": "客户端只展示服务端计算的墙位合法性与原因，不自行判定通路。"
        },
        {
          "name": "相遇与跳跃",
          "title": "相逢时，换一种走法。",
          "copy": "两枚棋子迎面相邻且背后无墙时，可以直线跳过；背后被墙或边界阻挡时，才可从侧面斜向绕行。",
          "note": "跳跃不会吃掉对手；能直跳时不能任意选择斜绕。"
        },
        {
          "name": "抵达与胜负",
          "title": "抵达的那一步，就是胜局。",
          "copy": "第一个到达自己对边任意一格的棋手立即获胜，不比较余墙数量，也不用等待双方完成相同回合数。",
          "note": "主动认输或回合超时后的自动行动同样由服务端写入正式棋谱。"
        }
      ],
      "eyebrow": "THE QUORIDOR HANDBOOK"
    }
  },
  "sevenwonders": {
    "room": {
      "kicker": "7 WONDERS DUEL · 房间号",
      "gameLabel": "经典基础版",
      "summaryTitle": "伙伴就位，就差你了。",
      "ownerHint": "邀请朋友或添加 AI，一起开始这份文明。",
      "memberHint": "准备好后，等待房主开始对决。",
      "readyTitle": "领袖们都已准备，可以开局。",
      "ownerDescription": "你是房主，由你开启牌桌。",
      "memberReadyDescription": "你已准备，等待房主开局。",
      "memberWaitingDescription": "准备好了吗？从第一片文明开始。"
    },
    "profile": {
      "eyebrow": "YOUR CIVILIZATION",
      "historyTitle": "文明档案"
    },
    "guide": {
      "chapters": [
        {
          "tab": "起点",
          "eyebrow": "01 / TWO CIVILIZATIONS",
          "title": "两座文明，三个时代。",
          "text": "基础版仅两人。每人起始 7 金币，通过两组奇迹选秀获得四座待建奇迹。"
        },
        {
          "tab": "选牌",
          "eyebrow": "02 / CHOOSE A CARD",
          "title": "一张牌，三种用途。",
          "text": "每回合取走一张未被遮盖的牌。先看详情与费用，再确认用途。"
        },
        {
          "tab": "资源",
          "eyebrow": "03 / THE BANK",
          "title": "产能可复用，金币要算清。",
          "text": "资源是每回合可用的产能。缺少的资源向银行购买，金币不是交给对手。"
        },
        {
          "tab": "奇迹",
          "eyebrow": "04 / BUILD WONDERS",
          "title": "四座奇迹，七个机会。",
          "text": "双方总共最多修建七座奇迹。奇迹可能增加军力、产能、金币或额外回合。"
        },
        {
          "tab": "胜利",
          "eyebrow": "05 / THREE PATHS TO VICTORY",
          "title": "军事、科技与文明。",
          "text": "军事抵达对方首都，或获得六种不同科技符号，立即获胜。否则第三时代结束比较总分。"
        }
      ]
    }
  },
  "sixnimmt": {
    "room": {
      "kicker": "THE PLAYFUL TABLE · 房间号",
      "gameLabel": "经典 66 分制",
      "summaryEyebrow": "BEFORE THE FIRST CARD",
      "summaryTitle": "伙伴就位，就差你了。",
      "ownerHint": "所有人同时暗选，服务端隔离隐藏选择。邀请朋友或添加公平 AI 后，由你发牌。",
      "memberHint": "准备好后等待房主发牌。其他玩家锁定前看不到你的牌。",
      "readyTitle": "所有在座玩家已准备，可以发牌。",
      "ownerDescription": "你是房主，由你开启这一局。",
      "memberReadyDescription": "你已准备，等待房主发牌。",
      "memberWaitingDescription": "确认准备后，由房主开始对局。"
    },
    "profile": {
      "eyebrow": "ONLINE HERD KEEPER",
      "historyTitle": "牌局档案",
      "statLabels": [
        "完成对局",
        "胜场",
        "平均牛头"
      ]
    },
    "guide": {
      "chapters": [
        {
          "tab": "同时出牌",
          "eyebrow": "01 / CHOOSE TOGETHER",
          "title": "一人一张，同时亮相。",
          "text": "每局每人获得 10 张手牌。每轮所有人暗选一张并锁定；全部锁定后由服务端一起公开。"
        },
        {
          "tab": "如何入列",
          "eyebrow": "02 / THE CLOSEST TAIL",
          "title": "不是随便一行，是最接近的一行。",
          "text": "一张牌只能进入行尾小于自己的牌列，并选择行尾数字最大、也就是正差最小的那一行。"
        },
        {
          "tab": "收牛",
          "eyebrow": "03 / TAKE THE ROW",
          "title": "挤满了，或太小了，都要收牛。",
          "text": "每行最多 5 张。成为第六张时收走原五张；若牌小于全部行尾，则自己选择一行收走。"
        },
        {
          "tab": "计分",
          "eyebrow": "04 / COUNT THE BULLS",
          "title": "牌上的牛头，才是你的罚分。",
          "text": "普通牌 1 牛头，尾数 5 为 2，10 的倍数为 3，11 的倍数为 5，55 单独计 7。"
        },
        {
          "tab": "胜负",
          "eyebrow": "05 / SIXTY-SIX",
          "title": "每局十张，牛头越少越好。",
          "text": "完整 10 轮后结算本局。若有人累计达到或超过 66，累计牛头最少者赢得整场。"
        }
      ]
    }
  },
  "splendor": {
    "room": {
      "kicker": "JEWEL SALON · 房间号",
      "gameLabel": "经典对局",
      "summaryTitle": "人齐了，就揭幕。",
      "ownerHint": "人机添加后自动准备。邀请朋友入座，或直接补上人机，由你开启对局。",
      "memberHint": "准备好后告诉房主。只有房主可以添加人机、管理席位和开始对局。",
      "readyTitle": "收藏家已经就绪，可以揭幕。",
      "ownerDescription": "你是房主，由你开启这场珠宝展。",
      "memberReadyDescription": "你已准备，等待房主开始。",
      "memberWaitingDescription": "确认准备后，房主即可开始。"
    },
    "profile": {
      "eyebrow": "THE GEM COLLECTOR",
      "historyTitle": "过去的精彩",
      "statLabels": [
        "对局",
        "胜场",
        "平均声望"
      ]
    },
    "guide": {
      "chapters": [
        {
          "eyebrow": "COLLECT",
          "title": "先有宝石，再有可能。",
          "callout": "筹码上限在回合结束时检查，超过 10 枚需要精确退还多出的筹码。"
        },
        {
          "eyebrow": "DEVELOP",
          "title": "每一次购买，都是积累。",
          "callout": "折扣足够时可以免费购卡，公开卡被买走后会从相同等级补入一张。"
        },
        {
          "eyebrow": "RESERVE",
          "title": "好机会，可以先留住。",
          "callout": "最多同时预留 3 张，不能主动弃掉，只有购买才能腾出位置。"
        },
        {
          "eyebrow": "ATTRACT",
          "title": "让你的收藏，赢得青睐。",
          "callout": "行动次数相同后才结算；声望和发展卡数量都相同则共享胜利。"
        }
      ]
    }
  },
  "tickettoride": {
    "room": {
      "kicker": "TICKET TO RIDE EXPEDITION · 房间号",
      "gameLabel": "经典铁路",
      "summaryTitle": "伙伴就位，就差你了。",
      "ownerHint": "邀请朋友或添加 AI，一起开始这份旅程。",
      "memberHint": "准备好后，等待房主开始旅程。",
      "readyTitle": "旅人们都已准备，可以开局。",
      "ownerDescription": "你是房主，由你开启铁路。",
      "memberReadyDescription": "你已准备，等待房主开局。",
      "memberWaitingDescription": "准备好了吗？从第一张车票开始。"
    },
    "profile": {
      "eyebrow": "YOUR TICKET TO RIDE EXPEDITIONS",
      "historyTitle": "旅程日志"
    },
    "guide": {
      "chapters": [
        {
          "tab": "出发",
          "eyebrow": "01 / ALL ABOARD",
          "title": "从一张车票，去远方。",
          "text": "2–5 位旅人，每人 45 节车厢与 4 张火车牌。初始领取 3 张目的地票，至少保留 2 张。"
        },
        {
          "tab": "抽牌",
          "eyebrow": "02 / COLLECT TRAIN CARDS",
          "title": "收集同色牌，积蓄下一程。",
          "text": "通常抽 2 张牌，可从五张明牌或暗牌堆选择。拿第一张后，这手必须完成抽牌。"
        },
        {
          "tab": "修路",
          "eyebrow": "03 / CLAIM A ROUTE",
          "title": "先看费用，再铺下铁路。",
          "text": "支付等于线路长度的同色套组，机车可替代任意牌。选线后可以调整机车数量，确认才扣牌与车厢。"
        },
        {
          "tab": "双线路",
          "eyebrow": "04 / PARALLEL TRACKS",
          "title": "同一方向，也有不同选择。",
          "text": "2–3 人对局，一组双线路全桌只能占领一条；4–5 人可以占领两条，但同一玩家不能占领两条。"
        },
        {
          "tab": "车票",
          "eyebrow": "05 / DESTINATION TICKETS",
          "title": "收好车票，也记住风险。",
          "text": "领取至多 3 张新票后，必须至少保留 1 张。未选票放回牌堆底，已保留的票不能丢弃。"
        },
        {
          "tab": "终点",
          "eyebrow": "06 / THE FINAL JOURNEY",
          "title": "最后一程，每个人都再走一次。",
          "text": "玩家行动后只剩 0–2 节车厢时，所有玩家（含触发者）各再行动一次。总分最高者获胜。"
        }
      ]
    }
  },
  "warchest": {
    "room": {
      "kicker": "RAISE YOUR BANNER · 房间号",
      "gameLabel": "双人完整基础版",
      "summaryEyebrow": "BEFORE THE FIRST COMMAND",
      "ownerHint": "隐藏手牌、军袋顺序与背面弃币按身份隔离。完成编成并等待双方准备。",
      "memberHint": "完成编成后确认准备，等待房主投入战场。",
      "readyTitle": "双方已准备，可以开始交锋。",
      "ownerDescription": "你是房主，由你投入战场。",
      "memberReadyDescription": "你已准备，等待房主开始。",
      "memberWaitingDescription": "完成编成后，告诉房主你已就绪。"
    },
    "profile": {
      "eyebrow": "THE COMMANDER",
      "historyTitle": "战场纪事",
      "statLabels": [
        "完成对局",
        "胜局",
        "胜率"
      ]
    },
    "guide": {
      "chapters": [
        {
          "name": "抽取指令",
          "en": "DRAW YOUR COMMAND",
          "title": "三枚指令，无数种可能。",
          "copy": "每轮由服务端自动从自己的军袋抽取至多 3 枚币，手牌只对自己可见。持有先手标记的一方先行动，随后双方交替使用一枚币。",
          "extra": "军袋空时，才会将弃置区混洗回袋；补给区的币必须先通过招募进入弃置区。",
          "note": "客户端不会自行抽币或计算结果，所有手牌都来自权威快照。"
        },
        {
          "name": "部署与增援",
          "en": "BUILD YOUR FRONT LINE",
          "title": "先站稳，才能走得更远。",
          "copy": "把手中的兵种币放到己方控制的空据点就是部署；把同种币叠到已部署单位上就是增援。步兵是唯一可以同时部署两支的兵种。",
          "extra": "整叠单位一起移动；通常每次被攻击只移除一枚币。",
          "note": "侦察兵还可以部署在友军相邻的任意空格。"
        },
        {
          "name": "调遣与调度",
          "en": "MAKE EVERY COIN COUNT",
          "title": "同一枚币，不止一种用法。",
          "copy": "正面弃置兵种币，可以让同兵种单位移动、攻击、控制或使用战术。背面弃置任意币，可以招募、争夺先手或跳过。",
          "extra": "兵种能力优先于普通规则；复杂追加行动会继续由服务端给出合法选项。",
          "note": "每次只提交当前快照中的 actionID，路径、伤害和后续阶段不可由客户端伪造。"
        },
        {
          "name": "控制与获胜",
          "en": "CLAIM THE FIELD",
          "title": "抵达不算，控制才算。",
          "copy": "单位站在据点上后，还要再使用一枚同兵种币执行控制。先放完自己的 6 枚控制标记，立即赢得对局。",
          "extra": "占领敌方据点会先归还对方标记，再放置自己的标记。",
          "note": "胜负与最终控制数由服务端结算并写入战绩和全知回放。"
        }
      ]
    }
  },
  "yahtzee": {
    "room": {
      "kicker": "YAHTZEE DICE TABLE · 房间号",
      "gameLabel": "经典骰桌",
      "summaryTitle": "伙伴就位，就差你了。",
      "ownerHint": "邀请朋友或添加 AI，一起开始这份牌局。",
      "memberHint": "准备好后，等待房主开始掷骰。",
      "readyTitle": "玩家们都已准备，可以开局。",
      "ownerDescription": "你是房主，由你开启骰桌。",
      "memberReadyDescription": "你已准备，等待房主开局。",
      "memberWaitingDescription": "准备好了吗？从第一手掷骰开始。"
    },
    "profile": {
      "eyebrow": "YOUR YAHTZEE GAMES",
      "historyTitle": "牌局记录"
    },
    "guide": {
      "chapters": [
        {
          "tab": "掷骰",
          "eyebrow": "01 / ROLL & KEEP",
          "title": "五颗骰子，三次机会。",
          "text": "第一掷必须掷全部五颗。之后可以保留任意骰子，只重掷未保留的部分；不必用完三次就能计分。"
        },
        {
          "tab": "计分",
          "eyebrow": "02 / MAKE IT COUNT",
          "title": "先比较，再把好分入账。",
          "text": "每手选择一个空类别。点击先看预览，确认之后才计分并结束这手。每位玩家填完十三项后，以总分决定名次；同分并列。"
        },
        {
          "tab": "奖励",
          "eyebrow": "03 / A LITTLE STRATEGY",
          "title": "把 63，变成额外 35。",
          "text": "一点到六点只累计对应点数的骰子。点数区累计达到或超过 63 分，额外奖励 35 分。每个点数留三颗，刚好是 63。"
        },
        {
          "tab": "五同",
          "eyebrow": "04 / YAHTZEE & JOKER",
          "title": "五颗同点，好运还有下一手。",
          "text": "Yahtzee 五颗同点得 50 分。该栏已记 50 后再次五同，额外获得 100；该栏原来记 0，没有额外奖励，但仍遵循 Joker 顺序。"
        },
        {
          "tab": "取舍",
          "eyebrow": "05 / EVERY CHOICE MATTERS",
          "title": "有时候，0 分也是一个决定。",
          "text": "没有合适组合也要选择一栏记 0。确认之后无法改写；0 分弹窗可以取消，回到当前手继续比较。"
        }
      ]
    }
  },
  "yinsh": {
    "room": {
      "kicker": "A TABLE FOR TWO · 房间号",
      "gameLabel": "经典三环",
      "summaryEyebrow": "BEFORE THE FIRST RING",
      "summaryTitle": "人齐了，就开场。",
      "ownerHint": "邀请朋友入座，或添加自动准备的人机棋手，由你开启对局。",
      "memberHint": "准备好后等待房主开局。只有房主可以管理席位。",
      "readyTitle": "双方就绪，好局即将开始。",
      "ownerDescription": "你是房主，由你落下开局指令。",
      "memberReadyDescription": "你已准备，等待房主开始。",
      "memberWaitingDescription": "准备好后告诉房主你已就绪。"
    },
    "profile": {
      "eyebrow": "THE YINSH PLAYER",
      "historyTitle": "过去的棋局",
      "statLabels": [
        "对局",
        "胜场",
        "胜率"
      ]
    },
    "guide": {
      "chapters": [
        {
          "name": "布置圆环",
          "title": "先落下，五枚可能。",
          "copy": "白方先手，双方轮流在空交点放置一枚自己的圆环。各放完 5 枚后，由白方开始移动。",
          "note": "圆环是行动工具；实心棋子才用于组成五连。"
        },
        {
          "name": "移动与翻色",
          "title": "移的是环，留下的是子。",
          "copy": "在圆环原处留下己方棋子，再沿直线移动圆环。可以经过空位，但不能跨越任何圆环。",
          "note": "越过连续棋子后必须停在第一个空位，并翻转全部被越过的棋子。"
        },
        {
          "name": "五子取环",
          "title": "连成五子，收起一环。",
          "copy": "同色棋子在直线上连续 5 枚，即形成五连。移除这 5 枚棋子，再取走己方任意一枚圆环。",
          "note": "取环代表得分，也会减少下一回合的行动工具。"
        },
        {
          "name": "胜负与特例",
          "title": "第三枚，便是终点。",
          "copy": "先取走第 3 枚圆环的人立即获胜。长连选择连续五枚，交叉行逐条重新判断。",
          "note": "一步让双方同时成行时移动方先结算；棋子池耗尽按取环数判胜。"
        }
      ],
      "eyebrow": "THE YINSH HANDBOOK"
    }
  }
} satisfies Record<GameUIID, {room:Record<string,string>;profile:Record<string,string|string[]>;guide:{chapters:Record<string,string>[];eyebrow?:string}}>;
