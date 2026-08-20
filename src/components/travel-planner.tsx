"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CarFront,
  ChevronDown,
  CircleHelp,
  MapPinned,
  PanelTopOpen,
  Plane,
  SlidersHorizontal,
  TrainFront,
} from "lucide-react";
import { CITIES } from "@/data/cities";
import { DEFAULT_ORIGIN, type ShanghaiOrigin } from "@/data/origins";
import { calculateReachableCities, type LiveDrivingDuration, type SortMode, type TransportMode } from "@/lib/reachability";
import { formatHours, nextSaturdayAtEight } from "@/lib/format";
import { CityDetail } from "./city-detail";
import { CityList } from "./city-list";
import { ElasticSlider } from "./elastic-slider";
import { OriginPicker } from "./origin-picker";
import { TravelMap } from "./travel-map";

const SURFACE_QUICK_HOURS = [6, 12, 24, 48, 72];
const FLIGHT_QUICK_HOURS = [12, 24, 48, 72, 120, 168];
const LIVE_ROUTE_CITY_IDS = [...CITIES]
  .filter((city) => city.driveMinutes !== undefined)
  .sort((first, second) => (first.driveMinutes ?? 0) - (second.driveMinutes ?? 0))
  .slice(0, 12)
  .map((city) => city.id);

function modeLabel(mode: TransportMode): string {
  if (mode === "driving") return "自驾";
  if (mode === "rail") return "高铁·动车";
  return "飞机";
}

type RouteStatus = "loading" | "live" | "partial" | "reference";

interface RouteSnapshot {
  originId: string;
  status: Exclude<RouteStatus, "loading">;
  routes: Map<string, LiveDrivingDuration>;
}

const EMPTY_LIVE_ROUTES = new Map<string, LiveDrivingDuration>();

interface DrivingRouteResponse {
  results?: Array<{
    cityId: string;
    outboundMinutes: number;
    inboundMinutes: number;
    calculatedAt: string;
  }>;
  errors?: Array<{ cityId: string; code: string }>;
}

