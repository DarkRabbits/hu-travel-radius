# 沪的周边游

从上海出发，按交通方式和包含往返的总行程时长，查看真正来得及去的城市。

当前 MVP 包含：

- 可填写上海地址、地标或经纬度，并收藏为本机常用出发点。
- 自驾、高铁/动车参考和飞机参考三种交通方式。
- 自驾/高铁支持 6～72 小时，飞机支持 6～168 小时；最低停留可设为 1～6 小时。
- 60 个长三角及华东周边候选城市，以及 67 个全球航空目的城市。
- 全球缩小时使用可旋转的正射 3D 地球，保留 177 个国家和地区边界及 4,596 个全球一级行政区（州/省）数据单元；放大后继续显示华东 7 省市、77 个地级行政区划。
- 支持拖动旋转地球、不会把地图拖出画布的区域地理平移、双指移动、捏合缩放、键盘操作，以及区域/全球视野切换。
- 地图标记、城市列表和分段时间账单联动。
- 高德 JS API 与驾车路线接口的可选接入。
- 无任何 API Key 时可直接运行的参考数据降级。
- 桌面端、平板和手机端响应式布局。

## 本地运行

要求 Node.js 20.9 或更高版本。

```bash
npm install
npm run dev
```

打开 <http://localhost:3000>。

## 地图与路线配置

复制环境变量模板：

```bash
cp .env.example .env.local
```

可按需填写：

```dotenv
NEXT_PUBLIC_AMAP_JS_KEY=
AMAP_WEB_SERVICE_KEY=
AMAP_SECURITY_JS_CODE=
```

- `NEXT_PUBLIC_AMAP_JS_KEY`：配置后国内自驾/高铁模式使用高德 JS API 底图；飞机模式始终使用内置全球行政区划图。
- `AMAP_WEB_SERVICE_KEY`：用于解析自由填写的上海地址，以及为近程候选城市请求去程、返程路线耗时。未配置时仍可选内置地点、已收藏地点或直接粘贴上海市内经纬度。
- `AMAP_SECURITY_JS_CODE`：只保存在服务端，由 `/_AMapService/*` 代理附加到高德请求中。

不要把真实密钥提交到 Git，也不要写入 `NEXT_PUBLIC_` 前缀的安全密钥变量。

全球国界来自 [Natural Earth 110m](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/)；全球州/省界来自 [Natural Earth 10m Admin-1](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/)，构建时压缩为本地 TopoJSON；华东地级行政区划由 [`cn-atlas`](https://github.com/BarbarossaWang/cn-atlas) 2023 版数据裁剪而成。全部边界仅用于范围浏览与视觉参考，不作为法定边界依据。修改数据源后可运行 `npm run generate:map-data` 重新生成地图数据。

## 数据口径

```text
目的地停留时间 = 总行程时长 - 去程门到门时间 - 返程门到门时间
```

- 自驾：道路耗时之外，每程增加不少于 15 分钟或道路耗时 10% 的缓冲。
- 高铁：包含上海市内到站、提前到站 40 分钟、列车运行、目的地接驳和完整返程。
- 高铁数据是带更新时间的参考值，不包含当日车次、票价和余票。
- 飞机：包含上海市内到机场、值机安检候机、飞行段、中转预留、目的地接驳和完整返程。
- 飞行段由球面距离与参考巡航速度估算，不代表具体航班；不包含实时航班、票价、签证或入境要求。
- 城市详情会展示每一段时间、数据类型、假设和最终核验入口。

区域城市参考数据位于 `src/data/cities.ts`，全球航空目的城市位于 `src/data/flight-cities.ts`，当前版本日期为 2026-08-19。公开部署前应按项目的数据维护流程重新核验。

## 检查命令

```bash
npm run lint
npm run test:run
npm run build
npm run test:e2e
```

## 主要目录

```text
app/                         页面、样式和服务端路由
src/components/              地图、筛选、列表和详情组件
src/data/                    上海起点、区域城市、航空城市与行政区划数据
scripts/generate-east-china-atlas.mjs  生成全球与华东行政区划数据
src/lib/reachability.ts      往返时间与可达判定引擎
src/lib/geo.ts               坐标转换与地理工具
src/lib/origin.ts            自定义起点、坐标解析与车站接驳估算
tests/e2e/                   真实浏览器主流程测试
```

产品范围和验收口径见 `PRODUCT_REQUIREMENTS.md`，开发阶段与风险见 `DEVELOPMENT_PLAN.md`。
