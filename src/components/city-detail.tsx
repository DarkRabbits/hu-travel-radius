"use client";

import { ArrowLeft, ArrowUpRight, CarFront, CircleAlert, Clock3, Plane, TrainFront } from "lucide-react";
import type { ShanghaiOrigin } from "@/data/origins";
import { wgs84ToGcj02 } from "@/lib/geo";
import { formatDataDate, formatMinutes } from "@/lib/format";
import type { ReachableCity, TimeSegment } from "@/lib/reachability";

interface CityDetailProps {
  result: ReachableCity;
  origin: ShanghaiOrigin;
  totalMinutes: number;
  onBack: () => void;
}

function SegmentList({ title, segments }: { title: string; segments: TimeSegment[] }) {
  return (
    <section className="segment-group">
      <h3>{title}</h3>
      <ol>
        {segments.map((segment, index) => (
          <li key={`${segment.kind}-${segment.label}-${index}`}>
            <span>{segment.label}</span>
            <strong>{formatMinutes(segment.minutes)}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function CityDetail({ result, origin, totalMinutes, onBack }: CityDetailProps) {
  const stayRatio = Math.max(0, Math.min(100, (result.stayMinutes / totalMinutes) * 100));
  const [destinationLng, destinationLat] = wgs84ToGcj02(result.city.lng, result.city.lat);
  const [originLng, originLat] = wgs84ToGcj02(origin.lng, origin.lat);
  const amapLink = `https://uri.amap.com/navigation?from=${originLng.toFixed(6)},${originLat.toFixed(6)},${encodeURIComponent(origin.name)}&to=${destinationLng.toFixed(6)},${destinationLat.toFixed(6)},${encodeURIComponent(result.city.name)}&mode=car&policy=1&src=hu-travel&coordinate=gaode&callnative=0`;
  const modeIcon = result.mode === "driving"
    ? <CarFront aria-hidden="true" />
    : result.mode === "rail"
      ? <TrainFront aria-hidden="true" />
      : <Plane aria-hidden="true" />;
  const sourceLabel = result.source === "amap"
    ? "高德路线"
    : result.mode === "rail"
      ? "时刻参考"
      : result.mode === "flight"
        ? "航空估算"
        : "驾车参考";

  return (
    <article className="city-detail">
      <button type="button" className="city-detail__back" onClick={onBack}>
        <ArrowLeft aria-hidden="true" size={18} />返回城市列表
      </button>

      <header className="city-detail__header">
        <div>
          <p>{result.city.province}</p>
          <h2>{result.city.name}</h2>
        </div>
        <span className="source-badge" data-live={result.source === "amap" || undefined}>
          {sourceLabel}
        </span>
      </header>

      <div className="city-detail__summary">
        <div>
          <span>{modeIcon}</span>
          <p>预计往返</p>
          <strong>{formatMinutes(result.roundTripMinutes)}</strong>
        </div>
        <div>
          <span><Clock3 aria-hidden="true" /></span>
          <p>目的地可停留</p>
          <strong>{formatMinutes(result.stayMinutes)}</strong>
        </div>
      </div>

      <div className="time-budget" aria-label={`总行程${formatMinutes(totalMinutes)}，其中往返${formatMinutes(result.roundTripMinutes)}，目的地停留${formatMinutes(result.stayMinutes)}`}>
        <div className="time-budget__labels">
          <span>往返交通</span>
          <span>目的地停留</span>
        </div>
        <div className="time-budget__bar">
          <span className="time-budget__stay" style={{ width: `${stayRatio}%` }} />
        </div>
      </div>

      <div className="city-detail__segments">
        <SegmentList title="去程" segments={result.outbound} />
        <SegmentList title="返程" segments={result.inbound} />
      </div>

      <section className="assumption-note">
        <div className="assumption-note__title">
          <CircleAlert aria-hidden="true" size={17} />
          <h3>这份时间账单怎么来的</h3>
        </div>
        <ul>
          {result.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}
          {result.warnings.map((warning) => <li key={warning}>{warning}</li>)}
        </ul>
        <p>数据更新：{formatDataDate(result.dataUpdatedAt)}</p>
      </section>

      <div className="city-detail__actions">
        {result.mode === "driving" ? (
          <a href={amapLink} target="_blank" rel="noreferrer">
            去高德核验路线<ArrowUpRight aria-hidden="true" size={16} />
          </a>
        ) : result.mode === "rail" ? (
          <a href="https://kyfw.12306.cn/index/" target="_blank" rel="noreferrer">
            去12306核验车次<ArrowUpRight aria-hidden="true" size={16} />
          </a>
        ) : (
          <a href="https://www.shairport.com/index.aspx" target="_blank" rel="noreferrer">
            去上海机场核验航班<ArrowUpRight aria-hidden="true" size={16} />
          </a>
        )}
      </div>
    </article>
  );
}
