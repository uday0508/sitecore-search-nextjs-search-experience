'use client';

import type { Locale } from '@/lib/sitecore-search/types';

const LOCALES: Array<{ value: string; label: string; locale: Locale }> = [
  { value: 'en-US', label: 'English (US)', locale: { language: 'en', country: 'us' } },
  { value: 'en-GB', label: 'English (UK)', locale: { language: 'en', country: 'gb' } },
  { value: 'fr-FR', label: 'Français', locale: { language: 'fr', country: 'fr' } },
  { value: 'de-DE', label: 'Deutsch', locale: { language: 'de', country: 'de' } },
  { value: 'ja-JP', label: '日本語', locale: { language: 'ja', country: 'jp' } },
];

type Props = {
  value: Locale;
  onChange: (locale: Locale) => void;
};

export function LocaleSwitch({ value, onChange }: Props) {
  const current = `${value.language}-${value.country.toUpperCase()}`;
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-sc-muted">Language:</span>
      <select
        value={current}
        onChange={(e) => {
          const next = LOCALES.find((l) => l.value === e.target.value);
          if (next) onChange(next.locale);
        }}
        className="rounded-md border border-sc-border bg-sc-panel px-3 py-1.5 text-sm"
      >
        {LOCALES.map((l) => (
          <option key={l.value} value={l.value}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  );
}