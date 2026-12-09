import { useMemo, useState } from 'react';
import { MapPin, Search, CheckCircle2, ChevronDown } from 'lucide-react';
import { NIGERIAN_HUB_LOCATIONS } from '../data/nigeriaLocations';

/**
 * Searchable Nigerian Home Hub picker for account creation.
 */
export function HomeHubSelector({
  id = 'home-hub-search',
  label = 'Home hub (across Nigeria)',
  value = 'Lagos',
  onChange,
  onSelectEntry = null,
  allowCustom = false,
  placeholder = 'Search city, state, or hub (e.g. Lagos, Akure, Kano)...',
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const selectedEntry = useMemo(
    () =>
      NIGERIAN_HUB_LOCATIONS.find(
        (item) =>
          item.city.toLowerCase() === String(value).toLowerCase() ||
          item.hub.toLowerCase() === String(value).toLowerCase()
      ) || null,
    [value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NIGERIAN_HUB_LOCATIONS;
    return NIGERIAN_HUB_LOCATIONS.filter(
      (item) =>
        item.city.toLowerCase().includes(q) ||
        item.state.toLowerCase().includes(q) ||
        item.hub.toLowerCase().includes(q)
    );
  }, [query]);

  const choose = (entry) => {
    onChange(allowCustom ? entry.hub : entry.city);
    if (onSelectEntry) onSelectEntry(entry);
    setQuery('');
    setOpen(false);
  };

  return (
    <div className="space-y-1.5 relative">
      <div className="flex items-center justify-between gap-2">
        <span id={`${id}-label`} className="block text-xs font-bold text-[#0C1A3A]">
          {label}
        </span>
        <span className="text-[11px] font-semibold text-[#014BAA] truncate max-w-[190px]">
          {selectedEntry ? `${selectedEntry.city}, ${selectedEntry.state}` : value || 'Select hub'}
        </span>
      </div>

      {/* Selected Trigger / Toggle */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-labelledby={`${id}-label`}
        className="w-full rounded-xl border border-[#DDE4F0] bg-[#F5F7FB] hover:bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0C1A3A] flex items-center justify-between gap-2 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          <MapPin className="w-4 h-4 text-[#014BAA] shrink-0" aria-hidden="true" />
          <span className="truncate">
            {selectedEntry ? selectedEntry.hub : value || 'Choose Nigerian home hub'}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#4B5B7C] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {/* Inline Searchbar + Scrollable Locations Panel */}
      {open && (
        <div className="rounded-2xl border border-[#DDE4F0] bg-white shadow-lg p-2.5 space-y-2 z-20">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#014BAA] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id={id}
              type="search"
              aria-label={label}
              data-no-validate="true"
              placeholder={placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] bg-[#F5F7FB] pl-9 pr-3 py-2 text-xs font-medium text-[#0C1A3A] focus:bg-white focus:outline-none"
            />
          </div>

          <div
            className="max-h-44 overflow-y-auto divide-y divide-[#F1F5F9]"
            role="listbox"
            aria-label="Nigerian home hub locations"
          >
            {filtered.length === 0 ? (
              <div className="p-3 text-center space-y-2">
                <p className="text-xs text-[#4B5B7C]">
                  No listed hub matched &ldquo;{query}&rdquo;.
                </p>
                {allowCustom && query.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange(query.trim());
                      setQuery('');
                      setOpen(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#082052] text-white text-xs font-bold cursor-pointer"
                  >
                    Use &ldquo;{query.trim()}&rdquo; as Home Hub
                  </button>
                )}
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected =
                  (allowCustom ? value === item.hub : value === item.city) ||
                  selectedEntry?.city === item.city;
                return (
                  <button
                    key={`${item.state}-${item.city}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => choose(item)}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EBF2FF] text-[#082052] font-bold'
                        : 'hover:bg-[#F5F7FB] text-[#0C1A3A]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold truncate">{item.hub}</p>
                      <p className="text-[11px] text-[#4B5B7C]">{item.state} State</p>
                    </div>
                    {isSelected && (
                      <CheckCircle2 className="w-4 h-4 text-[#014BAA] shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {allowCustom && query.trim() && filtered.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onChange(query.trim());
                setQuery('');
                setOpen(false);
              }}
              className="w-full py-1.5 rounded-lg border border-dashed border-[#014BAA] text-[#014BAA] text-[11px] font-bold hover:bg-[#EBF2FF]/50 cursor-pointer"
            >
              Use custom terminal &ldquo;{query.trim()}&rdquo;
            </button>
          )}
        </div>
      )}
    </div>
  );
}
