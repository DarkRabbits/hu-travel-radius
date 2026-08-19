"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { wgs84ToGcj02 } from "@/lib/geo";
import { formatMinutes } from "@/lib/format";
import type { ReachableCity } from "@/lib/reachability";
import type { ShanghaiOrigin } from "@/data/origins";

interface AmapMapProps {
  apiKey: string;
  origin: ShanghaiOrigin;
  results: ReachableCity[];
  selectedId: string | null;
  onSelect: (cityId: string) => void;
  fallback: ReactNode;
}

interface AmapMapInstance {
  destroy: () => void;
  setFitView: (overlays?: AmapMarkerInstance[], immediately?: boolean, avoid?: number[], maxZoom?: number) => void;
}

interface AmapMarkerInstance {
  on: (event: string, handler: () => void) => void;
  setMap: (map: AmapMapInstance | null) => void;
}

interface AmapNamespace {
  Map: new (container: HTMLElement, options: Record<string, unknown>) => AmapMapInstance;
  Marker: new (options: Record<string, unknown>) => AmapMarkerInstance;
}

declare global {
  interface Window {
    AMap?: AmapNamespace;
    _AMapSecurityConfig?: { serviceHost: string };
    __huTravelAmapPromise?: Promise<AmapNamespace>;
  }
}

function loadAmap(apiKey: string): Promise<AmapNamespace> {
  if (window.AMap) return Promise.resolve(window.AMap);
  if (window.__huTravelAmapPromise) return window.__huTravelAmapPromise;

  window._AMapSecurityConfig = { serviceHost: `${window.location.origin}/_AMapService` };
  window.__huTravelAmapPromise = new Promise<AmapNamespace>((resolve, reject) => {
    const callbackName = `__huTravelAmapReady_${Date.now()}`;
    const callbackHost = window as unknown as Record<string, unknown>;
    callbackHost[callbackName] = () => {
      delete callbackHost[callbackName];
      if (window.AMap) resolve(window.AMap);
      else reject(new Error("AMAP_GLOBAL_MISSING"));
    };

    const script = document.createElement("script");
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(apiKey)}&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => {
      delete callbackHost[callbackName];
      reject(new Error("AMAP_SCRIPT_FAILED"));
    };
    document.head.appendChild(script);
  });

  return window.__huTravelAmapPromise;
}

function markerElement(result: ReachableCity, selected: boolean): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "amap-city-marker";
  button.dataset.selected = selected ? "true" : "false";
  button.setAttribute(
    "aria-label",
    `${result.city.name}，往返${formatMinutes(result.roundTripMinutes)}，可停留${formatMinutes(result.stayMinutes)}`,
  );

  const dot = document.createElement("span");
  dot.className = "amap-city-marker__dot";
  const label = document.createElement("span");
  label.className = "amap-city-marker__label";
  label.textContent = `${result.city.name} · ${formatMinutes(result.stayMinutes)}`;
  button.append(dot, label);
  return button;
}

export function AmapMap({ apiKey, origin, results, selectedId, onSelect, fallback }: AmapMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<AmapMapInstance | null>(null);
  const markersRef = useRef<AmapMarkerInstance[]>([]);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let disposed = false;

    void loadAmap(apiKey)
      .then((AMap) => {
        if (disposed || !containerRef.current) return;
        mapRef.current = new AMap.Map(containerRef.current, {
          center: wgs84ToGcj02(origin.lng, origin.lat),
          zoom: 7,
          viewMode: "2D",
          mapStyle: "amap://styles/whitesmoke",
          showLabel: true,
          dragEnable: true,
          scrollWheel: true,
          touchZoom: true,
          doubleClickZoom: true,
          keyboardEnable: true,
          animateEnable: true,
        });
        setReady(true);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });

    return () => {
      disposed = true;
      markersRef.current.forEach((marker) => marker.setMap(null));
      markersRef.current = [];
      mapRef.current?.destroy();
      mapRef.current = null;
    };
  }, [apiKey, origin.lat, origin.lng]);

  useEffect(() => {
    const map = mapRef.current;
    const AMap = window.AMap;
    if (!ready || !map || !AMap) return;

    markersRef.current.forEach((marker) => marker.setMap(null));
    const markers: AmapMarkerInstance[] = [];

    const originElement = document.createElement("div");
    originElement.className = "amap-origin-marker";
    originElement.textContent = `起点 · ${origin.name}`;
    const originMarker = new AMap.Marker({
      position: wgs84ToGcj02(origin.lng, origin.lat),
      content: originElement,
      anchor: "center",
      zIndex: 220,
    });
    originMarker.setMap(map);
    markers.push(originMarker);

    results.forEach((result, index) => {
      const element = markerElement(result, result.city.id === selectedId);
      const marker = new AMap.Marker({
        position: wgs84ToGcj02(result.city.lng, result.city.lat),
        content: element,
        anchor: "center",
        zIndex: result.city.id === selectedId ? 210 : 100 - Math.min(index, 80),
      });
      marker.on("click", () => onSelect(result.city.id));
      marker.setMap(map);
      markers.push(marker);
    });

    markersRef.current = markers;
    map.setFitView(markers, false, [72, 72, 72, 72], 10);

    return () => {
      markers.forEach((marker) => marker.setMap(null));
    };
  }, [onSelect, origin.lat, origin.lng, origin.name, ready, results, selectedId]);

  if (failed) return fallback;

  return (
    <div className="travel-map travel-map--amap" data-testid="travel-map">
      <div ref={containerRef} className="travel-map__amap-canvas" aria-label="高德可达城市地图" />
      <div className="travel-map__gesture-hint">拖动平移 · 双指或滚轮缩放</div>
      <div className="travel-map__source">底图与行政区划：高德地图 · 结果以详情数据状态为准</div>
    </div>
  );
}
