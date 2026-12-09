import { useState } from 'react';
import { CloudRain, AlertTriangle, CheckCircle2, MapPin, Fuel } from 'lucide-react';

/**
 * Interactive Corridor Waypoint Map.
 * Built behind a provider-agnostic CorridorMapAdapter interface so Google Maps
 * JS API can be plugged in once API credentials and backend telemetry are wired.
 */
export function CorridorMap({
  corridor,
  liveProgress = null,
  compact = false,
}) {
  const waypoints = corridor?.waypoints || [];
  const [selectedId, setSelectedId] = useState(
    () => waypoints[1]?.id || waypoints[0]?.id || ''
  );

  const activeWp =
    waypoints.find((w) => w.id === selectedId) || waypoints[0] || null;

  const badgeTone = (status) => {
    if (status === 'Critical') return 'bg-red-100 text-[#B3261E] border-red-200';
    if (status === 'Caution') return 'bg-amber-100 text-[#8A4E05] border-amber-200';
    return 'bg-emerald-100 text-[#0F7855] border-emerald-200';
  };

  return (
    <div className="rounded-2xl border border-[#DDE4F0] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#F5F7FB] border-b border-[#DDE4F0]">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#014BAA]" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#082052]">
            Live GPS Tracker · {corridor.origin} → {corridor.destination}
          </span>
          
        </div>
        <span className="text-[11px] font-medium text-[#4B5B7C]">
          Click or hover a checkpoint for details ({corridor.distanceKm} km · {corridor.durationLabel})
        </span>
      </div>

      <div className="relative bg-gradient-to-br from-[#F0F5FF] via-[#F8FAFD] to-[#E9F0FC] p-3">
        <svg
          viewBox="0 0 580 250"
          className={`w-full ${compact ? 'h-44' : 'h-56 sm:h-64'} select-none`}
          role="group"
          aria-label={`Corridor route map from ${corridor.origin} to ${corridor.destination}`}
        >
          <defs>
            <pattern id="ts-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path
                d="M 28 0 L 0 0 0 28"
                fill="none"
                stroke="#DDE4F0"
                strokeWidth="0.7"
                opacity="0.75"
              />
            </pattern>
            <linearGradient id="ts-route-line" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#082052" />
              <stop offset="55%" stopColor="#014BAA" />
              <stop offset="100%" stopColor="#0F7855" />
            </linearGradient>
          </defs>

          <rect width="580" height="250" rx="14" fill="url(#ts-grid)" />

          {/* Topographic decorative bands */}
          <path
            d="M0 190 Q160 155 310 175 T580 120"
            fill="none"
            stroke="#C7DAFF"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Corridor primary & secondary arcs */}
          {waypoints.length >= 2 && (
            <>
              <path
                d={`M ${waypoints.map((w) => `${w.x} ${w.y}`).join(' L ')}`}
                fill="none"
                stroke="#D1DCF0"
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={`M ${waypoints.map((w) => `${w.x} ${w.y}`).join(' L ')}`}
                fill="none"
                stroke="url(#ts-route-line)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Live transit vehicle marker when active */}
          {typeof liveProgress === 'number' && liveProgress > 0 && waypoints.length >= 2 && (
            (() => {
              const ratio = Math.min(1, Math.max(0, liveProgress / 100));
              const start = waypoints[0];
              const end = waypoints[waypoints.length - 1];
              const vx = start.x + (end.x - start.x) * ratio;
              const vy = start.y + (end.y - start.y) * ratio;
              return (
                <g transform={`translate(${vx}, ${vy})`}>
                  <circle r="14" fill="#0F7855" opacity="0.2">
                    <animate attributeName="r" values="10;18;10" dur="2s" repeatCount="indefinite" />
                  </circle>
                  <circle r="6.5" fill="#0F7855" stroke="#ffffff" strokeWidth="2.5" />
                </g>
              );
            })()
          )}

          {/* Waypoint interactive pins */}
          {waypoints.map((wp, idx) => {
            const isSelected = activeWp?.id === wp.id;
            const fill =
              wp.status === 'Caution'
                ? '#D97706'
                : wp.status === 'Critical'
                ? '#B3261E'
                : idx === 0
                ? '#082052'
                : idx === waypoints.length - 1
                ? '#0F7855'
                : '#014BAA';

            return (
              <g
                key={wp.id}
                transform={`translate(${wp.x}, ${wp.y})`}
                onClick={() => setSelectedId(wp.id)}
                onMouseEnter={() => setSelectedId(wp.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Select waypoint ${wp.name}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(wp.id);
                  }
                }}
              >
                {isSelected && (
                  <circle r="18" fill={fill} opacity="0.18" />
                )}
                <circle
                  r={isSelected ? '9' : '7'}
                  fill={fill}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <g transform="translate(0, -18)">
                  <rect
                    x="-54"
                    y="-22"
                    width="108"
                    height="22"
                    rx="7"
                    fill={isSelected ? '#082052' : '#FFFFFF'}
                    stroke={isSelected ? '#082052' : '#DDE4F0'}
                    strokeWidth="1"
                  />
                  <text
                    textAnchor="middle"
                    y="-8"
                    fontSize="10.5"
                    fontWeight="700"
                    fill={isSelected ? '#FFFFFF' : '#0C1A3A'}
                  >
                    {wp.name.length > 16 ? `${wp.name.slice(0, 15)}…` : wp.name}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Accessible Waypoint Pills Strip */}
      <div className="px-4 py-2.5 border-t border-[#DDE4F0] bg-[#F5F7FB] flex flex-wrap gap-1.5" role="group" aria-label="Corridor waypoints">
        {waypoints.map((wp) => {
          const active = activeWp?.id === wp.id;
          return (
            <button
              key={wp.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedId(wp.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#082052] text-white border-[#082052]'
                  : 'bg-white border-[#DDE4F0] text-[#4B5B7C] hover:text-[#0C1A3A]'
              }`}
            >
              {wp.name} ({wp.km} km)
            </button>
          );
        })}
      </div>

      {/* Selected Waypoint Inspector Card */}
      {activeWp && (
        <div className="p-4 border-t border-[#DDE4F0] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[#0C1A3A]">
                {activeWp.name}
              </span>
              <span className="text-xs text-[#4B5B7C]">
                ({activeWp.city} · {activeWp.km} km mark)
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badgeTone(
                  activeWp.status
                )}`}
              >
                {activeWp.status === 'Caution' ? (
                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                )}
                {activeWp.status}
              </span>
            </div>
            <p className="text-xs text-[#4B5B7C]">{activeWp.roadwork}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#0C1A3A] shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F7FB] px-2.5 py-1.5 font-medium border border-[#DDE4F0]">
              <CloudRain className="w-3.5 h-3.5 text-[#014BAA]" aria-hidden="true" />
              {activeWp.weather}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F7FB] px-2.5 py-1.5 font-medium border border-[#DDE4F0]">
              <Fuel className="w-3.5 h-3.5 text-[#0F7855]" aria-hidden="true" />
              {activeWp.restStop}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
