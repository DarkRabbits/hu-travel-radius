import type { ShanghaiStation } from "./origins";

export const CITY_DATA_UPDATED_AT = "2026-08-19";

export interface RailReference {
  shanghaiStation: ShanghaiStation;
  destinationStation: string;
  trainMinutes: number;
  destinationTransferMinutes: number;
}

export type ShanghaiAirportCode = "PVG" | "SHA";

export interface FlightReference {
  airportCode: string;
  airportName: string;
  shanghaiAirport: ShanghaiAirportCode;
  airportBufferMinutes: number;
  destinationTransferMinutes: number;
  connectionMinutes: number;
}

export interface City {
  id: string;
  name: string;
  province: string;
  lng: number;
  lat: number;
  driveMinutes?: number;
  rail?: RailReference;
  flight?: FlightReference;
}

const rail = (
  destinationStation: string,
  trainMinutes: number,
  destinationTransferMinutes: number,
  shanghaiStation: ShanghaiStation = "上海虹桥站",
): RailReference => ({
  shanghaiStation,
  destinationStation,
  trainMinutes,
  destinationTransferMinutes,
});

export const CITIES: City[] = [
  { id: "kunshan", name: "昆山", province: "江苏", lng: 120.9807, lat: 31.3856, driveMinutes: 70, rail: rail("昆山南站", 18, 20) },
  { id: "taicang", name: "太仓", province: "江苏", lng: 121.1305, lat: 31.4577, driveMinutes: 75, rail: rail("太仓站", 28, 25) },
  { id: "suzhou", name: "苏州", province: "江苏", lng: 120.5853, lat: 31.2989, driveMinutes: 100, rail: rail("苏州站", 25, 20) },
  { id: "changshu", name: "常熟", province: "江苏", lng: 120.7525, lat: 31.6537, driveMinutes: 105, rail: rail("常熟站", 45, 25) },
  { id: "zhangjiagang", name: "张家港", province: "江苏", lng: 120.5434, lat: 31.865, driveMinutes: 135, rail: rail("张家港站", 55, 30) },
  { id: "wuxi", name: "无锡", province: "江苏", lng: 120.3119, lat: 31.4912, driveMinutes: 135, rail: rail("无锡站", 40, 20) },
  { id: "nantong", name: "南通", province: "江苏", lng: 120.8943, lat: 31.9802, driveMinutes: 150, rail: rail("南通西站", 70, 35) },
  { id: "changzhou", name: "常州", province: "江苏", lng: 119.9741, lat: 31.8112, driveMinutes: 165, rail: rail("常州站", 55, 20) },
  { id: "zhenjiang", name: "镇江", province: "江苏", lng: 119.4258, lat: 32.1878, driveMinutes: 205, rail: rail("镇江南站", 75, 25) },
  { id: "nanjing", name: "南京", province: "江苏", lng: 118.7969, lat: 32.0603, driveMinutes: 240, rail: rail("南京南站", 100, 30) },
  { id: "yangzhou", name: "扬州", province: "江苏", lng: 119.4127, lat: 32.3942, driveMinutes: 250, rail: rail("扬州东站", 105, 35) },
  { id: "taizhou-js", name: "泰州", province: "江苏", lng: 119.9152, lat: 32.4849, driveMinutes: 245, rail: rail("泰州站", 120, 30) },
  { id: "yancheng", name: "盐城", province: "江苏", lng: 120.1636, lat: 33.3474, driveMinutes: 250, rail: rail("盐城站", 110, 30) },
  { id: "huaian", name: "淮安", province: "江苏", lng: 119.0153, lat: 33.6104, driveMinutes: 300, rail: rail("淮安东站", 120, 35) },
  { id: "lianyungang", name: "连云港", province: "江苏", lng: 119.2216, lat: 34.5967, driveMinutes: 360, rail: rail("连云港站", 180, 30) },
  { id: "xuzhou", name: "徐州", province: "江苏", lng: 117.2841, lat: 34.2058, driveMinutes: 390, rail: rail("徐州东站", 150, 35) },
  { id: "suqian", name: "宿迁", province: "江苏", lng: 118.2752, lat: 33.963, driveMinutes: 350, rail: rail("宿迁站", 150, 35) },

  { id: "jiaxing", name: "嘉兴", province: "浙江", lng: 120.7555, lat: 30.7461, driveMinutes: 95, rail: rail("嘉兴南站", 28, 25) },
  { id: "tongxiang", name: "桐乡", province: "浙江", lng: 120.5651, lat: 30.6302, driveMinutes: 110, rail: rail("桐乡站", 35, 30) },
  { id: "huzhou", name: "湖州", province: "浙江", lng: 120.0868, lat: 30.8944, driveMinutes: 130, rail: rail("湖州站", 105, 25) },
  { id: "hangzhou", name: "杭州", province: "浙江", lng: 120.1551, lat: 30.2741, driveMinutes: 165, rail: rail("杭州东站", 45, 25) },
  { id: "shaoxing", name: "绍兴", province: "浙江", lng: 120.5821, lat: 30.0515, driveMinutes: 190, rail: rail("绍兴北站", 75, 30) },
  { id: "ningbo", name: "宁波", province: "浙江", lng: 121.5504, lat: 29.8746, driveMinutes: 190, rail: rail("宁波站", 110, 25) },
  { id: "zhoushan", name: "舟山", province: "浙江", lng: 122.2072, lat: 29.9853, driveMinutes: 270, rail: rail("宁波站（转公路）", 110, 120) },
  { id: "jinhua", name: "金华", province: "浙江", lng: 119.6474, lat: 29.0792, driveMinutes: 225, rail: rail("金华站", 100, 25) },
  { id: "taizhou-zj", name: "台州", province: "浙江", lng: 121.4208, lat: 28.6564, driveMinutes: 275, rail: rail("台州西站", 125, 35) },
  { id: "wenzhou", name: "温州", province: "浙江", lng: 120.6994, lat: 27.9949, driveMinutes: 330, rail: rail("温州南站", 160, 35) },
  { id: "quzhou", name: "衢州", province: "浙江", lng: 118.8595, lat: 28.9701, driveMinutes: 300, rail: rail("衢州站", 135, 25) },
  { id: "lishui", name: "丽水", province: "浙江", lng: 119.9229, lat: 28.4676, driveMinutes: 320, rail: rail("丽水站", 150, 30) },

  { id: "xuancheng", name: "宣城", province: "安徽", lng: 118.7588, lat: 30.9407, driveMinutes: 220, rail: rail("宣城站", 145, 25) },
  { id: "huangshan", name: "黄山", province: "安徽", lng: 118.3375, lat: 29.7147, driveMinutes: 330, rail: rail("黄山北站", 160, 45) },
  { id: "wuhu", name: "芜湖", province: "安徽", lng: 118.3765, lat: 31.3263, driveMinutes: 250, rail: rail("芜湖站", 150, 25) },
  { id: "maanshan", name: "马鞍山", province: "安徽", lng: 118.5079, lat: 31.6894, driveMinutes: 230, rail: rail("马鞍山东站", 135, 25) },
  { id: "hefei", name: "合肥", province: "安徽", lng: 117.2272, lat: 31.8206, driveMinutes: 300, rail: rail("合肥南站", 140, 30) },
  { id: "chizhou", name: "池州", province: "安徽", lng: 117.4914, lat: 30.6648, driveMinutes: 335, rail: rail("池州站", 175, 30) },
  { id: "tongling", name: "铜陵", province: "安徽", lng: 117.8121, lat: 30.9455, driveMinutes: 310, rail: rail("铜陵站", 165, 25) },
  { id: "chuzhou", name: "滁州", province: "安徽", lng: 118.3171, lat: 32.3018, driveMinutes: 270, rail: rail("滁州站", 125, 25) },
  { id: "bengbu", name: "蚌埠", province: "安徽", lng: 117.3893, lat: 32.9163, driveMinutes: 355, rail: rail("蚌埠南站", 150, 30) },
  { id: "anqing", name: "安庆", province: "安徽", lng: 117.0635, lat: 30.5429, driveMinutes: 380, rail: rail("安庆站", 200, 30) },
  { id: "luan", name: "六安", province: "安徽", lng: 116.5077, lat: 31.7529, driveMinutes: 355, rail: rail("六安站", 170, 30) },
  { id: "huaibei", name: "淮北", province: "安徽", lng: 116.7983, lat: 33.9558, driveMinutes: 420, rail: rail("淮北站", 210, 30) },

  { id: "shangrao", name: "上饶", province: "江西", lng: 117.9434, lat: 28.4549, driveMinutes: 345, rail: rail("上饶站", 150, 30) },
  { id: "jingdezhen", name: "景德镇", province: "江西", lng: 117.1784, lat: 29.2688, driveMinutes: 390, rail: rail("景德镇北站", 190, 35) },
  { id: "nanchang", name: "南昌", province: "江西", lng: 115.8579, lat: 28.682, driveMinutes: 430, rail: rail("南昌西站", 190, 30) },
  { id: "jiujiang", name: "九江", province: "江西", lng: 115.9928, lat: 29.712, driveMinutes: 435, rail: rail("九江站", 235, 25) },
  { id: "yingtan", name: "鹰潭", province: "江西", lng: 117.0692, lat: 28.2602, driveMinutes: 400, rail: rail("鹰潭北站", 180, 30) },
  { id: "wuyuan", name: "婺源", province: "江西", lng: 117.8619, lat: 29.248, driveMinutes: 365, rail: rail("婺源站", 180, 25) },
  { id: "fuzhou-jx", name: "抚州", province: "江西", lng: 116.3583, lat: 27.9492, driveMinutes: 480, rail: rail("抚州站", 220, 30) },

  { id: "fuzhou-fj", name: "福州", province: "福建", lng: 119.2965, lat: 26.0745, driveMinutes: 480, rail: rail("福州站", 240, 35) },
  { id: "xiamen", name: "厦门", province: "福建", lng: 118.0894, lat: 24.4798, driveMinutes: 600, rail: rail("厦门北站", 330, 40) },
  { id: "quanzhou", name: "泉州", province: "福建", lng: 118.6757, lat: 24.8741, driveMinutes: 570, rail: rail("泉州站", 300, 40) },
  { id: "ningde", name: "宁德", province: "福建", lng: 119.5477, lat: 26.6656, driveMinutes: 440, rail: rail("宁德站", 260, 30) },
  { id: "nanping", name: "南平", province: "福建", lng: 118.1785, lat: 26.6356, driveMinutes: 480, rail: rail("南平市站", 230, 35) },

  { id: "jinan", name: "济南", province: "山东", lng: 117.1201, lat: 36.6512, driveMinutes: 530, rail: rail("济南西站", 200, 35) },
  { id: "qingdao", name: "青岛", province: "山东", lng: 120.3826, lat: 36.0671, driveMinutes: 600, rail: rail("青岛站", 350, 30) },
  { id: "qufu", name: "曲阜", province: "山东", lng: 116.9865, lat: 35.5811, driveMinutes: 500, rail: rail("曲阜东站", 230, 35) },
  { id: "rizhao", name: "日照", province: "山东", lng: 119.5269, lat: 35.4164, driveMinutes: 520, rail: rail("日照西站", 330, 35) },
  { id: "linyi", name: "临沂", province: "山东", lng: 118.3564, lat: 35.1047, driveMinutes: 460, rail: rail("临沂北站", 300, 35) },
  { id: "zaozhuang", name: "枣庄", province: "山东", lng: 117.3237, lat: 34.8105, driveMinutes: 450, rail: rail("枣庄站", 210, 30) },
  { id: "yantai", name: "烟台", province: "山东", lng: 121.4479, lat: 37.4638, driveMinutes: 700, rail: rail("烟台南站", 430, 40) },
];

export const CITY_BY_ID = new Map(CITIES.map((city) => [city.id, city]));
