import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bookmark,
  MapPin,
  Clock,
  Star,
  ArrowLeft,
  Plus,
  ShieldCheck,
  Search,
  Utensils,
  BedDouble,
  Fuel,
  Landmark,
  Compass,
  Store,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { TravelerShell } from '../components/TravelerShell';
import { useApp } from '../context/AppContext';
import { EXPLORE_PLACES, NIGERIAN_CITIES } from '../data/mockData';

const API_BASE = 'http://localhost:4000';

const CATEGORIES = [
  { id: 'All', label: 'All Places', icon: Compass },
  { id: 'Tourist Centers', label: 'Tourist Centers', icon: Compass },
  { id: 'Restaurants', label: 'Restaurants', icon: Utensils },
  { id: 'Hotels', label: 'Hotels', icon: BedDouble },
  { id: 'Gas Stations', label: 'Gas Stations', icon: Fuel },
  { id: 'Landmarks', label: 'Landmarks', icon: Landmark },
  { id: 'Other Locations', label: 'Other Locations', icon: Store },
];

const CATEGORY_STYLE = {
  Restaurants: { badge: 'bg-orange-50 text-orange-700 border-orange-200', headerBg: 'from-orange-600 to-amber-500', icon: Utensils },
  Hotels: { badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', headerBg: 'from-[#082052] to-[#014BAA]', icon: BedDouble },
  'Gas Stations': { badge: 'bg-emerald-50 text-[#0F7855] border-emerald-200', headerBg: 'from-emerald-700 to-teal-600', icon: Fuel },
  'Tourist Centers': { badge: 'bg-[#EBF2FF] text-[#014BAA] border-[#C7DAFF]', headerBg: 'from-[#014BAA] to-sky-600', icon: Compass },
  Landmarks: { badge: 'bg-purple-50 text-purple-700 border-purple-200', headerBg: 'from-slate-800 to-indigo-800', icon: Landmark },
  'Other Locations': { badge: 'bg-slate-100 text-[#0C1A3A] border-slate-200', headerBg: 'from-slate-700 to-slate-600', icon: Store },
};

export function ExplorePage() {
  const { savedPlaceIds, toggleSavePlace, openPlanDrawer } = useApp();
  const [category, setCategory] = useState('All');
  const [city, setCity] = useState('Lagos');
  const [queryInput, setQueryInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [livePlaces, setLivePlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const fetchRealPlaces = useCallback(async (cat, cty, q) => {
    setLoading(true);
    setFetchError('');
    try {
      const params = new URLSearchParams({
        category: cat,
        city: cty === 'All Nigeria' ? '' : cty,
        q: q || '',
      });
      const res = await fetch(`${API_BASE}/api/explore?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch live places');
      setLivePlaces(data.items || []);
    } catch (err) {
      setFetchError(err.message || 'Unable to load live places right now');
      setLivePlaces([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchRealPlaces(category, city, activeQuery);
    }, 0);
    return () => clearTimeout(t);
  }, [category, city, activeQuery, fetchRealPlaces]);

  const curatedTouristCenters = useMemo(() => {
    if (category !== 'All' && category !== 'Tourist Centers') return [];
    return EXPLORE_PLACES.map((p) => ({
      ...p,
      category: 'Tourist Centers',
      address: `${p.city}, ${p.state} · ${p.distanceFromLagos}`,
      source: 'Curated Guide',
    })).filter((p) => {
      const q = activeQuery.trim().toLowerCase();
      const matchesCity =
        city === 'All Nigeria' ||
        p.city.toLowerCase().includes(city.toLowerCase()) ||
        p.state.toLowerCase().includes(city.toLowerCase());
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q);
      return (q ? matchesQuery : matchesCity || category === 'Tourist Centers') && matchesQuery;
    });
  }, [category, city, activeQuery]);

  const combinedPlaces = useMemo(() => {
    const seen = new Set(curatedTouristCenters.map((p) => p.name.toLowerCase()));
    const filteredLive = livePlaces.filter((lp) => !seen.has((lp.name || '').toLowerCase()));
    return [...curatedTouristCenters, ...filteredLive];
  }, [curatedTouristCenters, livePlaces]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveQuery(queryInput);
  };

  return (
    <TravelerShell pageTitle="Explore Nigeria">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-[#0C1A3A]">Explore Real Locations Across Nigeria</h2>
            <p className="text-sm text-[#4B5B7C]">
              Live OpenStreetMap &amp; verified Nigerian guides across Restaurants, Hotels, Gas Stations, Tourist Centers, and Landmarks.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-[#0F7855] shrink-0">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Querying live OpenStreetMap...' : `${combinedPlaces.length} Real Locations`}
          </span>
        </div>

        {/* Searchbar + City Filter */}
        <form
          onSubmit={handleSearchSubmit}
          className="rounded-2xl bg-white border border-[#DDE4F0] p-3 flex flex-col sm:flex-row gap-2.5 shadow-sm"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#014BAA] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              name="exploreQuery"
              type="search"
              placeholder="Search restaurants, hotels, petrol stations, landmarks (e.g. Eko Hotel, TotalEnergies, Chicken Republic)..."
              value={queryInput}
              onChange={(e) => {
                setQueryInput(e.target.value);
                if (!e.target.value) setActiveQuery('');
              }}
              className="w-full rounded-xl border border-[#DDE4F0] bg-[#F5F7FB] pl-10 pr-4 py-2.5 text-sm font-medium text-[#0C1A3A] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by Nigerian city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="rounded-xl border border-[#DDE4F0] bg-white px-3.5 py-2.5 text-sm font-bold text-[#0C1A3A]"
          >
            <option value="All Nigeria">All Nigeria</option>
            {NIGERIAN_CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#014BAA] text-white text-xs font-bold hover:bg-[#0029FF] cursor-pointer shrink-0"
          >
            Search Places
          </button>
        </form>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter locations by category">
          {CATEGORIES.map((cat) => {
            const CIcon = cat.icon;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#082052] text-white border-[#082052]'
                    : 'bg-white border-[#DDE4F0] text-[#4B5B7C] hover:bg-[#F5F7FB]'
                }`}
              >
                <CIcon className="w-3.5 h-3.5" aria-hidden="true" />
                {cat.label}
              </button>
            );
          })}
        </div>

        {fetchError && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-semibold text-[#8A4E05]">
            Live OpenStreetMap note: {fetchError}. Showing available verified locations.
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && combinedPlaces.length === 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="rounded-2xl bg-white border border-[#DDE4F0] h-72 animate-pulse p-5 space-y-4">
                <div className="h-32 rounded-xl bg-slate-200" />
                <div className="h-4 w-2/3 rounded bg-slate-200" />
                <div className="h-3 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : combinedPlaces.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DDE4F0] p-12 text-center space-y-2">
            <p className="text-base font-extrabold text-[#0C1A3A]">No real places matched that search</p>
            <p className="text-xs text-[#4B5B7C]">
              Try searching another Nigerian city or switching category tabs (Restaurants, Hotels, Gas Stations, Landmarks).
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {combinedPlaces.map((place) => {
              const saved = savedPlaceIds.includes(place.id);
              const meta = CATEGORY_STYLE[place.category] || CATEGORY_STYLE['Other Locations'];
              const CatIcon = meta.icon;

              return (
                <article
                  key={place.id}
                  className="rounded-2xl bg-white border border-[#DDE4F0] overflow-hidden flex flex-col justify-between hover:border-[#014BAA] transition-colors"
                >
                  <div>
                    <div className="relative h-44 overflow-hidden bg-slate-100">
                      {place.image ? (
                        <img
                          src={place.image}
                          alt={place.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className={`w-full h-full bg-gradient-to-br ${meta.headerBg} text-white p-5 flex flex-col justify-between`}>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold">
                              <CatIcon className="w-3.5 h-3.5" aria-hidden="true" />
                              {place.osmType || place.category}
                            </span>
                          </div>
                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-white/80 font-bold">
                              {place.source}
                            </p>
                            <p className="text-lg font-extrabold leading-tight line-clamp-2 mt-0.5">
                              {place.name}
                            </p>
                          </div>
                        </div>
                      )}

                      {place.image && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#082052]/85 text-white text-[11px] font-bold">
                          {place.category}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleSavePlace(place.id)}
                        aria-label={saved ? `Unsave ${place.name}` : `Save ${place.name}`}
                        className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow cursor-pointer ${
                          saved
                            ? 'bg-[#014BAA] text-white'
                            : 'bg-white/90 text-[#0C1A3A] hover:bg-white'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#4B5B7C]">
                        <span className="inline-flex items-center gap-1 font-semibold truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#014BAA] shrink-0" aria-hidden="true" />
                          {place.city}{place.state && place.state !== place.city ? `, ${place.state}` : ''}
                        </span>
                        {place.rating ? (
                          <span className="inline-flex items-center gap-1 font-bold text-amber-600 shrink-0">
                            <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                            {place.rating}
                          </span>
                        ) : (
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${meta.badge}`}>
                            {place.category}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-extrabold text-[#0C1A3A] line-clamp-1">{place.name}</h3>
                      <p className="text-xs text-[#4B5B7C] line-clamp-2">
                        {place.summary || place.address}
                      </p>
                      {place.lat && place.lon && (
                        <p className="text-[11px] font-mono text-[#4B5B7C]">
                          GPS: {Number(place.lat).toFixed(4)}, {Number(place.lon).toFixed(4)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 flex items-center gap-2">
                    {place.mapUrl ? (
                      <a
                        href={place.mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1 py-2.5 rounded-xl border border-[#DDE4F0] text-xs font-bold text-[#0C1A3A] hover:bg-[#F5F7FB]"
                      >
                        Map
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        to={`/explore/${place.id}`}
                        className="flex-1 text-center py-2.5 rounded-xl border border-[#DDE4F0] text-xs font-bold text-[#0C1A3A] hover:bg-[#F5F7FB]"
                      >
                        Details
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => openPlanDrawer({ destination: place.city || 'Lagos' })}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-2.5 rounded-xl bg-[#014BAA] text-white text-xs font-bold hover:bg-[#0029FF] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Plan trip here
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </TravelerShell>
  );
}

export function ExploreDetailPage() {
  const { placeId } = useParams();
  const { savedPlaceIds, toggleSavePlace, openPlanDrawer } = useApp();
  const place = EXPLORE_PLACES.find((p) => p.id === placeId) || EXPLORE_PLACES[0];
  const saved = savedPlaceIds.includes(place.id);

  return (
    <TravelerShell pageTitle={place.name}>
      <div className="max-w-4xl space-y-6">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Explore
        </Link>

        <div className="rounded-3xl bg-white border border-[#DDE4F0] overflow-hidden shadow-sm">
          <div className="relative h-64 sm:h-80 bg-slate-200">
            <img src={place.image} alt={place.name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#082052]/90 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 text-white flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-200">
                  {place.category} · {place.state}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">{place.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => openPlanDrawer({ destination: place.city })}
                className="px-5 py-3 rounded-xl bg-white text-[#082052] text-xs font-extrabold hover:bg-blue-50 cursor-pointer"
              >
                Plan trip to {place.city}
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#0C1A3A]">
                <span className="px-3 py-1.5 rounded-xl bg-[#F5F7FB] border border-[#DDE4F0]">
                  <Clock className="w-3.5 h-3.5 inline mr-1 text-[#014BAA]" aria-hidden="true" />
                  Best time: {place.bestTime}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-[#F5F7FB] border border-[#DDE4F0]">
                  Entry est.: {place.entryEstimate === 0 ? 'Free' : `₦${place.entryEstimate.toLocaleString()}`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => toggleSavePlace(place.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                  saved
                    ? 'bg-[#EBF2FF] border-[#014BAA] text-[#014BAA]'
                    : 'bg-white border-[#DDE4F0] text-[#0C1A3A]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                {saved ? 'Saved' : 'Save place'}
              </button>
            </div>

            <p className="text-sm text-[#4B5B7C] leading-relaxed">{place.summary}</p>

            <div>
              <h3 className="text-sm font-extrabold text-[#0C1A3A] mb-2">Highlights</h3>
              <div className="flex flex-wrap gap-2">
                {place.highlights.map((h) => (
                  <span
                    key={h}
                    className="px-3 py-1.5 rounded-xl bg-[#F5F7FB] border border-[#DDE4F0] text-xs font-semibold text-[#0C1A3A]"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-xs text-[#0F7855]">
              <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-bold">Traveler Safety Tip</p>
                <p className="mt-0.5 text-[#0C1A3A]">{place.safetyNote}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </TravelerShell>
  );
}
