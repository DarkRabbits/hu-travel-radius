export type ShanghaiStation = "上海虹桥站" | "上海站" | "上海南站";

export interface ShanghaiOrigin {
  id: string;
  name: string;
  area: string;
  address: string;
  lng: number;
  lat: number;
  driveOffsetMinutes: number;
  stationMinutes: Record<ShanghaiStation, number>;
}

export const SHANGHAI_ORIGINS: ShanghaiOrigin[] = [
  {
    id: "peoples-square",
    name: "人民广场",
    area: "黄浦区",
    address: "人民大道与西藏中路附近",
    lng: 121.4737,
    lat: 31.2304,
    driveOffsetMinutes: 0,
    stationMinutes: { 上海虹桥站: 45, 上海站: 25, 上海南站: 40 },
  },
  {
    id: "jingan-temple",
    name: "静安寺",
    area: "静安区",
    address: "南京西路与华山路附近",
    lng: 121.4452,
    lat: 31.2231,
    driveOffsetMinutes: 0,
    stationMinutes: { 上海虹桥站: 40, 上海站: 20, 上海南站: 38 },
  },
  {
    id: "xujiahui",
    name: "徐家汇",
    area: "徐汇区",
    address: "肇嘉浜路与华山路附近",
    lng: 121.4375,
    lat: 31.1953,
    driveOffsetMinutes: -5,
    stationMinutes: { 上海虹桥站: 30, 上海站: 35, 上海南站: 25 },
  },
  {
    id: "lujiazui",
    name: "陆家嘴",
    area: "浦东新区",
    address: "世纪大道与陆家嘴环路附近",
    lng: 121.4997,
    lat: 31.2397,
    driveOffsetMinutes: 15,
    stationMinutes: { 上海虹桥站: 55, 上海站: 30, 上海南站: 48 },
  },
  {
    id: "hongqiao-hub",
    name: "虹桥枢纽",
    area: "闵行区",
    address: "上海虹桥站到达层",
    lng: 121.327,
    lat: 31.2006,
    driveOffsetMinutes: -15,
    stationMinutes: { 上海虹桥站: 8, 上海站: 50, 上海南站: 35 },
  },
  {
    id: "wujiaochang",
    name: "五角场",
    area: "杨浦区",
    address: "邯郸路与四平路附近",
    lng: 121.5144,
    lat: 31.3005,
    driveOffsetMinutes: 10,
    stationMinutes: { 上海虹桥站: 60, 上海站: 35, 上海南站: 55 },
  },
  {
    id: "xinzhuang",
    name: "莘庄",
    area: "闵行区",
    address: "莘庄地铁站附近",
    lng: 121.385,
    lat: 31.111,
    driveOffsetMinutes: -5,
    stationMinutes: { 上海虹桥站: 32, 上海站: 50, 上海南站: 25 },
  },
  {
    id: "shanghai-disney",
    name: "上海迪士尼",
    area: "浦东新区",
    address: "申迪西路附近",
    lng: 121.6673,
    lat: 31.1434,
    driveOffsetMinutes: 25,
    stationMinutes: { 上海虹桥站: 65, 上海站: 60, 上海南站: 55 },
  },
];

export const DEFAULT_ORIGIN = SHANGHAI_ORIGINS[0];
