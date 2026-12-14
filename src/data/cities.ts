export type VehicleKind = 'metro' | 'bus';

export interface StationNode {
  name: string;
  pinyin: string;
  en: string;
  emoji: string;
  fact: string;
  environment?: 'underground' | 'elevated' | 'street';
}

export interface TransitLine {
  id: string;
  cityId: string;
  code: string;
  name: string;
  kind: VehicleKind;
  color: string;
  textColor?: string;
  stations: readonly StationNode[];
}

export interface SpecialVehicle {
  name: string;
  en: string;
  emoji: string;
  color: string;
  accentColor: string;
  speedBoost: number;
}

export interface CityInfo {
  id: 'shenzhen' | 'guangzhou' | 'beijing' | 'shanghai' | 'hongkong' | 'chengdu';
  name: string;
  en: string;
  emoji: string;
  badgeColor: string;
  supportsCantonese: boolean;
  skylineTheme: 'coastal' | 'canton' | 'imperial' | 'bund' | 'harbour' | 'bamboo';
  specialVehicle: SpecialVehicle;
  lines: readonly TransitLine[];
}

export const CITIES: readonly CityInfo[] = [
  {
    id: 'shenzhen',
    name: '深圳',
    en: 'Shenzhen',
    emoji: '🏙️',
    badgeColor: '#00A651',
    supportsCantonese: true,
    skylineTheme: 'coastal',
    specialVehicle: {
      name: '深圳未来空铁号',
      en: 'Shenzhen Sky Express',
      emoji: '🛸',
      color: '#7c3aed',
      accentColor: '#38bdf8',
      speedBoost: 1.35,
    },
    lines: [
      {
        id: 'sz-1',
        cityId: 'shenzhen',
        code: '1号线',
        name: '1号线 罗宝线',
        kind: 'metro',
        color: '#00A651',
        stations: [
          { name: '罗湖', pinyin: 'luó hú', en: 'Luohu', emoji: '🚆', fact: '罗湖口岸过关就可以去香港啦！' },
          { name: '大剧院', pinyin: 'dà jù yuàn', en: 'Grand Theater', emoji: '🎭', fact: '这里可以看到地王大厦和金色音乐厅。' },
          { name: '会展中心', pinyin: 'huì zhǎn zhōng xīn', en: 'Convention & Exhibition Center', emoji: '🏛️', fact: '1号线和4号线的大换乘站！' },
          { name: '车公庙', pinyin: 'chē gōng miào', en: 'Chegongmiao', emoji: '🔄', fact: '深圳超大的四线换乘枢纽站！' },
          { name: '世界之窗', pinyin: 'shì jiè zhī chuāng', en: 'Window of the World', emoji: '🗼', fact: '高架出站就能看到小埃菲尔铁塔！', environment: 'elevated' },
          { name: '宝安中心', pinyin: 'bǎo ān zhōng xīn', en: 'Bao’an Center', emoji: '🎡', fact: '附近有湾区之光大摩天轮！' },
          { name: '机场东', pinyin: 'jī chǎng dōng', en: 'Airport East', emoji: '✈️', fact: '高架站台可以看到天上的大飞机！', environment: 'elevated' },
        ],
      },
      {
        id: 'sz-4',
        cityId: 'shenzhen',
        code: '4号线',
        name: '4号线 龙华线',
        kind: 'metro',
        color: '#D9232E',
        stations: [
          { name: '福田口岸', pinyin: 'fú tián kǒu àn', en: 'Futian Checkpoint', emoji: '🌉', fact: '走过双层天桥就能去香港落马洲！' },
          { name: '会展中心', pinyin: 'huì zhǎn zhōng xīn', en: 'Convention & Exhibition Center', emoji: '🏛️', fact: '在这里可以换乘绿色的1号线！' },
          { name: '市民中心', pinyin: 'shì mín zhōng xīn', en: 'Civic Center', emoji: '🦅', fact: '屋顶像一只展翅飞翔的大鹏鸟！' },
          { name: '深圳北站', pinyin: 'shēn zhèn běi zhàn', en: 'Shenzhen North Station', emoji: '🚄', fact: '可以坐复兴号高铁去全国各地！', environment: 'elevated' },
          { name: '龙华', pinyin: 'lóng huá', en: 'Longhua', emoji: '🛍️', fact: '高架上的热闹商业街站！', environment: 'elevated' },
        ],
      },
      {
        id: 'sz-11',
        cityId: 'shenzhen',
        code: '11号线',
        name: '11号线 机场快线',
        kind: 'metro',
        color: '#6E2C91',
        stations: [
          { name: '岗厦北', pinyin: 'gǎng xià běi', en: 'Gangxia North', emoji: '✨', fact: '有超漂亮的“深圳之眼”大天窗！' },
          { name: '车公庙', pinyin: 'chē gōng miào', en: 'Chegongmiao', emoji: '🔄', fact: '紫色的机场快线从这里飞驰出发！' },
          { name: '后海', pinyin: 'hòu hǎi', en: 'Houhai', emoji: '🐚', fact: '旁边就是春茧体育馆和深圳湾！' },
          { name: '前海湾', pinyin: 'qián hǎi wān', en: 'Qianhaiwan', emoji: '⛵', fact: '开出地下就是蔚蓝海边！', environment: 'elevated' },
          { name: '机场', pinyin: 'jī chǎng', en: 'Airport', emoji: '🛫', fact: '直接走进宝安国际机场航站楼！' },
        ],
      },
      {
        id: 'sz-bus',
        cityId: 'shenzhen',
        code: '观光红巴',
        name: '红胖子观光巴士',
        kind: 'bus',
        color: '#E11D48',
        stations: [
          { name: '世界之窗', pinyin: 'shì jiè zhī chuāng', en: 'Window of the World', emoji: '🗼', fact: '坐上红色双层巴士看风景啦！', environment: 'street' },
          { name: '红树林', pinyin: 'hóng shù lín', en: 'Mangrove Park', emoji: '🕊️', fact: '深圳湾海边有很多飞翔的白鹭！', environment: 'street' },
          { name: '莲花山公园', pinyin: 'lián huā shān', en: 'Lianhuashan Park', emoji: '🪁', fact: '大草坪上大家都在放风筝！', environment: 'street' },
          { name: '市民中心', pinyin: 'shì mín zhōng xīn', en: 'Civic Center', emoji: '🦅', fact: '晚上这里有闪闪发光的灯光秀！', environment: 'street' },
          { name: '东门老街', pinyin: 'dōng mén lǎo jiē', en: 'Dongmen', emoji: '🏮', fact: '有好吃的小吃和老街钟楼！', environment: 'street' },
        ],
      },
    ],
  },
  {
    id: 'guangzhou',
    name: '广州',
    en: 'Guangzhou',
    emoji: '🗼',
    badgeColor: '#EA7600',
    supportsCantonese: true,
    skylineTheme: 'canton',
    specialVehicle: {
      name: '广州花城无人小火车',
      en: 'Canton Flower APM',
      emoji: '🚝',
      color: '#0284c7',
      accentColor: '#facc15',
      speedBoost: 1.3,
    },
    lines: [
      {
        id: 'gz-1',
        cityId: 'guangzhou',
        code: '1号线',
        name: '广州 1号线',
        kind: 'metro',
        color: '#F5C400',
        textColor: '#0f172a',
        stations: [
          { name: '西塱', pinyin: 'xī lǎng', en: 'Xilang', emoji: '🚉', fact: '地面站台能看见阳光下的黄色列车！', environment: 'elevated' },
          { name: '陈家祠', pinyin: 'chén jiā cí', en: 'Chen Clan Academy', emoji: '🏯', fact: '岭南传统雕花屋顶非常精美！' },
          { name: '公园前', pinyin: 'gōng yuán qián', en: 'Gongyuanqian', emoji: '🌳', fact: '一边上车、另一边下车的神奇站台！' },
          { name: '东山口', pinyin: 'dōng shān kǒu', en: 'Dongshankou', emoji: '🧱', fact: '有很多红砖小洋房的安静街区！' },
          { name: '体育西路', pinyin: 'tǐ yù xī lù', en: 'Tiyu Xilu', emoji: '🔄', fact: '广州最热闹的换乘大站，换乘3号线！' },
          { name: '广州东站', pinyin: 'guǎng zhōu dōng zhàn', en: 'Guangzhou East Station', emoji: '🚄', fact: '可以坐动车去深圳和香港！' },
        ],
      },
      {
        id: 'gz-3',
        cityId: 'guangzhou',
        code: '3号线',
        name: '广州 3号线',
        kind: 'metro',
        color: '#EA7600',
        stations: [
          { name: '番禺广场', pinyin: 'pān yú guǎng chǎng', en: 'Panyu Square', emoji: '⛲', fact: '橙色3号线从南边出发啦！' },
          { name: '汉溪长隆', pinyin: 'hàn xī cháng lóng', en: 'Hanxi Changlong', emoji: '🦒', fact: '出站就到野生动物世界和马戏团！' },
          { name: '广州塔', pinyin: 'guǎng zhōu tǎ', en: 'Canton Tower', emoji: '🗼', fact: '抬头看高高的“小蛮腰”广州塔！' },
          { name: '珠江新城', pinyin: 'zhū jiāng xīn chéng', en: 'Zhujiang New Town', emoji: '🏙️', fact: '珠江边高楼林立的中心区！' },
          { name: '体育西路', pinyin: 'tǐ yù xī lù', en: 'Tiyu Xilu', emoji: '🔄', fact: '这里可以换乘亮黄色的1号线！' },
          { name: '机场南', pinyin: 'jī chǎng nán', en: 'Airport South', emoji: '✈️', fact: '到广州白云机场准备飞上蓝天！' },
        ],
      },
      {
        id: 'gz-apm',
        cityId: 'guangzhou',
        code: 'APM线',
        name: 'APM 无人驾驶线',
        kind: 'metro',
        color: '#00A9E0',
        stations: [
          { name: '广州塔', pinyin: 'guǎng zhōu tǎ', en: 'Canton Tower', emoji: '🗼', fact: '没有司机叔叔、全自动开的蓝色小地铁！' },
          { name: '海心沙', pinyin: 'hǎi xīn shā', en: 'Haixinsha', emoji: '🚢', fact: '就在珠江江心小岛的地下！' },
          { name: '大剧院', pinyin: 'dà jù yuàn', en: 'Guangzhou Opera House', emoji: '🎶', fact: '像两块鹅卵石一样的音乐殿堂！' },
          { name: '林和西', pinyin: 'lín hé xī', en: 'Linhexi', emoji: '🏢', fact: '蓝色APM线的北边终点站！' },
        ],
      },
      {
        id: 'gz-bus',
        cityId: 'guangzhou',
        code: '双层红巴',
        name: '广州旅游观光1线',
        kind: 'bus',
        color: '#EC4899',
        stations: [
          { name: '广州塔', pinyin: 'guǎng zhōu tǎ', en: 'Canton Tower', emoji: '🗼', fact: '坐双层敞篷巴士沿珠江兜风！', environment: 'street' },
          { name: '珠江泳场', pinyin: 'zhū jiāng yǒng chǎng', en: 'Zhujiang Swimming', emoji: '🏊', fact: '穿过江边绿树成荫的小路！', environment: 'street' },
          { name: '北京路', pinyin: 'běi jīng lù', en: 'Beijing Road', emoji: '🏮', fact: '脚下踩着千年古道玻璃地砖！', environment: 'street' },
          { name: '沙面岛', pinyin: 'shā miàn dǎo', en: 'Shamian Island', emoji: '🏛️', fact: '江边彩色欧式小房子真好看！', environment: 'street' },
        ],
      },
    ],
  },
  {
    id: 'beijing',
    name: '北京',
    en: 'Beijing',
    emoji: '🏯',
    badgeColor: '#C8102E',
    supportsCantonese: false,
    skylineTheme: 'imperial',
    specialVehicle: {
      name: '北京复古叮当电车',
      en: 'Beijing Vintage Tram',
      emoji: '🚋',
      color: '#b91c1c',
      accentColor: '#fbbf24',
      speedBoost: 1.25,
    },
    lines: [
      {
        id: 'bj-1',
        cityId: 'beijing',
        code: '1号线',
        name: '北京 1号线',
        kind: 'metro',
        color: '#C8102E',
        stations: [
          { name: '军事博物馆', pinyin: 'jūn shì bó wù guǎn', en: 'Military Museum', emoji: '🚁', fact: '馆里停着真飞机和火车头！' },
          { name: '复兴门', pinyin: 'fù xīng mén', en: 'Fuxingmen', emoji: '🔄', fact: '北京最早的换乘站，可以换2号线！' },
          { name: '西单', pinyin: 'xī dān', en: 'Xidan', emoji: '🛍️', fact: '长安街西边超热闹的地方！' },
          { name: '天安门西', pinyin: 'tiān ān mén xī', en: 'Tiananmen West', emoji: '🎶', fact: '旁边就是水滴形的国家大剧院！' },
          { name: '天安门东', pinyin: 'tiān ān mén dōng', en: 'Tiananmen East', emoji: '🏮', fact: '走出站就是红墙黄瓦的天安门广场！' },
          { name: '王府井', pinyin: 'wáng fǔ jǐng', en: 'Wangfujing', emoji: '🍡', fact: '可以吃冰糖葫芦的热闹步行街！' },
          { name: '国贸', pinyin: 'guó mào', en: 'Guomao', emoji: '🏙️', fact: '能看见全北京最高的大楼中国尊！' },
        ],
      },
      {
        id: 'bj-2',
        cityId: 'beijing',
        code: '2号线',
        name: '北京 2号线环线',
        kind: 'metro',
        color: '#005BAC',
        stations: [
          { name: '复兴门', pinyin: 'fù xīng mén', en: 'Fuxingmen', emoji: '🔄', fact: '在这里换乘大红色的1号线！' },
          { name: '西直门', pinyin: 'xī zhí mén', en: 'Xizhimen', emoji: '🐼', fact: '走几步就是北京动物园看大熊猫！' },
          { name: '鼓楼大街', pinyin: 'gǔ lóu dà jiē', en: 'Gulou Dajie', emoji: '🥁', fact: '古老的钟楼和鼓楼就在旁边！' },
          { name: '雍和宫', pinyin: 'yōng hé gōng', en: 'Yonghegong', emoji: '🛕', fact: '红墙金顶的美丽古建筑！' },
          { name: '朝阳门', pinyin: 'cháo yáng mén', en: 'Chaoyangmen', emoji: '🚌', fact: '出站就可以坐101路有轨大辫子电车！' },
          { name: '前门', pinyin: 'qián mén', en: 'Qianmen', emoji: '🚊', fact: '地面上还有叮当响的老电车！' },
        ],
      },
      {
        id: 'bj-bus',
        cityId: 'beijing',
        code: '101电车',
        name: '101路无轨电车',
        kind: 'bus',
        color: '#0EA5E9',
        stations: [
          { name: '动物园', pinyin: 'dòng wù yuán', en: 'Beijing Zoo', emoji: '🐼', fact: '长着两条“大辫子”的无轨电车出发！', environment: 'street' },
          { name: '北海公园', pinyin: 'běi hǎi gōng yuán', en: 'Beihai Park', emoji: '⛵', fact: '湖面上白塔倒映在水里真漂亮！', environment: 'street' },
          { name: '故宫', pinyin: 'gù gōng', en: 'Forbidden City', emoji: '🏯', fact: '穿过红墙大角楼和护城河！', environment: 'street' },
          { name: '朝阳门', pinyin: 'cháo yáng mén', en: 'Chaoyangmen', emoji: '🔄', fact: '在这里可以换乘蓝色的2号线！', environment: 'street' },
        ],
      },
    ],
  },
  {
    id: 'shanghai',
    name: '上海',
    en: 'Shanghai',
    emoji: '🌃',
    badgeColor: '#8CC63F',
    supportsCantonese: false,
    skylineTheme: 'bund',
    specialVehicle: {
      name: '上海超高速磁悬浮',
      en: 'Shanghai Maglev',
      emoji: '🚄',
      color: '#0284c7',
      accentColor: '#e2e8f0',
      speedBoost: 1.5,
    },
    lines: [
      {
        id: 'sh-2',
        cityId: 'shanghai',
        code: '2号线',
        name: '上海 2号线',
        kind: 'metro',
        color: '#8CC63F',
        textColor: '#0f172a',
        stations: [
          { name: '虹桥火车站', pinyin: 'hóng qiáo huǒ chē zhàn', en: 'Hongqiao Railway Station', emoji: '🚄', fact: '超大交通枢纽，能换乘10号线和飞机！' },
          { name: '静安寺', pinyin: 'jìng ān sì', en: 'Jing’an Temple', emoji: '✨', fact: '都市中心金光闪闪的古寺庙！' },
          { name: '人民广场', pinyin: 'rén mín guǎng chǎng', en: 'People’s Square', emoji: '🕊️', fact: '广场上有很多白鸽和上海博物馆！' },
          { name: '南京东路', pinyin: 'nán jīng dōng lù', en: 'East Nanjing Road', emoji: '🛍️', fact: '走过去就是黄浦江外滩看万国建筑！' },
          { name: '陆家嘴', pinyin: 'lù jiā zuǐ', en: 'Lujiazui', emoji: '🚀', fact: '大大的“东方明珠”电视塔就在头顶！' },
          { name: '浦东机场', pinyin: 'pǔ dōng jī chǎng', en: 'Pudong Airport', emoji: '✈️', fact: '还可以坐超快磁悬浮列车！' },
        ],
      },
      {
        id: 'sh-10',
        cityId: 'shanghai',
        code: '10号线',
        name: '上海 10号线',
        kind: 'metro',
        color: '#C5A3D0',
        textColor: '#0f172a',
        stations: [
          { name: '虹桥火车站', pinyin: 'hóng qiáo huǒ chē zhàn', en: 'Hongqiao Railway Station', emoji: '🚄', fact: '换乘绿色2号线的好地方！' },
          { name: '新天地', pinyin: 'xīn tiān dì', en: 'Xintiandi', emoji: '🧱', fact: '上海经典的石库门老房子！' },
          { name: '豫园', pinyin: 'yù yuán', en: 'Yuyuan Garden', emoji: '🏮', fact: '九曲桥边的小笼包香喷喷！' },
          { name: '南京东路', pinyin: 'nán jīng dōng lù', en: 'East Nanjing Road', emoji: '🛍️', fact: '和2号线在这里相会！' },
        ],
      },
      {
        id: 'sh-bus',
        cityId: 'shanghai',
        code: '观光1线',
        name: '上海都市观光巴士',
        kind: 'bus',
        color: '#F97316',
        stations: [
          { name: '人民广场', pinyin: 'rén mín guǎng chǎng', en: 'People’s Square', emoji: '🕊️', fact: '橙色双层观光巴士准点发车！', environment: 'street' },
          { name: '外滩', pinyin: 'wài tān', en: 'The Bund', emoji: '🚢', fact: '黄浦江上大轮船鸣着汽笛开过！', environment: 'street' },
          { name: '城隍庙', pinyin: 'chéng huáng miào', en: 'City God Temple', emoji: '🥟', fact: '看漂亮的飞檐翘角吃生煎包！', environment: 'street' },
          { name: '东方明珠', pinyin: 'dōng fāng míng zhū', en: 'Oriental Pearl', emoji: '🔮', fact: '穿过江底隧道仰望东方明珠！', environment: 'street' },
        ],
      },
    ],
  },
  {
    id: 'hongkong',
    name: '香港',
    en: 'Hong Kong',
    emoji: '⛴️',
    badgeColor: '#0075C2',
    supportsCantonese: true,
    skylineTheme: 'harbour',
    specialVehicle: {
      name: '百年绿色叮叮电车',
      en: 'HK Heritage Tram',
      emoji: '🚋',
      color: '#15803d',
      accentColor: '#fde047',
      speedBoost: 1.25,
    },
    lines: [
      {
        id: 'hk-isl',
        cityId: 'hongkong',
        code: '港岛线',
        name: '港铁 港岛线',
        kind: 'metro',
        color: '#0075C2',
        stations: [
          { name: '坚尼地城', pinyin: 'jiān ní dì chéng', en: 'Kennedy Town', emoji: '🌊', fact: '海边夕阳超级美的起点站！' },
          { name: '中环', pinyin: 'zhōng huán', en: 'Central', emoji: '🎡', fact: '旁边有中环海滨摩天轮和天星码头！' },
          { name: '金钟', pinyin: 'jīn zhōng', en: 'Admiralty', emoji: '🔄', fact: '超级地下换乘大枢纽！' },
          { name: '铜锣湾', pinyin: 'tóng luó wān', en: 'Causeway Bay', emoji: '🛍️', fact: '维多利亚公园旁边热闹的街区！' },
          { name: '柴湾', pinyin: 'chái wān', en: 'Chai Wan', emoji: '⛰️', fact: '列车会开到地面高架晒太阳！', environment: 'elevated' },
        ],
      },
      {
        id: 'hk-twl',
        cityId: 'hongkong',
        code: '荃湾线',
        name: '港铁 荃湾线',
        kind: 'metro',
        color: '#E2231A',
        stations: [
          { name: '中环', pinyin: 'zhōng huán', en: 'Central', emoji: '🎡', fact: '从港岛穿过维多利亚港海底去九龙！' },
          { name: '金钟', pinyin: 'jīn zhōng', en: 'Admiralty', emoji: '🔄', fact: '红色荃湾线与蓝色港岛线并排进站！' },
          { name: '尖沙咀', pinyin: 'jiān shā zuǐ', en: 'Tsim Sha Tsui', emoji: '🌟', fact: '出站就是星光大道和香港太空馆！' },
          { name: '旺角', pinyin: 'wàng jiǎo', en: 'Mong Kok', emoji: '🐠', fact: '有著名的金鱼街和双层巴士！' },
          { name: '美孚', pinyin: 'měi fú', en: 'Mei Foo', emoji: '🌉', fact: '跨过长长天桥与公园！', environment: 'elevated' },
        ],
      },
      {
        id: 'hk-bus',
        cityId: 'hongkong',
        code: '叮叮车',
        name: '百年双层叮叮电车',
        kind: 'bus',
        color: '#15803D',
        stations: [
          { name: '中环码头', pinyin: 'zhōng huán mǎ tóu', en: 'Central Pier', emoji: '⛴️', fact: '绿白相间的老电车“叮叮”响着出发！', environment: 'street' },
          { name: '金钟太古', pinyin: 'jīn zhōng', en: 'Admiralty', emoji: '🌳', fact: '坐在二层看满街双层巴士并排走！', environment: 'street' },
          { name: '湾仔', pinyin: 'wān zǎi', en: 'Wan Chai', emoji: '🍜', fact: '热闹的港式茶餐厅菠萝包香气扑鼻！', environment: 'street' },
          { name: '铜锣湾', pinyin: 'tóng luó wān', en: 'Causeway Bay', emoji: '🚋', fact: '在铁轨上慢慢开进闹市！', environment: 'street' },
        ],
      },
    ],
  },
  {
    id: 'chengdu',
    name: '成都',
    en: 'Chengdu',
    emoji: '🐼',
    badgeColor: '#D946EF',
    supportsCantonese: false,
    skylineTheme: 'bamboo',
    specialVehicle: {
      name: '成都大熊猫主题专列',
      en: 'Chengdu Panda Express',
      emoji: '🐼',
      color: '#16a34a',
      accentColor: '#ffffff',
      speedBoost: 1.3,
    },
    lines: [
      {
        id: 'cd-3',
        cityId: 'chengdu',
        code: '3号线',
        name: '成都 3号线 熊猫线',
        kind: 'metro',
        color: '#D946EF',
        stations: [
          { name: '熊猫大道', pinyin: 'xióng māo dà dào', en: 'Panda Avenue', emoji: '🐼', fact: '站台墙上画满胖嘟嘟的大熊猫！' },
          { name: '动物园', pinyin: 'dòng wù yuán', en: 'Chengdu Zoo', emoji: '🦁', fact: '成都小朋友周末最爱的动物园站！' },
          { name: '春熙路', pinyin: 'chūn xī lù', en: 'Chunxi Road', emoji: '🧸', fact: '抬头就能看见趴在楼顶的大熊猫！' },
          { name: '省体育馆', pinyin: 'shěng tǐ yù guǎn', en: 'Sichuan Gymnasium', emoji: '🔄', fact: '可以换乘深蓝色的1号线！' },
          { name: '武侯祠', pinyin: 'wǔ hóu cí', en: 'Wuhou Shrine', emoji: '🎋', fact: '红墙竹影旁边就是锦里古街！' },
        ],
      },
      {
        id: 'cd-1',
        cityId: 'chengdu',
        code: '1号线',
        name: '成都 1号线',
        kind: 'metro',
        color: '#1E3A8A',
        stations: [
          { name: '文殊院', pinyin: 'wén shū yuàn', en: 'Wenshu Monastery', emoji: '🏮', fact: '红墙外面有甜甜的糖油果子！' },
          { name: '天府广场', pinyin: 'tiān fǔ guǎng chǎng', en: 'Tianfu Square', emoji: '☀️', fact: '太极鱼形状的成都市中心！' },
          { name: '省体育馆', pinyin: 'shěng tǐ yù guǎn', en: 'Sichuan Gymnasium', emoji: '🔄', fact: '可以换乘粉色的3号线熊猫线！' },
          { name: '世纪城', pinyin: 'shì jì chéng', en: 'Century City', emoji: '🦋', fact: '高新区闪闪发光的现代站！' },
        ],
      },
      {
        id: 'cd-bus',
        cityId: 'chengdu',
        code: '熊猫快线',
        name: '熊猫基地直通巴士',
        kind: 'bus',
        color: '#10B981',
        stations: [
          { name: '春熙路', pinyin: 'chūn xī lù', en: 'Chunxi Road', emoji: '🧸', fact: '熊猫涂装大巴出发看大熊猫咯！', environment: 'street' },
          { name: '宽窄巷子', pinyin: 'kuān zhǎi xiàng zi', en: 'Kuanzhai Alley', emoji: '🍵', fact: '青砖老院子里大家喝着盖碗茶！', environment: 'street' },
          { name: '熊猫基地', pinyin: 'xióng māo jī dì', en: 'Panda Base', emoji: '🎋', fact: '满园绿竹林里全在啃竹子的大熊猫！', environment: 'street' },
        ],
      },
    ],
  },
] as const;

export function getCityById(cityId: string): CityInfo {
  return CITIES.find((c) => c.id === cityId) ?? CITIES[0];
}

export function getLineById(city: CityInfo, lineId: string): TransitLine {
  return city.lines.find((l) => l.id === lineId) ?? city.lines[0];
}

export function findTransferLinesAtStation(city: CityInfo, currentLineId: string, stationName: string): TransitLine[] {
  return city.lines.filter(
    (line) => line.id !== currentLineId && line.stations.some((st) => st.name === stationName),
  );
}

export function getCityUniqueStationNames(city: CityInfo): string[] {
  const seen = new Set<string>();
  for (const line of city.lines) {
    for (const st of line.stations) {
      seen.add(st.name);
    }
  }
  return Array.from(seen);
}

export function getUnlockThresholdForCity(city: CityInfo): number {
  return Math.min(5, getCityUniqueStationNames(city).length);
}
