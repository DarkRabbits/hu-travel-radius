"use client";

import { useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { LoaderCircle, MapPin, Search, Star } from "lucide-react";
import { SHANGHAI_ORIGINS, type ShanghaiOrigin } from "@/data/origins";
import {
  createCustomOrigin,
  FAVORITE_ORIGINS_STORAGE_KEY,
  isShanghaiOrigin,
  looksLikeCoordinateInput,
  MAX_FAVORITE_ORIGINS,
  parseCoordinateInput,
  sameOrigin,
} from "@/lib/origin";

interface OriginPickerProps {
  origin: ShanghaiOrigin;
  onChange: (origin: ShanghaiOrigin) => void;
}

interface GeocodeResponse {
  message?: string;
  results?: Array<{
    name: string;
    area: string;
    address: string;
    lng: number;
    lat: number;
  }>;
}

function dedupeOrigins(origins: ShanghaiOrigin[]): ShanghaiOrigin[] {
  return origins.filter(
    (origin, index) => origins.findIndex((candidate) => sameOrigin(origin, candidate)) === index,
  );
}

const FAVORITES_CHANGED_EVENT = "hu-travel:favorite-origins-changed";

function readFavoriteOrigins(serialized: string): ShanghaiOrigin[] {
  try {
    const stored = JSON.parse(serialized) as unknown;
    return Array.isArray(stored) ? stored.filter(isShanghaiOrigin).slice(0, MAX_FAVORITE_ORIGINS) : [];
  } catch {
    return [];
  }
}

function subscribeToFavoriteOrigins(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(FAVORITES_CHANGED_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(FAVORITES_CHANGED_EVENT, onStoreChange);
  };
}

function favoriteOriginsSnapshot(): string {
  return window.localStorage.getItem(FAVORITE_ORIGINS_STORAGE_KEY) ?? "[]";
}

export function OriginPicker({ origin, onChange }: OriginPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(origin.name);
  const [focused, setFocused] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const serializedFavorites = useSyncExternalStore(
    subscribeToFavoriteOrigins,
    favoriteOriginsSnapshot,
    () => "[]",
  );
  const favorites = useMemo(() => readFavoriteOrigins(serializedFavorites), [serializedFavorites]);

  const availableOrigins = useMemo(
    () => dedupeOrigins([...favorites, ...SHANGHAI_ORIGINS]),
    [favorites],
  );
  const visibleSuggestions = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase("zh-CN");
    const matches = keyword
      ? availableOrigins.filter((item) =>
          `${item.name} ${item.area} ${item.address}`.toLocaleLowerCase("zh-CN").includes(keyword),
        )
      : availableOrigins;
    return matches.slice(0, 5);
  }, [availableOrigins, query]);
  const currentIsFavorite = favorites.some((item) => sameOrigin(item, origin));

  const selectOrigin = (nextOrigin: ShanghaiOrigin) => {
    onChange(nextOrigin);
    setQuery(nextOrigin.name);
    setMessage(null);
    setFocused(false);
  };

  const persistFavorites = (nextFavorites: ShanghaiOrigin[]) => {
    const normalized = dedupeOrigins(nextFavorites).slice(0, MAX_FAVORITE_ORIGINS);
    window.localStorage.setItem(FAVORITE_ORIGINS_STORAGE_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new Event(FAVORITES_CHANGED_EVENT));
  };

  const toggleFavorite = () => {
    if (currentIsFavorite) {
      persistFavorites(favorites.filter((item) => !sameOrigin(item, origin)));
      setMessage(`已将${origin.name}移出常用地点`);
      return;
    }
    persistFavorites([origin, ...favorites]);
    setMessage(`已将${origin.name}收藏为常用地点`);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setMessage("请输入地址、地标或经纬度。");
      inputRef.current?.focus();
      return;
    }

    const localMatch = availableOrigins.find(
      (item) =>
        item.name.toLocaleLowerCase("zh-CN") === trimmedQuery.toLocaleLowerCase("zh-CN") ||
        item.address.toLocaleLowerCase("zh-CN") === trimmedQuery.toLocaleLowerCase("zh-CN"),
    );
    if (localMatch) {
      selectOrigin(localMatch);
      return;
    }

    const coordinate = parseCoordinateInput(trimmedQuery);
    if (coordinate) {
      selectOrigin(
        createCustomOrigin({
          name: "自定义出发点",
          area: "上海市内坐标",
          address: `${coordinate.lng.toFixed(6)}, ${coordinate.lat.toFixed(6)}`,
          ...coordinate,
        }),
      );
      return;
    }

    if (looksLikeCoordinateInput(trimmedQuery)) {
      setMessage("当前版本仅支持上海市内坐标，请确认顺序为“经度,纬度”。");
      return;
    }

    setPending(true);
    setFocused(false);
    setMessage(null);
    try {
      const response = await fetch("/api/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmedQuery }),
      });
      const payload = (await response.json()) as GeocodeResponse;
      const firstResult = payload.results?.[0];
      if (!response.ok || !firstResult) {
        setMessage(payload.message || "没有找到这个出发点。");
        return;
      }

      const nextOrigin = createCustomOrigin(firstResult);
      selectOrigin(nextOrigin);
      setMessage(`已定位到${firstResult.area}·${firstResult.address}`);
    } catch {
      setMessage("地址搜索连接失败，请稍后重试或粘贴经纬度。");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="field-group origin-picker">
      <label htmlFor="origin-search">出发点</label>
      <form onSubmit={handleSubmit}>
        <div className="origin-picker__row">
          <div className="origin-picker__input-wrap">
            <MapPin aria-hidden="true" size={17} />
            <input
              ref={inputRef}
              id="origin-search"
              type="text"
              value={query}
              aria-label="上海出发点"
              role="combobox"
              aria-autocomplete="list"
              aria-haspopup="listbox"
              aria-controls="origin-suggestions"
              aria-expanded={focused && visibleSuggestions.length > 0}
              autoComplete="off"
              placeholder="输入地址、地标或经纬度"
              onFocus={() => setFocused(true)}
              onBlur={() => window.setTimeout(() => setFocused(false), 120)}
              onChange={(event) => {
                setQuery(event.target.value);
                setMessage(null);
                setFocused(true);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setFocused(false);
              }}
            />
            <button type="submit" aria-label="定位出发点" disabled={pending}>
              {pending ? <LoaderCircle className="origin-picker__spinner" aria-hidden="true" size={17} /> : <Search aria-hidden="true" size={17} />}
            </button>
          </div>
          <button
            type="button"
            className="origin-picker__favorite-toggle"
            data-active={currentIsFavorite || undefined}
            aria-label={currentIsFavorite ? `取消收藏${origin.name}` : `收藏${origin.name}为常用地点`}
            title={currentIsFavorite ? "取消收藏" : "收藏为常用地点"}
            onClick={toggleFavorite}
          >
            <Star aria-hidden="true" size={18} fill={currentIsFavorite ? "currentColor" : "none"} />
          </button>
        </div>

        {focused && visibleSuggestions.length > 0 ? (
          <div id="origin-suggestions" className="origin-picker__suggestions" role="listbox" aria-label="出发点建议">
            {visibleSuggestions.map((item) => {
              const favorite = favorites.some((candidate) => sameOrigin(candidate, item));
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={sameOrigin(item, origin)}
                  key={item.id}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectOrigin(item)}
                >
                  <MapPin aria-hidden="true" size={15} />
                  <span><strong>{item.name}</strong><small>{item.area}·{item.address}</small></span>
                  {favorite ? <Star aria-label="常用地点" size={13} fill="currentColor" /> : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </form>

      <p className="field-hint origin-picker__resolved">
        <span>{origin.area}</span>{origin.address}
      </p>
      <p className="field-hint">可搜索上海地址，或按“经度,纬度”粘贴坐标。</p>

      {favorites.length > 0 ? (
        <div className="origin-picker__favorites" aria-label="常用出发点">
          <span>常用</span>
          <div>
            {favorites.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={sameOrigin(item, origin)}
                onClick={() => selectOrigin(item)}
              >
                <Star aria-hidden="true" size={13} fill="currentColor" />{item.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {message ? <p className="origin-picker__message" role="status">{message}</p> : null}
    </div>
  );
}
