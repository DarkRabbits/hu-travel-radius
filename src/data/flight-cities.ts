import type { City, FlightReference, ShanghaiAirportCode } from "./cities";

export const FLIGHT_DATA_UPDATED_AT = "2026-08-19";

interface FlightOptions {
  shanghaiAirport?: ShanghaiAirportCode;
  airportBufferMinutes?: number;
  connectionMinutes?: number;
}

function flight(
  id: string,
  name: string,
  country: string,
  lng: number,
  lat: number,
  airportCode: string,
  airportName: string,
  destinationTransferMinutes: number,
  options: FlightOptions = {},
): City {
  const reference: FlightReference = {
    airportCode,
    airportName,
    shanghaiAirport: options.shanghaiAirport ?? "PVG",
    airportBufferMinutes: options.airportBufferMinutes ?? 120,
    destinationTransferMinutes,
    connectionMinutes: options.connectionMinutes ?? 0,
  };

  return {
    id: `flight-${id}`,
    name,
    province: country,
    lng,
    lat,
    flight: reference,
  };
}

export const FLIGHT_CITIES: City[] = [
  flight("beijing", "北京", "中国", 116.4074, 39.9042, "PEK", "北京首都国际机场", 55, { shanghaiAirport: "SHA", airportBufferMinutes: 90 }),
  flight("guangzhou", "广州", "中国", 113.2644, 23.1291, "CAN", "广州白云国际机场", 55, { shanghaiAirport: "SHA", airportBufferMinutes: 90 }),
  flight("shenzhen", "深圳", "中国", 114.0579, 22.5431, "SZX", "深圳宝安国际机场", 50, { shanghaiAirport: "SHA", airportBufferMinutes: 90 }),
  flight("chengdu", "成都", "中国", 104.0665, 30.5728, "TFU", "成都天府国际机场", 70, { airportBufferMinutes: 90 }),
  flight("chongqing", "重庆", "中国", 106.5516, 29.563, "CKG", "重庆江北国际机场", 45, { shanghaiAirport: "SHA", airportBufferMinutes: 90 }),
  flight("xian", "西安", "中国", 108.9398, 34.3416, "XIY", "西安咸阳国际机场", 55, { shanghaiAirport: "SHA", airportBufferMinutes: 90 }),
  flight("kunming", "昆明", "中国", 102.8329, 24.8801, "KMG", "昆明长水国际机场", 50, { airportBufferMinutes: 90 }),
  flight("sanya", "三亚", "中国", 109.5119, 18.2528, "SYX", "三亚凤凰国际机场", 35, { airportBufferMinutes: 90 }),
  flight("harbin", "哈尔滨", "中国", 126.6424, 45.756, "HRB", "哈尔滨太平国际机场", 50, { airportBufferMinutes: 90 }),
  flight("urumqi", "乌鲁木齐", "中国", 87.6168, 43.8256, "URC", "乌鲁木齐天山国际机场", 55, { airportBufferMinutes: 90 }),
  flight("hong-kong", "香港", "中国香港", 114.1694, 22.3193, "HKG", "香港国际机场", 45, { shanghaiAirport: "SHA" }),
  flight("macau", "澳门", "中国澳门", 113.5439, 22.1987, "MFM", "澳门国际机场", 30),

  flight("tokyo", "东京", "日本", 139.6917, 35.6895, "HND", "东京羽田机场", 40, { shanghaiAirport: "SHA" }),
  flight("osaka", "大阪", "日本", 135.5023, 34.6937, "KIX", "关西国际机场", 55),
  flight("fukuoka", "福冈", "日本", 130.4017, 33.5904, "FUK", "福冈机场", 25),
  flight("sapporo", "札幌", "日本", 141.3545, 43.0618, "CTS", "新千岁机场", 65),
  flight("seoul", "首尔", "韩国", 126.978, 37.5665, "GMP", "首尔金浦机场", 35, { shanghaiAirport: "SHA" }),
  flight("busan", "釜山", "韩国", 129.0756, 35.1796, "PUS", "金海国际机场", 40),
  flight("taipei", "台北", "中国台湾", 121.5654, 25.033, "TSA", "台北松山机场", 30, { shanghaiAirport: "SHA" }),

  flight("singapore", "新加坡", "新加坡", 103.8198, 1.3521, "SIN", "新加坡樟宜机场", 40),
  flight("bangkok", "曼谷", "泰国", 100.5018, 13.7563, "BKK", "素万那普机场", 50),
  flight("chiang-mai", "清迈", "泰国", 98.9853, 18.7883, "CNX", "清迈国际机场", 25, { connectionMinutes: 120 }),
  flight("kuala-lumpur", "吉隆坡", "马来西亚", 101.6869, 3.139, "KUL", "吉隆坡国际机场", 55),
  flight("ho-chi-minh-city", "胡志明市", "越南", 106.6297, 10.8231, "SGN", "新山一国际机场", 35),
  flight("hanoi", "河内", "越南", 105.8342, 21.0278, "HAN", "内排国际机场", 45),
  flight("manila", "马尼拉", "菲律宾", 120.9842, 14.5995, "MNL", "尼诺伊·阿基诺国际机场", 45),
  flight("bali", "巴厘岛", "印度尼西亚", 115.1889, -8.4095, "DPS", "伍拉·赖国际机场", 45),
  flight("jakarta", "雅加达", "印度尼西亚", 106.8456, -6.2088, "CGK", "苏加诺－哈达国际机场", 60),
  flight("phnom-penh", "金边", "柬埔寨", 104.9282, 11.5564, "PNH", "金边国际机场", 35),

  flight("delhi", "德里", "印度", 77.1025, 28.7041, "DEL", "英迪拉·甘地国际机场", 55),
  flight("mumbai", "孟买", "印度", 72.8777, 19.076, "BOM", "贾特拉帕蒂·希瓦吉国际机场", 55),
  flight("colombo", "科伦坡", "斯里兰卡", 79.8612, 6.9271, "CMB", "班达拉奈克国际机场", 55, { connectionMinutes: 120 }),
  flight("male", "马累", "马尔代夫", 73.5093, 4.1755, "MLE", "维拉纳国际机场", 35, { connectionMinutes: 120 }),

  flight("dubai", "迪拜", "阿联酋", 55.2708, 25.2048, "DXB", "迪拜国际机场", 35),
  flight("doha", "多哈", "卡塔尔", 51.531, 25.2854, "DOH", "哈马德国际机场", 30),
  flight("istanbul", "伊斯坦布尔", "土耳其", 28.9784, 41.0082, "IST", "伊斯坦布尔机场", 60),
  flight("riyadh", "利雅得", "沙特阿拉伯", 46.6753, 24.7136, "RUH", "哈立德国王国际机场", 45, { connectionMinutes: 120 }),

  flight("london", "伦敦", "英国", -0.1276, 51.5072, "LHR", "伦敦希思罗机场", 60),
  flight("paris", "巴黎", "法国", 2.3522, 48.8566, "CDG", "巴黎戴高乐机场", 60),
  flight("amsterdam", "阿姆斯特丹", "荷兰", 4.9041, 52.3676, "AMS", "阿姆斯特丹史基浦机场", 35),
  flight("frankfurt", "法兰克福", "德国", 8.6821, 50.1109, "FRA", "法兰克福机场", 30),
  flight("rome", "罗马", "意大利", 12.4964, 41.9028, "FCO", "罗马菲乌米奇诺机场", 50),
  flight("madrid", "马德里", "西班牙", -3.7038, 40.4168, "MAD", "马德里巴拉哈斯机场", 35, { connectionMinutes: 120 }),
  flight("zurich", "苏黎世", "瑞士", 8.5417, 47.3769, "ZRH", "苏黎世机场", 25),
  flight("helsinki", "赫尔辛基", "芬兰", 24.9384, 60.1699, "HEL", "赫尔辛基万塔机场", 35),
  flight("athens", "雅典", "希腊", 23.7275, 37.9838, "ATH", "雅典国际机场", 45, { connectionMinutes: 120 }),

  flight("cairo", "开罗", "埃及", 31.2357, 30.0444, "CAI", "开罗国际机场", 45, { connectionMinutes: 120 }),
  flight("addis-ababa", "亚的斯亚贝巴", "埃塞俄比亚", 38.7578, 8.9806, "ADD", "博莱国际机场", 30),
  flight("nairobi", "内罗毕", "肯尼亚", 36.8219, -1.2921, "NBO", "乔莫·肯雅塔国际机场", 45, { connectionMinutes: 120 }),
  flight("cape-town", "开普敦", "南非", 18.4241, -33.9249, "CPT", "开普敦国际机场", 35, { connectionMinutes: 180 }),
  flight("casablanca", "卡萨布兰卡", "摩洛哥", -7.5898, 33.5731, "CMN", "穆罕默德五世国际机场", 45, { connectionMinutes: 180 }),

  flight("sydney", "悉尼", "澳大利亚", 151.2093, -33.8688, "SYD", "悉尼金斯福德·史密斯机场", 35),
  flight("melbourne", "墨尔本", "澳大利亚", 144.9631, -37.8136, "MEL", "墨尔本机场", 45),
  flight("brisbane", "布里斯班", "澳大利亚", 153.0251, -27.4698, "BNE", "布里斯班机场", 35, { connectionMinutes: 120 }),
  flight("auckland", "奥克兰", "新西兰", 174.7633, -36.8485, "AKL", "奥克兰国际机场", 40),

  flight("vancouver", "温哥华", "加拿大", -123.1207, 49.2827, "YVR", "温哥华国际机场", 35),
  flight("san-francisco", "旧金山", "美国", -122.4194, 37.7749, "SFO", "旧金山国际机场", 40),
  flight("los-angeles", "洛杉矶", "美国", -118.2437, 34.0522, "LAX", "洛杉矶国际机场", 55),
  flight("seattle", "西雅图", "美国", -122.3321, 47.6062, "SEA", "西雅图－塔科马国际机场", 40),
  flight("new-york", "纽约", "美国", -74.006, 40.7128, "JFK", "纽约肯尼迪国际机场", 60),
  flight("toronto", "多伦多", "加拿大", -79.3832, 43.6532, "YYZ", "多伦多皮尔逊国际机场", 50),
  flight("honolulu", "檀香山", "美国", -157.8583, 21.3069, "HNL", "丹尼尔·井上国际机场", 30, { connectionMinutes: 120 }),
  flight("mexico-city", "墨西哥城", "墨西哥", -99.1332, 19.4326, "MEX", "墨西哥城国际机场", 45, { connectionMinutes: 180 }),

  flight("sao-paulo", "圣保罗", "巴西", -46.6333, -23.5505, "GRU", "圣保罗瓜鲁柳斯国际机场", 60, { connectionMinutes: 240 }),
  flight("buenos-aires", "布宜诺斯艾利斯", "阿根廷", -58.3816, -34.6037, "EZE", "埃塞萨国际机场", 55, { connectionMinutes: 300 }),
  flight("lima", "利马", "秘鲁", -77.0428, -12.0464, "LIM", "豪尔赫·查韦斯国际机场", 45, { connectionMinutes: 240 }),
  flight("santiago", "圣地亚哥", "智利", -70.6693, -33.4489, "SCL", "阿图罗·梅里诺·贝尼特斯机场", 45, { connectionMinutes: 300 }),
];
