export const ROUTE_396 = {
  "routeNo": "396",
  "directions": {
    "1": {
      "name": "去程",
      "stations": [
        "永和贤江公交总站",
        "新丰路口②",
        "贤江",
        "贤江公园",
        "贤江西",
        "长岭路（山景城）",
        "岭头东",
        "市干部健康管理中心",
        "岭头",
        "岭头新村",
        "长岭居小学（岭南林语）",
        "羌洞",
        "地铁长平站",
        "长龙村",
        "长龙村西",
        "广汕路（黄麻村口）",
        "班岭村口",
        "班岭村",
        "黄埔军校小学",
        "广汕路（科景路口）",
        "开创大道（广汕路口）",
        "地铁金峰站（保利林语山庄）",
        "科翔路",
        "科翔路（尖塔山路口）",
        "科翔路（香山路口）",
        "科珠路北",
        "广东软件园",
        "彩频路",
        "科学城彩频路总站"
      ]
    },
    "2": {
      "name": "返程",
      "stations": [
        "科学城彩频路总站",
        "玉树新村口",
        "广东软件园",
        "科珠路北",
        "科翔路（香山路口）",
        "科翔路（尖塔山路口）",
        "科翔路",
        "地铁金峰站（保利林语山庄）",
        "开创大道（广汕路口）②",
        "广汕路（科景路口）",
        "班岭村",
        "班岭村口",
        "广汕路（黄麻村口）",
        "长龙村西",
        "长龙村",
        "地铁长平站",
        "羌洞",
        "长岭居小学（岭南林语）",
        "岭头新村",
        "岭头",
        "市干部健康管理中心",
        "岭头东",
        "长岭路（山景城）",
        "贤江西",
        "贤江公园",
        "贤江",
        "新丰路口②",
        "永和贤江公交总站"
      ]
    }
  },
  "stationEN": {
    "永和贤江公交总站": "Yonghe Xianjiang Bus Terminal",
    "新丰路口②": "Xinfeng Junction",
    "贤江": "Xianjiang",
    "贤江公园": "Xianjiang Park",
    "贤江西": "Xianjiang West",
    "长岭路（山景城）": "Changling Road, Shanjing City",
    "岭头东": "Lingtou East",
    "市干部健康管理中心": "Municipal Cadre Health Management Center",
    "岭头": "Lingtou",
    "岭头新村": "Lingtou New Village",
    "长岭居小学（岭南林语）": "Changlingju Primary School, Lingnan Linyu",
    "羌洞": "Qiangdong",
    "地铁长平站": "Metro Changping Station",
    "长龙村": "Changlong Village",
    "长龙村西": "Changlong Village West",
    "广汕路（黄麻村口）": "Guangshan Road, Huangma Junction",
    "班岭村口": "Banling Village Junction",
    "班岭村": "Banling Village",
    "黄埔军校小学": "Huangpu Military Academy Primary School",
    "广汕路（科景路口）": "Guangshan Road, Kejing Junction",
    "开创大道（广汕路口）": "Kaichuang Avenue, Guangshan Junction",
    "地铁金峰站（保利林语山庄）": "Metro Jinfeng Station, Poly Linyu Shanzhuang",
    "科翔路": "Kexiang Road",
    "科翔路（尖塔山路口）": "Kexiang Road, Jiantashan Junction",
    "科翔路（香山路口）": "Kexiang Road, Xiangshan Junction",
    "科珠路北": "Kezhu Road North",
    "广东软件园": "Guangdong Software Park",
    "彩频路": "Caipin Road",
    "科学城彩频路总站": "Science City Caipin Road Terminal",
    "玉树新村口": "Yushu New Village Entrance",
    "开创大道（广汕路口）②": "Kaichuang Avenue, Guangshan Junction, Stop 2"
  }
};
// Use local game metres encoded through the existing projection adapter.
// These coordinates must never be displayed as geographic positions.
export function create396Geo(origin) {
  const ky = 6378137 * Math.PI / 180;
  const kx = ky * Math.cos(origin[1] * Math.PI / 180);
  const points = ROUTE_396.directions[1].stations.map((name, i) => {
    const x = Math.sin(i * .23) * 1000;
    return [origin[0] + x / kx, origin[1] - i * 420 / ky];
  });
  const byName = Object.fromEntries(ROUTE_396.directions[1].stations.map((name, i) => [name, points[i]]));
  byName['玉树新村口'] = points[27];
  byName['开创大道（广汕路口）②'] = points[20];
  const routes = {};
  for (const dir of [1, 2]) {
    const coordinates = ROUTE_396.directions[dir].stations.map(name => byName[name]);
    routes[dir] = { schematic: true,
      source: dir === 1 ? 'https://m.modiauto.com.cn/cx/bus_693.html' : 'https://www.modiauto.com.cn/cx/bus_69938.html',
      coordinates, edges: coordinates.slice(1).map(() => [1, null, '396 路游戏示意道路']),
      stations: coordinates.map(p => ({ p, schematic: true, member: false, note: '按公开站序设置的游戏停靠位，非真实坐标' })) };
  }
  return { origin, routes };
}