export function TravelPlanner() {
  const [origin, setOrigin] = useState(DEFAULT_ORIGIN);
  const [mode, setMode] = useState<TransportMode>("driving");
  const [totalHours, setTotalHours] = useState(12);
  const [minimumStayHours, setMinimumStayHours] = useState(2);
  const [departureAt, setDepartureAt] = useState(() => nextSaturdayAtEight());
  const [sortMode, setSortMode] = useState<SortMode>("travel");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [routeSnapshot, setRouteSnapshot] = useState<RouteSnapshot>({
    originId: "",
    status: "reference",
    routes: EMPTY_LIVE_ROUTES,
  });
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  const liveDriving =
    mode === "driving" && routeSnapshot.originId === origin.id
      ? routeSnapshot.routes
      : EMPTY_LIVE_ROUTES;
  const routeStatus: RouteStatus =
    mode !== "driving"
      ? "reference"
      : routeSnapshot.originId === origin.id
        ? routeSnapshot.status
        : "loading";

  useEffect(() => {
    if (mode !== "driving") return;
    const controller = new AbortController();
    const requestedOriginId = origin.id;

    async function loadLiveRoutes() {
      try {
        const response = await fetch("/api/routes/driving", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            origin: { lng: origin.lng, lat: origin.lat },
            destinationIds: LIVE_ROUTE_CITY_IDS,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          setRouteSnapshot({ originId: requestedOriginId, routes: new Map(), status: "reference" });
          return;
        }

        const payload = (await response.json()) as DrivingRouteResponse;
        const nextRoutes = new Map<string, LiveDrivingDuration>();
        for (const item of payload.results ?? []) {
          nextRoutes.set(item.cityId, {
            outboundMinutes: item.outboundMinutes,
            inboundMinutes: item.inboundMinutes,
            calculatedAt: item.calculatedAt,
          });
        }
        setRouteSnapshot({
          originId: requestedOriginId,
          routes: nextRoutes,
          status: nextRoutes.size === 0 ? "reference" : (payload.errors?.length ?? 0) > 0 ? "partial" : "live",
        });
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setRouteSnapshot({ originId: requestedOriginId, routes: new Map(), status: "reference" });
        }
      }
    }

    void loadLiveRoutes();
    return () => controller.abort();
  }, [mode, origin.id, origin.lat, origin.lng]);

  const results = useMemo(
    () =>
      calculateReachableCities(
        {
          origin,
          mode,
          totalMinutes: totalHours * 60,
          minimumStayMinutes: minimumStayHours * 60,
          departureAt,
          liveDriving,
        },
        sortMode,
      ),
    [departureAt, liveDriving, minimumStayHours, mode, origin, sortMode, totalHours],
  );

  const selectedResult = results.find((result) => result.city.id === selectedId) ?? null;

  const handleModeChange = (nextMode: TransportMode) => {
    setMode(nextMode);
    if (nextMode !== "flight") setTotalHours((current) => Math.min(72, current));
    setSelectedId(null);
  };

  const handleOriginChange = (nextOrigin: ShanghaiOrigin) => {
    setOrigin(nextOrigin);
    setSelectedId(null);
    setRouteSnapshot({ originId: "", status: "reference", routes: EMPTY_LIVE_ROUTES });
  };

  const handleCitySelect = (cityId: string) => {
    setSelectedId(cityId);
    setMobileSheetExpanded(true);
  };

  const providerLabel =
    mode !== "driving"
      ? mode === "rail" ? "铁路参考时长" : "航空参考模型"
      : routeStatus === "loading"
        ? "正在检查路线服务"
        : routeStatus === "live"
          ? "高德路线接口"
          : routeStatus === "partial"
            ? "部分高德路线"
            : "参考驾车时长";

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-brand">
          <span className="app-brand__mark"><MapPinned aria-hidden="true" size={21} strokeWidth={2} /></span>
          <div>
            <strong>沪的周边游</strong>
            <span>含往返的时间可达地图</span>
          </div>
        </div>
        <div className="app-header__status" data-live={routeStatus === "live" || undefined}>
          <span aria-hidden="true" />{providerLabel}
        </div>
      </header>

      <main className="planner-layout">
        <aside className="control-panel" data-mobile-open={mobileFiltersOpen || undefined} aria-label="出行条件">
          <div className="control-panel__mobile-heading">
            <div>
              <strong>{origin.name} · {modeLabel(mode)} · {totalHours}小时</strong>
              <span>{results.length}个城市可达</span>
            </div>
            <button
              type="button"
              aria-expanded={mobileFiltersOpen}
              aria-label={mobileFiltersOpen ? "收起出行条件" : "调整出行条件"}
              onClick={() => setMobileFiltersOpen((open) => !open)}
            >
              <SlidersHorizontal aria-hidden="true" size={19} />
            </button>
          </div>

          <div className="control-panel__body">
            <div className="control-panel__intro">
              <h1>这次，你有多少时间？</h1>
              <p>先把往返算进去，再看抵达后还能停留多久。</p>
            </div>

            <OriginPicker origin={origin} onChange={handleOriginChange} />

            <fieldset className="field-group">
              <legend>交通方式</legend>
              <div className="mode-switch">
                <button
                  type="button"
                  aria-pressed={mode === "driving"}
                  onClick={() => handleModeChange("driving")}
                >
                  <CarFront aria-hidden="true" size={18} />自驾
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "rail"}
                  onClick={() => handleModeChange("rail")}
                >
                  <TrainFront aria-hidden="true" size={18} />高铁·动车
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "flight"}
                  onClick={() => handleModeChange("flight")}
                >
                  <Plane aria-hidden="true" size={18} />飞机
                </button>
              </div>
            </fieldset>

            <div className="field-group field-group--duration">
              <ElasticSlider
                value={totalHours}
                min={6}
                max={mode === "flight" ? 168 : 72}
                label="你一共能安排多久？（含往返）"
                valueLabel={formatHours(totalHours * 60)}
                onChange={(value) => {
                  setTotalHours(value);
                  setSelectedId(null);
                }}
              />
              <div className="quick-hours" aria-label="常用总时长">
                {(mode === "flight" ? FLIGHT_QUICK_HOURS : SURFACE_QUICK_HOURS).map((hours) => (
                  <button
                    type="button"
                    key={hours}
                    aria-pressed={totalHours === hours}
                    onClick={() => {
                      setTotalHours(hours);
                      setSelectedId(null);
                    }}
                  >
                    {hours < 24 ? `${hours}h` : `${hours / 24}天`}
                  </button>
                ))}
              </div>
            </div>

            {mode !== "driving" ? (
              <div className="field-group">
                <label htmlFor="departure-at">计划出发</label>
                <input
                  id="departure-at"
                  type="datetime-local"
                  value={departureAt}
                  onChange={(event) => setDepartureAt(event.target.value)}
                />
                <p className="field-hint">
                  {mode === "rail"
                    ? "用于行程语境；车次和余票仍需在12306核验。"
                    : "用于行程语境；航班、票价和入境要求仍需另行核验。"}
                </p>
              </div>
            ) : null}

            <details className="advanced-settings">
              <summary>
                <span>更多设置</span>
                <ChevronDown aria-hidden="true" size={17} />
              </summary>
              <div className="field-group">
                <label htmlFor="minimum-stay">至少留在目的地</label>
                <div className="select-wrap">
                  <select
                    id="minimum-stay"
                    value={minimumStayHours}
                    onChange={(event) => {
                      setMinimumStayHours(Number(event.target.value));
                      setSelectedId(null);
                    }}
                  >
                    {[1, 2, 3, 4, 6].map((hours) => <option key={hours} value={hours}>{hours}小时</option>)}
                  </select>
                  <ChevronDown aria-hidden="true" size={17} />
                </div>
              </div>
            </details>

            <div className="data-note">
              <CircleHelp aria-hidden="true" size={18} />
              <p>
                {mode !== "driving"
                  ? mode === "rail"
                    ? "列车与接驳为参考时长，不包含实时余票。"
                    : "航空结果包含机场接驳、候机和返程，不包含实时航班与票价。"
                  : routeStatus === "live"
                    ? "近程城市已采用路线接口，其余结果使用参考时长。"
                    : "未配置地图服务时，使用明确标注的参考驾车时长。"}
              </p>
            </div>
          </div>
        </aside>

        <section className="map-stage" aria-label="可达城市地图">
          <div className="map-stage__summary">
            <strong>{modeLabel(mode)} · {totalHours}小时</strong>
            <span>从{origin.name}出发，至少停留{minimumStayHours}小时</span>
          </div>
          <TravelMap
            key={`${origin.id}-${mode}`}
            mode={mode}
            origin={origin}
            results={results}
            selectedId={selectedResult?.city.id ?? null}
            onSelect={handleCitySelect}
          />
        </section>

        <aside
          className="results-panel"
          data-expanded={mobileSheetExpanded || undefined}
          aria-label={selectedResult ? `${selectedResult.city.name}详情` : "可达城市"}
        >
          <button
            type="button"
            className="results-panel__handle"
            aria-label={mobileSheetExpanded ? "收起城市结果" : "展开城市结果"}
            aria-expanded={mobileSheetExpanded}
            onClick={() => setMobileSheetExpanded((expanded) => !expanded)}
          >
            <span aria-hidden="true" />
            <PanelTopOpen aria-hidden="true" size={17} />
          </button>
          {selectedResult ? (
            <CityDetail
              result={selectedResult}
              origin={origin}
              totalMinutes={totalHours * 60}
              onBack={() => setSelectedId(null)}
            />
          ) : (
            <CityList
              results={results}
              selectedId={selectedId}
              sortMode={sortMode}
              onSortChange={setSortMode}
              onSelect={handleCitySelect}
            />
          )}
        </aside>
      </main>
    </div>
  );
}
