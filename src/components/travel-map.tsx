"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent,
} from "react";
import { geoCentroid, geoGraticule10, geoNaturalEarth1, geoPath, type GeoProjection } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { Feature, FeatureCollection, Geometry, LineString, MultiLineString } from "geojson";
import type {
  GeometryCollection,
  MultiLineString as TopoMultiLineString,
  Topology,
} from "topojson-specification";
import { Globe2, LocateFixed, Minus, Plus } from "lucide-react";
import eastChinaAtlasJson from "@/data/east-china-atlas.json";
import worldAdmin1Json from "@/data/world-admin1-10m.json";
import worldCountriesJson from "@/data/world-countries-110m.json";
import type { ShanghaiOrigin } from "@/data/origins";
import { formatMinutes } from "@/lib/format";
import type { ReachableCity, TransportMode } from "@/lib/reachability";
import { AmapMap } from "./amap-map";

interface TravelMapProps {
  mode: TransportMode;
  origin: ShanghaiOrigin;
  results: ReachableCity[];
  selectedId: string | null;
  onSelect: (cityId: string) => void;
}

interface Point {
  result: ReachableCity;
  x: number;
  y: number;
}

interface MapView {
  zoom: number;
  x: number;
  y: number;
}

interface AtlasProperties {
  id?: string;
  name?: string;
  "地名"?: string;
  "区划码"?: string;
}

interface WorldProperties {
  id?: string;
  name?: string;
  name_long?: string;
}

interface WorldAdmin1Metadata {
  source: string;
  release: string;
  sourceUrl: string;
  admin1Units: number;
  admin0Units: number;
  simplificationQuantile: number;
}

interface ProvinceLabel {
  id: string;
  name: string;
  x: number;
  y: number;
}

const DEFAULT_WIDTH = 900;
const DEFAULT_HEIGHT = 620;
const MIN_ZOOM = 0.72;
const MAX_ZOOM = 48;
const GLOBAL_VIEW: MapView = { zoom: 1, x: 0, y: 0 };
const REGION_PROVINCE_CODES = new Set(["310000", "320000", "330000", "340000", "350000", "360000", "370000"]);
const WORLD_LABELS = [
  { id: "china", name: "中国", lng: 103.5, lat: 35.5 },
  { id: "japan", name: "日本", lng: 138, lat: 38 },
  { id: "russia", name: "俄罗斯", lng: 90, lat: 61 },
  { id: "india", name: "印度", lng: 79, lat: 22 },
  { id: "australia", name: "澳大利亚", lng: 134, lat: -25 },
  { id: "south-africa", name: "南非", lng: 24, lat: -29 },
  { id: "brazil", name: "巴西", lng: -52, lat: -10 },
  { id: "usa", name: "美国", lng: -102, lat: 38 },
  { id: "canada", name: "加拿大", lng: -105, lat: 57 },
  { id: "europe", name: "欧洲", lng: 15, lat: 52 },
];

const worldTopology = worldCountriesJson as unknown as Topology<{
  features: GeometryCollection<WorldProperties>;
}>;
const countries = feature(
  worldTopology,
  worldTopology.objects.features,
) as unknown as FeatureCollection<Geometry, WorldProperties>;
const worldOutline = mesh(
  worldTopology,
  worldTopology.objects.features,
  (first, second) => first === second,
) as MultiLineString;
const countryBorders = mesh(
  worldTopology,
  worldTopology.objects.features,
  (first, second) => first !== second,
) as MultiLineString;

const worldAdmin1Topology = worldAdmin1Json as unknown as Topology<{
  boundaries: TopoMultiLineString;
}> & { metadata: WorldAdmin1Metadata };
const worldAdmin1Boundaries = feature(
  worldAdmin1Topology,
  worldAdmin1Topology.objects.boundaries,
) as Feature<MultiLineString>;

const chinaTopology = eastChinaAtlasJson as unknown as Topology<{
  prefectures: GeometryCollection<AtlasProperties>;
  provinces: GeometryCollection<AtlasProperties>;
}>;
const provinces = feature(chinaTopology, chinaTopology.objects.provinces) as unknown as FeatureCollection<Geometry, AtlasProperties>;
const regionOutline = mesh(
  chinaTopology,
  chinaTopology.objects.provinces,
  (first, second) => first === second,
) as MultiLineString;
const provinceBorders = mesh(
  chinaTopology,
  chinaTopology.objects.provinces,
  (first, second) => first !== second,
) as MultiLineString;
const prefectureBorders = mesh(
  chinaTopology,
  chinaTopology.objects.prefectures,
  (first, second) => first !== second,
) as MultiLineString;
const graticule = geoGraticule10();

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(value.toFixed(3))));
}

