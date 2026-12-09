import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { buildCorridorSkeleton } from '../data/nigeriaLocations';

export function useLiveCorridor(origin, destination) {
  const { fetchLiveCorridor } = useApp();
  const [liveCorridor, setLiveCorridor] = useState(null);
  const [loading, setLoading] = useState(Boolean(origin && destination));

  useEffect(() => {
    if (!origin || !destination) return undefined;
    let cancelled = false;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetchLiveCorridor(origin, destination);
        if (!cancelled && res) setLiveCorridor(res);
      } catch {
        // Keep skeleton while upstream data is unavailable
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [origin, destination, fetchLiveCorridor]);

  const origName = origin || 'Lagos';
  const destName = destination || 'Ibadan';
  const skeleton = buildCorridorSkeleton(origName, destName);

  if (
    liveCorridor &&
    liveCorridor.origin?.toLowerCase() === origName.toLowerCase() &&
    liveCorridor.destination?.toLowerCase() === destName.toLowerCase()
  ) {
    return { corridor: liveCorridor, loading };
  }

  return { corridor: skeleton, loading };
}
