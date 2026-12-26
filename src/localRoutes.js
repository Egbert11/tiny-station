import { ROUTE_396 } from './routes396.js';

// Public station snapshots checked on 2026-12-20; English names are game translations.
const extraEnglish = {
  "地铁鱼珠站总站": "Yuzhu Metro Station Terminal",
  "茅岗路南": "Maogang Road South",
  "坑田": "Kengtian",
  "坑头": "Kengtou",
  "东苑小区": "Dongyuan Estate",
  "港湾市场（广医五院）": "Gangwan Market (Fifth Affiliated Hospital of Guangzhou Medical University)",
  "港湾路口": "Gangwan Road Junction",
  "大沙西": "Dasha West",
  "大沙东": "Dasha East",
  "丰乐路": "Fengle Road",
  "怡港花园": "Yigang Garden",
  "地铁裕丰围站": "Yufengwei Metro Station",

  "大观路北总站（大观湿地公园）": "Daguan Road North, Wetland Park Terminal",
  "力康路": "Likang Road",
  "力康路东": "Likang Road East",
  "地铁黄陂站（一一七中学）": "Metro Huangbei Station, No.117 School",
  "长安": "Changan",
  "黄旗山路南": "Huangqishan Road South",
  "黄旗山路": "Huangqishan Road",
  "布岭路口": "Buling Junction",
  "华沙村": "Huasha Village",
  "大观北路（广汕路口）": "Daguan North Road, Guangshan Junction",
  "江东村": "Jiangdong Village",
  "新丰路口①": "Xinfeng Junction, Stop 1",
  "永和大道中": "Yonghe Avenue Central",
  "永和隧道南": "Yonghe Tunnel South",
  "开源大道（岭南雅筑）": "Kaiyuan Avenue, Lingnan Yazhu",
  "开源大道（云信路口）": "Kaiyuan Avenue, Yunxin Junction",
  "萝岗村口": "Luogang Village Entrance",
  "创新公园": "Innovation Park",
  "生物研究院": "Biological Research Institute",
  "开源大道中": "Kaiyuan Avenue Central",
  "开泰大道（开源路口）": "Kaitai Avenue, Kaiyuan Junction",
  "开泰大道（东荟城）": "Kaitai Avenue, Donghuicheng",
  "开泰大道（瑞和路口）": "Kaitai Avenue, Ruihe Junction",
  "荔红二路": "Lihong Second Road",
  "萝岗香雪牌坊": "Luogang Xiangxue Archway",
  "黄埔区图书馆南门": "Huangpu Library South Gate",
  "香雪公寓（广州国际人才城）": "Xiangxue Apartments, International Talent City",
  "香雪八路南": "Xiangxue Eighth Road South",
  "香雪八路中": "Xiangxue Eighth Road Central",
  "元贝": "Yuanbei",
  "峻祥路（峻泰路路口）": "Junxiang Road, Juntai Junction",
  "峻福路南": "Junfu Road South",
  "科城山庄总站": "Kecheng Shanzhuang Terminal",
  "开萝大道（地铁香雪站）": "Kailuo Avenue, Metro Xiangxue Station",
  "长岭路": "Changling Road",
  "长平村总站": "Changping Village Terminal",
  "新庄村委": "Xinzhuang Village Committee",
  "新庄二路": "Xinzhuang Second Road",
  "永和开发区": "Yonghe Development Zone",
  "永和综合楼": "Yonghe Complex",
  "横迳广场": "Hengjing Square",
  "旺旺食品有限公司": "Want Want Foods Company",
  "永顺大道东": "Yongshun Avenue East",
  "顺龙厂": "Shunlong Factory",
  "永宁南A站": "Yongning South, Stop A",
  "新新大道中": "Xinxin Avenue Central",
  "永和总站（崇和花园）": "Yonghe Chonghe Garden Terminal",
  "永和（崇和花园）总站": "Yonghe Chonghe Garden Terminal",
  "永顺大道（新安路口）": "Yongshun Avenue, Xinan Junction",
  "永和总站（万科里享家）": "Yonghe Vanke Lixiangjia Terminal",
  "摇田河路中": "Yaotianhe Road Central",
  "新安路（摇田河大街口）": "Xinan Road, Yaotianhe Street Junction",
  "甘竹村": "Ganzhu Village",
  "来安四街": "Laian Fourth Street",
  "禾丰路（永和大道口）": "Hefeng Road, Yonghe Avenue Junction",
  "新丰路中（禾丰新村）": "Xinfeng Road Central, Hefeng New Village",
  "新丰路（布岭村）": "Xinfeng Road, Buling Village",
  "联和总站（惠联路）①": "Lianhe Huilian Road Terminal, Stop 1",
  "天鹿小区": "Tianlu Community",
  "联和路口": "Lianhe Junction",
  "甘竹村口": "Ganzhu Village Entrance",
  "布岭路": "Buling Road",
  "布岭路（新业路口）": "Buling Road, Xinye Junction",
  "天鹅谷总站": "Swan Valley Terminal",
  "天鹅中路（龙眼寨）": "Tiane Central Road, Longyanzhai",
  "天鹅谷（鹅山经济社）": "Swan Valley, Eshan Community",
  "八哥村": "Bage Village",
  "黄麻路": "Huangma Road",
  "黄麻村经济合作社": "Huangma Village Cooperative",
  "长岭国家登山健身步道入口（坳背路口）": "Changling National Hiking Trail Entrance, Aobei Junction",
  "沙挞路口": "Shata Junction",
  "黄麻村口（黄麻社区居民委员会）": "Huangma Village Entrance, Community Committee",
  "长平路口": "Changping Junction",
  "广医三院黄埔院区西门": "GMU Third Hospital Huangpu Campus West Gate",
  "广医三院黄埔院区南门": "GMU Third Hospital Huangpu Campus South Gate",
  "黄埔区萝岗福利院": "Huangpu Luogang Welfare Home",
  "萝岭路（永顺大道口）": "Luoling Road, Yongshun Avenue Junction"
};
export const LOCAL_ROUTES = [
  {
    "routeNo": "333",
    "directions": {
      "1": {
        "name": "去程",
        "stations": [
          "大观路北总站（大观湿地公园）",
          "力康路",
          "力康路东",
          "地铁黄陂站（一一七中学）",
          "长安",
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
          "黄旗山路南",
          "黄旗山路",
          "布岭路口",
          "永和贤江公交总站"
        ]
      },
      "2": {
        "name": "返程",
        "stations": [
          "永和贤江公交总站",
          "布岭路口",
          "黄旗山路",
          "黄旗山路南",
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
          "长安",
          "地铁黄陂站（一一七中学）",
          "华沙村",
          "华沙村",
          "力康路东",
          "大观北路（广汕路口）",
          "大观路北总站（大观湿地公园）"
        ]
      }
    },
    "sources": {
      "1": "https://www.modiauto.com.cn/cx/bus_81120.html",
      "2": "https://www.modiauto.com.cn/cx/bus_25024.html"
    }
  },
  {
    "routeNo": "327A",
    "directions": {
      "1": {
        "name": "去程",
        "stations": [
          "永和贤江公交总站",
          "布岭路口",
          "黄旗山路",
          "黄旗山路南",
          "长岭路（山景城）",
          "贤江西",
          "贤江公园",
          "贤江",
          "江东村",
          "新丰路口①",
          "永和大道中",
          "永和隧道南",
          "开源大道（岭南雅筑）",
          "开源大道（云信路口）",
          "萝岗村口",
          "创新公园",
          "生物研究院",
          "开源大道中",
          "开泰大道（开源路口）",
          "开泰大道（东荟城）",
          "开泰大道（瑞和路口）",
          "荔红二路",
          "萝岗香雪牌坊",
          "黄埔区图书馆南门",
          "香雪公寓（广州国际人才城）",
          "香雪八路南",
          "香雪八路中",
          "元贝",
          "峻祥路（峻泰路路口）",
          "峻福路南",
          "科城山庄总站"
        ]
      },
      "2": {
        "name": "返程",
        "stations": [
          "科城山庄总站",
          "峻福路南",
          "峻祥路（峻泰路路口）",
          "元贝",
          "香雪八路中",
          "香雪八路南",
          "香雪公寓（广州国际人才城）",
          "开萝大道（地铁香雪站）",
          "黄埔区图书馆南门",
          "萝岗香雪牌坊",
          "荔红二路",
          "开泰大道（瑞和路口）",
          "开泰大道（东荟城）",
          "开源大道中",
          "生物研究院",
          "创新公园",
          "萝岗村口",
          "开源大道（云信路口）",
          "开源大道（岭南雅筑）",
          "永和隧道南",
          "永和大道中",
          "新丰路口②",
          "江东村",
          "贤江",
          "贤江公园",
          "贤江西",
          "长岭路",
          "黄旗山路南",
          "黄旗山路",
          "布岭路口",
          "永和贤江公交总站"
        ]
      }
    },
    "sources": {
      "1": "https://www.modiauto.com.cn/cx/bus_23316.html",
      "2": "https://www.modiauto.com.cn/cx/bus_59094.html"
    }
  },
  {
    "routeNo": "446",
    "directions": {
      "1": {
        "name": "去程",
        "stations": [
          "长平村总站",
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
          "江东村",
          "新丰路口①",
          "新庄村委",
          "新庄二路",
          "永和开发区",
          "永和综合楼",
          "横迳广场",
          "旺旺食品有限公司",
          "永顺大道东",
          "顺龙厂",
          "永宁南A站",
          "新新大道中",
          "永和总站（崇和花园）"
        ]
      },
      "2": {
        "name": "返程",
        "stations": [
          "永和（崇和花园）总站",
          "新新大道中",
          "永宁南A站",
          "顺龙厂",
          "永顺大道东",
          "旺旺食品有限公司",
          "横迳广场",
          "永和综合楼",
          "永和开发区",
          "新庄二路",
          "新庄村委",
          "永顺大道（新安路口）",
          "新丰路口②",
          "江东村",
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
          "长平村总站"
        ]
      }
    },
    "sources": {
      "1": "https://www.modiauto.com.cn/cx/bus_11753.html",
      "2": "https://www.modiauto.com.cn/cx/bus_65039.html"
    }
  },
  {
    "routeNo": "夜60",
    "directions": {
      "1": {
        "name": "去程",
        "stations": [
          "永和总站（万科里享家）",
          "摇田河路中",
          "新安路（摇田河大街口）",
          "甘竹村",
          "来安四街",
          "禾丰路（永和大道口）",
          "新丰路中（禾丰新村）",
          "新丰路（布岭村）",
          "新丰路口②",
          "江东村",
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
          "长安",
          "地铁黄陂站（一一七中学）",
          "联和总站（惠联路）①"
        ]
      },
      "2": {
        "name": "返程",
        "stations": [
          "联和总站（惠联路）①",
          "天鹿小区",
          "联和路口",
          "华沙村",
          "地铁黄陂站（一一七中学）",
          "长安",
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
          "江东村",
          "新丰路口②",
          "新丰路（布岭村）",
          "新丰路中（禾丰新村）",
          "禾丰路（永和大道口）",
          "来安四街",
          "甘竹村",
          "甘竹村口",
          "布岭路",
          "布岭路（新业路口）",
          "永和总站（万科里享家）"
        ]
      }
    },
    "sources": {
      "1": "https://www.modiauto.com.cn/cx/bus_30976.html",
      "2": "https://www.modiauto.com.cn/cx/bus_15459.html"
    }
  },
  {
    "routeNo": "328",
    "loopLabel": "天鹅谷 ↻ 长岭居小学",
    "loop": true,
    "directions": {
      "1": {
        "name": "环线",
        "stations": [
          "天鹅谷总站",
          "天鹅中路（龙眼寨）",
          "天鹅谷（鹅山经济社）",
          "八哥村",
          "黄麻路",
          "黄麻村经济合作社",
          "长岭国家登山健身步道入口（坳背路口）",
          "沙挞路口",
          "黄麻村口（黄麻社区居民委员会）",
          "长龙村西",
          "长龙村",
          "长平路口",
          "地铁长平站",
          "广医三院黄埔院区西门",
          "广医三院黄埔院区南门",
          "黄埔区萝岗福利院",
          "萝岭路（永顺大道口）",
          "羌洞",
          "长岭居小学（岭南林语）",
          "长岭居小学（岭南林语）",
          "羌洞",
          "地铁长平站",
          "长平路口",
          "长龙村",
          "长龙村西",
          "黄麻村口（黄麻社区居民委员会）",
          "沙挞路口",
          "长岭国家登山健身步道入口（坳背路口）",
          "黄麻村经济合作社",
          "黄麻路",
          "八哥村",
          "天鹅谷（鹅山经济社）",
          "天鹅中路（龙眼寨）",
          "天鹅谷总站"
        ]
      }
    },
    "sources": {
      "1": "https://www.modiauto.com.cn/cx/bus_39035.html"
    },
    "adjustmentSource": "https://jtj.gz.gov.cn/zwgg/ywgg/ggjt/gjxldzgg/content/post_10972091.html"
  },
  {
    "routeNo": "329",
    "loopLabel": "地铁鱼珠站 ↻ 地铁裕丰围站",
    "loop": true,
    "directions": {
      "1": {
        "name": "环线",
        "stations": [
          "地铁鱼珠站总站",
          "茅岗路南",
          "坑田",
          "坑头",
          "东苑小区",
          "港湾市场（广医五院）",
          "港湾路口",
          "大沙西",
          "大沙东",
          "丰乐路",
          "怡港花园",
          "地铁裕丰围站",
          "怡港花园",
          "丰乐路",
          "大沙东",
          "大沙西",
          "港湾路口",
          "港湾市场（广医五院）",
          "东苑小区",
          "坑头",
          "坑田",
          "茅岗路南",
          "地铁鱼珠站总站"
        ]
      }
    },
    "sources": {
      "1": "https://ctwiki.top/index.php?title=329"
    },
    "scheduleSource": "https://chelaile.net.cn/routes/guangzhou/329"
  }
].map(route => ({ ...route, stationEN: { ...ROUTE_396.stationEN, ...extraEnglish } }));