function pointFor(projection: GeoProjection, lng: number, lat: number): [number, number] {
  const [x, y] = projection([lng, lat]) ?? [0, 0];
  return [Number(x.toFixed(3)), Number(y.toFixed(3))];
}

function surfaceInitialView(
  projection: GeoProjection,
  viewport: { width: number; height: number },
  origin: ShanghaiOrigin,
): MapView {
  const narrow = viewport.width < 600;
  const top = narrow ? 142 : 72;
  const bottom = narrow ? Math.max(top + 190, viewport.height * 0.62) : viewport.height - 74;
  const horizontalPadding = narrow ? 34 : 72;
  const focusCoordinates: Array<[number, number]> = [
    [origin.lng, origin.lat],
    [114.8, 23.8],
    [123.2, 38.2],
  ];
  const projected = focusCoordinates.map(([lng, lat]) => pointFor(projection, lng, lat));
  const minX = Math.min(...projected.map(([x]) => x));
  const maxX = Math.max(...projected.map(([x]) => x));
  const minY = Math.min(...projected.map(([, y]) => y));
  const maxY = Math.max(...projected.map(([, y]) => y));
  const targetWidth = viewport.width - horizontalPadding * 2;
  const targetHeight = bottom - top;
  const zoom = clampZoom(Math.min(targetWidth / Math.max(1, maxX - minX), targetHeight / Math.max(1, maxY - minY)));
  const sourceCenterX = (minX + maxX) / 2;
  const sourceCenterY = (minY + maxY) / 2;

  return {
    zoom,
    x: Number((viewport.width / 2 - sourceCenterX * zoom).toFixed(3)),
    y: Number(((top + bottom) / 2 - sourceCenterY * zoom).toFixed(3)),
  };
}

function worldProjectionFor(viewport: { width: number; height: number }): GeoProjection {
  const narrow = viewport.width < 600;
  const top = narrow ? 140 : 50;
  const bottom = narrow ? Math.max(top + 180, viewport.height * 0.62) : viewport.height - 56;
  const horizontalPadding = narrow ? 18 : 42;
  return geoNaturalEarth1().fitExtent(
    [[horizontalPadding, top], [viewport.width - horizontalPadding, bottom]],
    { type: "Sphere" },
  );
}

function labelSet(points: Point[], selectedId: string | null, narrow: boolean, global: boolean): Set<string> {
  const selected = points.find((point) => point.result.city.id === selectedId);
  const ordered = selected ? [selected, ...points.filter((point) => point !== selected)] : points;
  const accepted: Point[] = [];
  const limit = narrow ? (global ? 4 : 5) : global ? 13 : 18;
  const horizontalGap = narrow ? (global ? 210 : 184) : global ? 170 : 116;
  const verticalGap = narrow ? (global ? 58 : 54) : global ? 42 : 34;

  for (const point of ordered) {
    if (accepted.length >= limit) break;
    const overlaps = accepted.some(
      (other) => Math.abs(other.x - point.x) < horizontalGap && Math.abs(other.y - point.y) < verticalGap,
    );
    if (!overlaps || point.result.city.id === selectedId) accepted.push(point);
  }

  return new Set(accepted.map((point) => point.result.city.id));
}

function stayBand(minutes: number): "short" | "medium" | "long" {
  if (minutes >= 12 * 60) return "long";
  if (minutes >= 4 * 60) return "medium";
  return "short";
}

function shortProvinceName(name: string): string {
  return name
    .replace("壮族自治区", "")
    .replace("回族自治区", "")
    .replace("维吾尔自治区", "")
    .replace("自治区", "")
    .replace("特别行政区", "")
    .replace(/[省市]$/, "");
}

function zoomAround(view: MapView, nextZoom: number, anchorX: number, anchorY: number): MapView {
  const zoom = clampZoom(nextZoom);
  const ratio = zoom / view.zoom;
  return {
    zoom,
    x: Number((anchorX - (anchorX - view.x) * ratio).toFixed(3)),
    y: Number((anchorY - (anchorY - view.y) * ratio).toFixed(3)),
  };
}

