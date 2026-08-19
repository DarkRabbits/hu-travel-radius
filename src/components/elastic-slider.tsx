"use client";

import { motion, useReducedMotion } from "motion/react";
import { Clock3 } from "lucide-react";

interface ElasticSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  label: string;
  valueLabel: string;
  onChange: (value: number) => void;
}

/**
 * Adapted from the React Bits ElasticSlider interaction pattern.
 * The native range input is retained for keyboard and assistive-technology support.
 */
export function ElasticSlider({
  value,
  min,
  max,
  step = 1,
  label,
  valueLabel,
  onChange,
}: ElasticSliderProps) {
  const reduceMotion = useReducedMotion();
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="elastic-slider">
      <div className="elastic-slider__heading">
        <label htmlFor="trip-duration">{label}</label>
        <motion.output
          htmlFor="trip-duration"
          key={valueLabel}
          initial={reduceMotion ? false : { y: 3 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        >
          {valueLabel}
        </motion.output>
      </div>
      <div className="elastic-slider__row">
        <Clock3 aria-hidden="true" size={18} strokeWidth={1.8} />
        <motion.div
          className="elastic-slider__track-wrap"
          whileTap={reduceMotion ? undefined : { scaleX: 1.012, scaleY: 1.08 }}
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        >
          <div className="elastic-slider__track" aria-hidden="true">
            <span style={{ width: `${percentage}%` }} />
          </div>
          <input
            id="trip-duration"
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            aria-valuetext={valueLabel}
            onChange={(event) => onChange(Number(event.target.value))}
          />
        </motion.div>
      </div>
      <div className="elastic-slider__limits" aria-hidden="true">
        <span>{min}小时</span>
        <span>{max}小时</span>
      </div>
    </div>
  );
}