// Game-only geometry: independent ordered positions also preserve repeated stop names.
export function createLocalGeo(route, origin) {
  const ky = 6378137 * Math.PI / 180, kx = ky * Math.cos(origin[1] * Math.PI / 180);
  const seed = [...route.routeNo].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const routes = {};
  for (const dir of Object.keys(route.directions)) {
    const names = route.directions[dir].stations;
    const coordinates = names.map((_, i) => {
      if (route.loop) {
        const angle = i / (names.length - 1) * Math.PI * 2, radius = 1600;
        return [origin[0] + Math.sin(angle) * radius / kx, origin[1] - (1 - Math.cos(angle)) * radius / ky];
      }
      const t = Number(dir) === 1 ? i : names.length - 1 - i;
      return [origin[0] + Math.sin(t * (.18 + seed % 5 * .025)) * (700 + seed % 7 * 100) / kx, origin[1] - t * (350 + seed % 4 * 35) / ky];
    });
    routes[dir] = { schematic: true, source: route.sources[dir], coordinates,
      edges: coordinates.slice(1).map(() => [1, null, `${route.routeNo} 路游戏示意道路`]),
      stations: coordinates.map(p => ({ p, schematic: true, member: false, note: '按公开站序设置的游戏停靠位，非真实坐标' })) };
  }
  return { origin, routes };
}