function GlobalMap({ mode, origin, results, selectedId, onSelect }: TravelMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [viewport, setViewport] = useState({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT });
  const projection = useMemo(() => worldProjectionFor(viewport), [viewport]);
  const initialView = useMemo(
    () => mode === "flight" ? GLOBAL_VIEW : surfaceInitialView(projection, viewport, origin),
    [mode, origin, projection, viewport],
  );
  const [view, setView] = useState<MapView>(() => initialView);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ pointerId: number; x: number; y: number; panX: number; panY: number } | null>(null);
  const mapPath = useMemo(() => geoPath(projection), [projection]);
  const points = useMemo<Point[]>(
    () =>
      results.map((result) => {
        const [x, y] = pointFor(projection, result.city.lng, result.city.lat);
        return { result, x, y };
      }),
    [projection, results],
  );
  const narrow = viewport.width < 600;
  const screenPoints = useMemo(
    () =>
      points
        .map((point) => ({ ...point, x: view.x + point.x * view.zoom, y: view.y + point.y * view.zoom }))
        .filter(
          (point) =>
            point.result.city.id === selectedId ||
            (point.x > -80 && point.x < viewport.width + 80 && point.y > -50 && point.y < viewport.height + 50),
        ),
    [points, selectedId, view.x, view.y, view.zoom, viewport.height, viewport.width],
  );
  const visibleLabels = useMemo(
    () => labelSet(screenPoints, selectedId, narrow, mode === "flight"),
    [mode, narrow, screenPoints, selectedId],
  );
  const [originX, originY] = pointFor(projection, origin.lng, origin.lat);
  const originScreenX = view.x + originX * view.zoom;
  const originLabelOnLeft = originScreenX > viewport.width - 150;
  const selectedResult = results.find((result) => result.city.id === selectedId);
  const selectedConnection: LineString | null = selectedResult
    ? {
        type: "LineString",
        coordinates: [[origin.lng, origin.lat], [selectedResult.city.lng, selectedResult.city.lat]],
      }
    : null;
  const showChinaDetail = view.zoom >= 9;
  const worldLabels = useMemo(
    () =>
      view.zoom <= 3.2
        ? WORLD_LABELS.map((label) => {
            const [x, y] = pointFor(projection, label.lng, label.lat);
            return { ...label, x, y };
          })
        : [],
    [projection, view.zoom],
  );
  const provinceLabels = useMemo<ProvinceLabel[]>(
    () =>
      provinces.features
        .map((province) => {
          const id = province.properties?.["区划码"] ?? province.properties?.id ?? "";
          const name = province.properties?.["地名"] ?? province.properties?.name ?? "";
          const [lng, lat] = geoCentroid(province);
          const [x, y] = pointFor(projection, lng, lat);
          return { id, name: shortProvinceName(name), x, y };
        })
        .filter((label) => {
          if (!showChinaDetail || !REGION_PROVINCE_CODES.has(label.id)) return false;
          const screenX = view.x + label.x * view.zoom;
          const screenY = view.y + label.y * view.zoom;
          return screenX > 28 && screenX < viewport.width - 28 && screenY > 82 && screenY < viewport.height - 48;
        }),
    [projection, showChinaDetail, view.x, view.y, view.zoom, viewport.height, viewport.width],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(320, Math.round(entry.contentRect.width));
      const height = Math.max(360, Math.round(entry.contentRect.height));
      setViewport((current) => {
        if (current.width === width && current.height === height) return current;
        const nextViewport = { width, height };
        const nextProjection = worldProjectionFor(nextViewport);
        setView(mode === "flight" ? GLOBAL_VIEW : surfaceInitialView(nextProjection, nextViewport, origin));
        return nextViewport;
      });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [mode, origin]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleWheel = (event: globalThis.WheelEvent) => {
      if (event.cancelable) event.preventDefault();

      const bounds = svg.getBoundingClientRect();
      if (bounds.width === 0 || bounds.height === 0) return;

      const scaleX = viewport.width / bounds.width;
      const scaleY = viewport.height / bounds.height;
      const anchorX = (event.clientX - bounds.left) * scaleX;
      const anchorY = (event.clientY - bounds.top) * scaleY;

      if (event.ctrlKey) {
        const zoomFactor = Math.exp(-event.deltaY * 0.012);
        setView((current) => zoomAround(current, current.zoom * zoomFactor, anchorX, anchorY));
        return;
      }

      const deltaUnit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.height : 1;
      setView((current) => ({
        ...current,
        x: Number((current.x - event.deltaX * scaleX * deltaUnit).toFixed(3)),
        y: Number((current.y - event.deltaY * scaleY * deltaUnit).toFixed(3)),
      }));
    };

    svg.addEventListener("wheel", handleWheel, { passive: false });
    return () => svg.removeEventListener("wheel", handleWheel);
  }, [viewport.height, viewport.width]);

  const updateZoom = (nextZoom: number) => {
    setView((current) => zoomAround(current, nextZoom, viewport.width / 2, viewport.height / 2));
  };
  const resetView = () => setView(initialView);
  const showGlobalView = () => setView(GLOBAL_VIEW);

  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    drag.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      panX: view.x,
      panY: view.y,
    };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const scaleX = viewport.width / bounds.width;
    const scaleY = viewport.height / bounds.height;
    setView((current) => ({
      ...current,
      x: Number((drag.current!.panX + (event.clientX - drag.current!.x) * scaleX).toFixed(3)),
      y: Number((drag.current!.panY + (event.clientY - drag.current!.y) * scaleY).toFixed(3)),
    }));
  };

  const handlePointerUp = (event: PointerEvent<SVGSVGElement>) => {
    if (drag.current?.pointerId === event.pointerId) {
      drag.current = null;
      setDragging(false);
    }
  };

  const handleDoubleClick = (event: ReactMouseEvent<SVGSVGElement>) => {
    event.preventDefault();
    const bounds = event.currentTarget.getBoundingClientRect();
    const anchorX = (event.clientX - bounds.left) * (viewport.width / bounds.width);
    const anchorY = (event.clientY - bounds.top) * (viewport.height / bounds.height);
    setView((current) => zoomAround(current, current.zoom * 1.45, anchorX, anchorY));
  };

  const handleMapKey = (event: KeyboardEvent<SVGSVGElement>) => {
    const panStep = event.shiftKey ? 90 : 42;
    if (["+", "=", "-", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "0"].includes(event.key)) {
      event.preventDefault();
    }
    if (event.key === "+" || event.key === "=") updateZoom(view.zoom * 1.25);
    if (event.key === "-") updateZoom(view.zoom / 1.25);
    if (event.key === "0") resetView();
    if (event.key === "ArrowLeft") setView((current) => ({ ...current, x: current.x + panStep }));
    if (event.key === "ArrowRight") setView((current) => ({ ...current, x: current.x - panStep }));
    if (event.key === "ArrowUp") setView((current) => ({ ...current, y: current.y + panStep }));
    if (event.key === "ArrowDown") setView((current) => ({ ...current, y: current.y - panStep }));
  };

  const handleMarkerKey = (event: KeyboardEvent<SVGGElement>, cityId: string) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(cityId);
    }
  };

  return (
    <div
      ref={containerRef}
      className="travel-map"
      data-testid="travel-map"
      data-dragging={dragging || undefined}
      data-zoom={view.zoom}
      data-pan-x={view.x}
      data-pan-y={view.y}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${viewport.width} ${viewport.height}`}
        role="group"
        tabIndex={0}
        aria-label={`从${origin.name}出发的全球可达城市地图，共${results.length}个城市`}
        aria-describedby="map-gesture-hint"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onKeyDown={handleMapKey}
      >
        <title>{`${origin.name}出发的全球可达城市交互地图`}</title>
        <rect className="travel-map__water" width={viewport.width} height={viewport.height} />
        <path className="travel-map__graticule" d={mapPath(graticule) ?? undefined} />

        <g data-testid="map-viewport" transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
          <path className="travel-map__coast-halo" d={mapPath(worldOutline) ?? undefined} />
          <g className="travel-map__countries" aria-hidden="true">
            {countries.features.map((country, index) => {
              const code = country.properties?.id ?? String(index);
              return (
                <path
                  key={code}
                  className="travel-map__country"
                  data-tone={index % 4}
                  d={mapPath(country) ?? undefined}
                />
              );
            })}
          </g>
          <path
            className="travel-map__admin1-lines"
            data-coverage="global"
            data-detailed={view.zoom >= 2 || undefined}
            data-admin1-units={worldAdmin1Topology.metadata.admin1Units}
            data-admin0-units={worldAdmin1Topology.metadata.admin0Units}
            d={mapPath(worldAdmin1Boundaries) ?? undefined}
            aria-hidden="true"
          />
          <path className="travel-map__country-lines" d={mapPath(countryBorders) ?? undefined} />

          <g className="travel-map__china-detail" data-visible={showChinaDetail || undefined} aria-hidden="true">
            <g className="travel-map__provinces">
              {provinces.features.map((province, index) => {
                const code = province.properties?.["区划码"] ?? province.properties?.id ?? String(index);
                return (
                  <path
                    key={code}
                    className="travel-map__province"
                    data-tone={Number.parseInt(code.slice(0, 2), 10) % 4}
                    d={mapPath(province) ?? undefined}
                  />
                );
              })}
            </g>
            <path className="travel-map__prefecture-lines" data-detailed={view.zoom >= 16 || undefined} d={mapPath(prefectureBorders) ?? undefined} />
            <path className="travel-map__province-lines" d={mapPath(provinceBorders) ?? undefined} />
            <path className="travel-map__region-outline" d={mapPath(regionOutline) ?? undefined} />
          </g>

          {selectedConnection ? <path className="travel-map__connection" d={mapPath(selectedConnection) ?? undefined} /> : null}

          {worldLabels.map((label) => (
            <g key={label.id} className="travel-map__world-label" transform={`translate(${label.x} ${label.y}) scale(${1 / view.zoom})`}>
              <text textAnchor="middle">{label.name}</text>
            </g>
          ))}

          {provinceLabels.map((label) => (
            <g key={label.id} className="travel-map__province-label" transform={`translate(${label.x} ${label.y}) scale(${1 / view.zoom})`}>
              <text textAnchor="middle">{label.name}</text>
            </g>
          ))}

          <g transform={`translate(${originX} ${originY}) scale(${1 / view.zoom})`} aria-label={`起点：${origin.name}`}>
            <circle className="travel-map__origin-pulse" r="18" />
            <circle className="travel-map__origin-ring" r="12" />
            <circle className="travel-map__origin" r="5.5" />
            {!narrow ? (
              <text
                className="travel-map__origin-label"
                x={originLabelOnLeft ? -13 : 13}
                y="-11"
                textAnchor={originLabelOnLeft ? "end" : "start"}
              >
                起点·{origin.name}
              </text>
            ) : null}
          </g>

          {points.map(({ result, x, y }) => {
            const selected = result.city.id === selectedId;
            const showLabel = visibleLabels.has(result.city.id);
            const stayLabel = formatMinutes(result.stayMinutes);
            const labelWidth = result.city.name.length * 13 + stayLabel.length * 10 + 22;
            const screenX = view.x + x * view.zoom;
            const labelOnLeft = screenX > viewport.width - labelWidth - 24;
            return (
              <g
                key={result.city.id}
                className="travel-map__marker"
                data-selected={selected || undefined}
                data-band={stayBand(result.stayMinutes)}
                transform={`translate(${x} ${y}) scale(${1 / view.zoom})`}
                role="button"
                tabIndex={0}
                aria-label={`${result.city.name}，往返${formatMinutes(result.roundTripMinutes)}，可停留${formatMinutes(result.stayMinutes)}`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => onSelect(result.city.id)}
                onKeyDown={(event) => handleMarkerKey(event, result.city.id)}
              >
                <circle className="travel-map__marker-hit" r="19" />
                <circle className="travel-map__marker-ring" r={selected ? 9 : 7} />
                <circle className="travel-map__marker-dot" r={selected ? 5 : 4} />
                {showLabel ? (
                  <g className="travel-map__label" transform={`translate(${labelOnLeft ? -labelWidth - 10 : 10} -11)`}>
                    <rect x="0" y="-13" width={labelWidth} height="27" rx="6" />
                    <text x="7" y="4">
                      <tspan>{result.city.name}</tspan>
                      <tspan className="travel-map__label-time" dx="6">{stayLabel}</tspan>
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}
        </g>
      </svg>

      <div className="travel-map__tools" aria-label="地图缩放控件">
        <button type="button" aria-label="放大地图" onClick={() => updateZoom(view.zoom * 1.25)}>
          <Plus aria-hidden="true" size={18} />
        </button>
        <button type="button" aria-label="缩小地图" onClick={() => updateZoom(view.zoom / 1.25)}>
          <Minus aria-hidden="true" size={18} />
        </button>
        <button type="button" aria-label="定位当前交通范围" onClick={resetView}>
          <LocateFixed aria-hidden="true" size={18} />
        </button>
        <button type="button" aria-label="查看全球" onClick={showGlobalView}>
          <Globe2 aria-hidden="true" size={18} />
        </button>
      </div>

      <div id="map-gesture-hint" className="travel-map__gesture-hint">拖动平移 · 地图内双指移动或捏合，不缩放网页</div>
      <div className="travel-map__legend" aria-label="地图图例">
        <span><i data-band="short" />2–4小时</span>
        <span><i data-band="medium" />4–12小时</span>
        <span><i data-band="long" />12小时以上</span>
        <span className="travel-map__boundary-key"><i />全球州/省界</span>
      </div>
      <div className="travel-map__source">国界：Natural Earth 110m · 全球一级行政区：Natural Earth 10m · 华东地级：cn-atlas</div>
    </div>
  );
}

export function TravelMap(props: TravelMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_AMAP_JS_KEY;
  const fallback = <GlobalMap {...props} />;
  const { mode, ...amapProps } = props;

  return apiKey && mode !== "flight"
    ? <AmapMap apiKey={apiKey} {...amapProps} fallback={fallback} />
    : fallback;
}
