"use client";

import { motion, useReducedMotion } from "motion/react";
import { ChevronRight, Route, TimerReset } from "lucide-react";
import { formatMinutes } from "@/lib/format";
import type { ReachableCity, SortMode } from "@/lib/reachability";

interface CityListProps {
  results: ReachableCity[];
  selectedId: string | null;
  sortMode: SortMode;
  onSortChange: (sortMode: SortMode) => void;
  onSelect: (cityId: string) => void;
}

export function CityList({ results, selectedId, sortMode, onSortChange, onSelect }: CityListProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="city-results">
      <div className="city-results__header">
        <div>
          <p className="city-results__count" aria-live="polite">{results.length} 个城市可达</p>
          <p>已扣除完整往返时间</p>
        </div>
        <label className="sort-control">
          <span className="sr-only">结果排序</span>
          <select value={sortMode} onChange={(event) => onSortChange(event.target.value as SortMode)}>
            <option value="travel">路上更短</option>
            <option value="stay">停留更久</option>
          </select>
        </label>
      </div>

      {results.length === 0 ? (
        <div className="city-results__empty">
          <TimerReset aria-hidden="true" size={28} strokeWidth={1.6} />
          <h2>当前时间还不够完成一次从容的往返</h2>
          <p>可以增加总时长、降低最低停留时间，或换一种交通方式。</p>
        </div>
      ) : (
        <ol className="city-list" aria-label="可达城市列表">
          {results.map((result, index) => (
            <motion.li
              key={`${result.mode}-${result.city.id}`}
              layout="position"
              initial={reduceMotion ? false : { y: 6 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.18, delay: reduceMotion ? 0 : Math.min(index * 0.018, 0.18) }}
            >
              <button
                type="button"
                className="city-row"
                data-selected={result.city.id === selectedId || undefined}
                onClick={() => onSelect(result.city.id)}
              >
                <span className="city-row__rank" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <span className="city-row__main">
                  <span className="city-row__title">
                    <strong>{result.city.name}</strong>
                    <span>{result.city.province}</span>
                  </span>
                  <span className="city-row__meta">
                    <span><Route aria-hidden="true" size={14} />往返 {formatMinutes(result.roundTripMinutes)}</span>
                    <span>可停留 {formatMinutes(result.stayMinutes)}</span>
                  </span>
                </span>
                <ChevronRight className="city-row__chevron" aria-hidden="true" size={18} />
              </button>
            </motion.li>
          ))}
        </ol>
      )}
    </div>
  );
}
