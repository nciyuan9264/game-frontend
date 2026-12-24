export type Color = 'red'|'orange'|'yellow'|'green'|'blue'|'purple'|'black'|'white'|'wild';
export const COLORS: Color[] = ['red','orange','yellow','green','blue','purple','black','white','wild'];
export const COLOR_INFO: Record<Color,{name:string,hex:string,symbol:string}> = {
  red:{name:'红色',hex:'#bd6258',symbol:'◆'}, orange:{name:'橙色',hex:'#cd8750',symbol:'✦'},
  yellow:{name:'黄色',hex:'#c9a44e',symbol:'●'}, green:{name:'绿色',hex:'#648d76',symbol:'▲'},
  blue:{name:'蓝色',hex:'#618caa',symbol:'■'}, purple:{name:'紫色',hex:'#96769b',symbol:'✚'},
  black:{name:'黑色',hex:'#535c5b',symbol:'✕'}, white:{name:'白色',hex:'#dfd9c4',symbol:'◇'},
  wild:{name:'万能机车',hex:'#b08a48',symbol:'★'}
};
export type City = {id:string,name:string,en:string,x:number,y:number,dx?:number,dy?:number};
export const CITIES: City[] = [
  {id:'VAN',name:'温哥华',en:'Vancouver',x:100,y:80,dy:-18},
  {id:'CAL',name:'卡尔加里',en:'Calgary',x:295,y:55,dy:-17},
  {id:'WIN',name:'温尼伯',en:'Winnipeg',x:542,y:72,dy:-17},
  {id:'SSM',name:'苏圣玛丽',en:'Sault Ste. Marie',x:765,y:117,dy:-19},
  {id:'MON',name:'蒙特利尔',en:'Montréal',x:942,y:100,dy:-18},
  {id:'BOS',name:'波士顿',en:'Boston',x:1040,y:171,dx:17,dy:3},
  {id:'SEA',name:'西雅图',en:'Seattle',x:107,y:150,dx:-21,dy:4},
  {id:'HEL',name:'海伦娜',en:'Helena',x:365,y:187,dy:-16},
  {id:'DUL',name:'德卢斯',en:'Duluth',x:646,y:187,dy:-18},
  {id:'TOR',name:'多伦多',en:'Toronto',x:846,y:212,dy:-17},
  {id:'POR',name:'波特兰',en:'Portland',x:76,y:235,dx:-20,dy:5},
  {id:'SLC',name:'盐湖城',en:'Salt Lake City',x:289,y:316,dy:-18},
  {id:'DEN',name:'丹佛',en:'Denver',x:455,y:343,dy:-18},
  {id:'OMA',name:'奥马哈',en:'Omaha',x:619,y:302,dy:-18},
  {id:'CHI',name:'芝加哥',en:'Chicago',x:747,y:292,dy:-19},
  {id:'PIT',name:'匹兹堡',en:'Pittsburgh',x:886,y:303,dy:-18},
  {id:'NYC',name:'纽约',en:'New York',x:998,y:262,dx:20,dy:5},
  {id:'SFO',name:'旧金山',en:'San Francisco',x:76,y:398,dx:-19,dy:5},
  {id:'LVE',name:'拉斯维加斯',en:'Las Vegas',x:215,y:431,dy:-20},
  {id:'LAX',name:'洛杉矶',en:'Los Angeles',x:115,y:515,dx:-6,dy:28},
  {id:'PHX',name:'凤凰城',en:'Phoenix',x:290,y:500,dy:28},
  {id:'SFE',name:'圣菲',en:'Santa Fe',x:421,y:466,dy:27},
  {id:'ELP',name:'埃尔帕索',en:'El Paso',x:433,y:580,dy:27},
  {id:'OKC',name:'俄克拉荷马城',en:'Oklahoma City',x:591,y:426,dx:-26,dy:6},
  {id:'KAN',name:'堪萨斯城',en:'Kansas City',x:644,y:363,dy:27},
  {id:'DAL',name:'达拉斯',en:'Dallas',x:607,y:530,dy:27},
  {id:'HOU',name:'休斯顿',en:'Houston',x:676,y:590,dy:27},
  {id:'LIT',name:'小石城',en:'Little Rock',x:738,y:463,dy:27},
  {id:'STL',name:'圣路易斯',en:'St. Louis',x:744,y:378,dy:27},
  {id:'NAS',name:'纳什维尔',en:'Nashville',x:847,y:422,dy:-18},
  {id:'ATL',name:'亚特兰大',en:'Atlanta',x:930,y:467,dy:28},
  {id:'RAL',name:'罗利',en:'Raleigh',x:1007,y:397,dx:17,dy:4},
  {id:'WAS',name:'华盛顿',en:'Washington',x:1031,y:321,dx:14,dy:4},
  {id:'CHA',name:'查尔斯顿',en:'Charleston',x:1038,y:483,dx:15,dy:5},
  {id:'NOR',name:'新奥尔良',en:'New Orleans',x:811,y:560,dy:28},
  {id:'MIA',name:'迈阿密',en:'Miami',x:1016,y:609,dx:23,dy:5}
];
export const CITY = Object.fromEntries(CITIES.map(c=>[c.id,c])) as Record<string,City>;
export type Route = {id:string,a:string,b:string,len:number,color:Color|'gray',pair?:string,bend:number,offset:number};
const ROUTE_ROWS: [string,string,number,string,number?][] = [
  ['VAN','SEA',1,'gray/gray',0], ['VAN','CAL',3,'gray',-10],
  ['SEA','CAL',4,'gray',10], ['SEA','HEL',6,'yellow',-8], ['SEA','POR',1,'gray/gray',0],
  ['POR','SFO',5,'green/purple',0], ['POR','SLC',6,'blue',10],
  ['SFO','SLC',5,'orange/white',0], ['SFO','LAX',3,'yellow/purple',0],
  ['LAX','LVE',2,'gray',-6], ['LAX','PHX',3,'gray',-5], ['LAX','ELP',6,'black',55],
  ['LVE','SLC',3,'orange',0], ['SLC','HEL',3,'purple',-4], ['SLC','DEN',3,'red/yellow',0],
  ['CAL','WIN',6,'white',-9], ['CAL','HEL',4,'gray',7],
  ['WIN','HEL',4,'blue',-3], ['WIN','DUL',4,'black',0], ['WIN','SSM',6,'gray',-9],
  ['HEL','DUL',6,'orange',-8], ['HEL','OMA',5,'red',-6], ['HEL','DEN',4,'green',0],
  ['DEN','OMA',4,'purple',-7], ['DEN','KAN',4,'black/orange',0], ['DEN','OKC',4,'red',0],
  ['DEN','SFE',2,'gray',0], ['PHX','DEN',5,'white',-10],
  ['PHX','SFE',3,'gray',0], ['PHX','ELP',3,'gray',0], ['SFE','ELP',2,'gray',0],
  ['SFE','OKC',3,'blue',0], ['ELP','OKC',5,'yellow',-13], ['ELP','DAL',4,'red',0],
  ['ELP','HOU',6,'green',28], ['DUL','SSM',3,'gray',0], ['DUL','TOR',6,'purple',-7],
  ['DUL','CHI',3,'red',0], ['DUL','OMA',2,'gray/gray',0], ['OMA','CHI',4,'blue',0],
  ['OMA','KAN',1,'gray/gray',0], ['KAN','STL',2,'blue/purple',0],
  ['KAN','OKC',2,'gray/gray',0], ['OKC','LIT',2,'gray',0], ['OKC','DAL',2,'gray/gray',0],
  ['DAL','LIT',2,'gray',0], ['DAL','HOU',1,'gray/gray',0], ['HOU','NOR',2,'gray',0],
  ['NOR','LIT',3,'green',0], ['LIT','STL',2,'gray',0], ['LIT','NAS',3,'white',0],
  ['NOR','ATL',4,'yellow/orange',0], ['NOR','MIA',6,'red',23],
  ['STL','NAS',2,'gray',0], ['STL','PIT',5,'green',-8], ['STL','CHI',2,'green/white',0],
  ['CHI','PIT',3,'black/orange',0], ['CHI','TOR',4,'white',0],
  ['SSM','TOR',2,'gray',0], ['SSM','MON',5,'black',-10], ['TOR','MON',3,'gray',0],
  ['TOR','PIT',2,'gray',0], ['MON','BOS',2,'gray/gray',0], ['MON','NYC',3,'blue',0],
  ['BOS','NYC',2,'yellow/red',0], ['PIT','NYC',2,'white/green',0],
  ['PIT','WAS',2,'gray',0], ['PIT','RAL',2,'gray',0], ['PIT','NAS',4,'yellow',0],
  ['NYC','WAS',2,'orange/black',0], ['WAS','RAL',2,'gray/gray',0],
  ['RAL','NAS',3,'black',0], ['RAL','ATL',2,'gray/gray',0], ['RAL','CHA',2,'gray',0],
  ['ATL','NAS',1,'gray',0], ['ATL','CHA',2,'gray',0],
  ['ATL','MIA',5,'blue',-6], ['CHA','MIA',4,'purple',0]
];
export const ROUTES: Route[] = ROUTE_ROWS.flatMap(([a,b,len,colors,bend=0])=>{
  const cs=colors.split('/');
  return cs.map((color,i)=>({id:`${a}-${b}-${i}`,a,b,len,color:color as Route['color'],
    pair:cs.length>1?`${a}-${b}`:undefined,bend,offset:cs.length>1?(i?6:-6):0}));
});
export const ROUTE = Object.fromEntries(ROUTES.map(r=>[r.id,r])) as Record<string,Route>;
export const ROUTE_POINTS = [0,1,2,4,7,10,15];
export type Ticket = {id:string,a:string,b:string,points:number};
const TICKET_ROWS: [string,string,number][] = [
  ['LAX','NYC',21],['DUL','HOU',8],['SSM','NAS',8],['NYC','ATL',6],['POR','NAS',17],
  ['VAN','MON',20],['DUL','ELP',10],['TOR','MIA',10],['POR','PHX',11],['DAL','NYC',11],
  ['CAL','SLC',7],['CAL','PHX',13],['LAX','MIA',20],['WIN','LIT',11],['SFO','ATL',17],
  ['KAN','HOU',5],['LAX','CHI',16],['DEN','PIT',11],['CHI','SFE',9],['VAN','SFE',13],
  ['BOS','MIA',12],['CHI','NOR',7],['MON','ATL',9],['SEA','NYC',22],['DEN','ELP',4],
  ['HEL','LAX',8],['WIN','HOU',12],['MON','NOR',13],['SSM','OKC',9],['SEA','LAX',9]
];
export const TICKETS: Ticket[] = TICKET_ROWS.map(([a,b,points])=>({id:`${a}-${b}`,a,b,points}));
export const PLAYER_COLORS = [
  {name:'松石绿',hex:'#246b65',light:'#e2ede6',symbol:'●'},
  {name:'落日金',hex:'#b78e3d',light:'#f3ead3',symbol:'◆'},
  {name:'赤陶红',hex:'#b76250',light:'#f4e1d8',symbol:'▲'},
  {name:'湖水蓝',hex:'#6488a3',light:'#e2eaf0',symbol:'■'},
  {name:'暮光紫',hex:'#917497',light:'#ece3ef',symbol:'✚'}
];
export const RULES_URL = 'https://cdn.svc.asmodee.net/staging-daysofwonder/uploads/2024/07/7201-T2R-Rules-EN-20240423_LOWRES.pdf';
