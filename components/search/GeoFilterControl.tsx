'use client';

import { useState } from 'react';
import type { GeoState } from '@/lib/sitecore-search/types';

const RADII = [10, 25, 50, 100, 500];

type Props = {
  value?: GeoState;
  onChange: (geo?: GeoState) => void;
};

/**
 * POC "near me" filter. Uses the browser Geolocation API (asks the visitor)
 * and sends a Sitecore Search geo filter on the attribute configured in
 * SITECORE_SEARCH_GEO_ATTRIBUTE (must be typed "geo" in Sitecore Search).
 */
export function GeoFilterControl({ value, onChange }: Props) {
  const [status, setStatus] = useState<'idle' | 'locating' | 'error'>('idle');
  const [radius, setRadius] = useState(value?.radiusKm ?? 50);

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setStatus('error');
      return;
    }
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStatus('idle');
        onChange({ lat: pos.coords.latitude, lon: pos.coords.longitude, radiusKm: radius });
      },
      () => setStatus('error'),
      { maximumAge: 10 * 60 * 1000, timeout: 10_000 },
    );
  };

  return (
    <fieldset className="border-0 p-0">
      <legend className="mb-2 text-sm font-semibold uppercase tracking-wide text-sc-muted">
        Location
      </legend>
      <div className="space-y-2 text-sm">
        <label className="flex items-center gap-2">
          <span className="text-sc-muted">Within</span>
          <select
            aria-label="Radius"
            value={radius}
            onChange={(e) => {
              const r = Number(e.target.value);
              setRadius(r);
              if (value) onChange({ ...value, radiusKm: r });
            }}
            className="rounded-md border border-sc-border bg-sc-panel px-2 py-1"
          >
            {RADII.map((r) => (
              <option key={r} value={r}>
                {r} km
              </option>
            ))}
          </select>
        </label>
        {value ? (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="rounded-md border border-sc-border px-3 py-1.5 hover:bg-slate-50"
          >
            Clear location
          </button>
        ) : (
          <button
            type="button"
            onClick={locate}
            disabled={status === 'locating'}
            className="rounded-md border border-sc-border px-3 py-1.5 hover:bg-slate-50 disabled:opacity-50"
          >
            {status === 'locating' ? 'Locating…' : '📍 Near me'}
          </button>
        )}
        {status === 'error' && (
          <p role="alert" className="text-xs text-red-700">
            Couldn&apos;t get your location.
          </p>
        )}
      </div>
    </fieldset>
  );
}
