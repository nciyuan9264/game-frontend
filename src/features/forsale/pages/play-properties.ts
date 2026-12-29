import table0 from './play-assets/table/houses-0.webp';
import table1 from './play-assets/table/houses-1.webp';
import table2 from './play-assets/table/houses-2.webp';
import table3 from './play-assets/table/houses-3.webp';
import table4 from './play-assets/table/houses-4.webp';

export const PLAY_PROPERTIES = [
  { value: 1, name: '林边棚屋', caption: '一扇窗，也装得下理想' },
  { value: 2, name: '河畔小屋', caption: '河边的小确幸' },
  { value: 3, name: '露营木屋', caption: '把星光留在三角屋檐下' },
  { value: 4, name: '车轮小屋', caption: '家，可以停在喜欢的地方' },
  { value: 5, name: '林间树屋', caption: '住进树梢上的小小世界' },
  { value: 6, name: '旧街砖房', caption: '老街的灯，总为你留着' },
  { value: 7, name: '花园村舍', caption: '花香藏在院子里' },
  { value: 8, name: '山麓农舍', caption: '收下山脚的一院晚风' },
  { value: 9, name: '湖畔木宅', caption: '推开门，就是一片湖光' },
  { value: 10, name: '双拼小院', caption: '两扇门，一整个好生活' },
  { value: 11, name: '街角小楼', caption: '转过街角，就是你的家' },
  { value: 12, name: '海风小筑', caption: '让海风替你拉开窗帘' },
  { value: 13, name: '林地别院', caption: '把四季，慢慢住成风景' },
  { value: 14, name: '青瓦庭院', caption: '一方庭院，一盏归家的灯' },
  { value: 15, name: '阳光排屋', caption: '一整排窗，盛满城市的光' },
  { value: 16, name: '坡地洋房', caption: '错落的露台，不一样的视野' },
  { value: 17, name: '玻璃花房', caption: '住在光与绿意的中间' },
  { value: 18, name: '湖景宅邸', caption: '把湖面的第一缕光收藏' },
  { value: 19, name: '露台别墅', caption: '把夏天留在家' },
  { value: 20, name: '云阶公寓', caption: '一层风景，再上一层' },
  { value: 21, name: '都会公馆', caption: '城市里的好位置' },
  { value: 22, name: '海湾豪宅', caption: '海岸线，成了你的院墙' },
  { value: 23, name: '松林山庄', caption: '壁炉亮起，整座山都安静了' },
  { value: 24, name: '空中阁楼', caption: '在城市之上，留一座花园' },
  { value: 25, name: '白鹭庄园', caption: '对称的长廊，盛大的日常' },
  { value: 26, name: '翡翠别宫', caption: '把一抹翡翠，筑成宫邸' },
  { value: 27, name: '日光庄园', caption: '把日光收入囊中' },
  { value: 28, name: '玫瑰城堡', caption: '让玫瑰爬满你的城堡' },
  { value: 29, name: '皇家行宫', caption: '从此，归家也有仪式感' },
  { value: 30, name: '星冠宫殿', caption: '这一夜，星冠为你加冕' },
];
const sheets = [table1, table2, table3, table4];
const originals: Record<number,number> = {2:0,7:1,19:2,21:3,27:4,24:5};
const ranks = [[1,3,4,5,6,8],[9,10,11,12,13,14],[15,16,17,18,20,22],[23,25,26,28,29,30]];
export function playProperty(value: number) { return PLAY_PROPERTIES[value - 1] ?? { value, name: '房产', caption: '房产数字表示等级' }; }
export function propertyArtwork(value: number) {
  const group = ranks.findIndex(values=>values.includes(value));
  const shiftY = ({5:-.04,21:-.03,24:-.06,28:-.025,30:-.02} as Record<number,number>)[value] || 0;
  const trimBottom = ({1:.05,2:.035,19:.06,23:.04,26:.025} as Record<number,number>)[value] || 0;
  return {url:value in originals?table0:sheets[Math.max(0,group)],cols:3,rows:2,slot:value in originals?originals[value]:Math.max(0,ranks[Math.max(0,group)].indexOf(value)),shiftY,trimBottom};
}
