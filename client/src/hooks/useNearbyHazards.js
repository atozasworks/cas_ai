import { useCallback, useEffect, useState } from 'react';
import { hazardAPI } from '../services/api';

const REFRESH_MS = 60000;

/** Hazards around a position, refreshed every minute and after about 5 km of driving. */
export function useNearbyHazards(latitude, longitude, radius = 25000) {
  const [hazards, setHazards] = useState([]);
  const ready = Number.isFinite(latitude) && Number.isFinite(longitude);
  const areaKey = ready ? `${(latitude * 20).toFixed(0)}:${(longitude * 20).toFixed(0)}` : null;

  const reload = useCallback(() => {
    if (!areaKey) return;
    hazardAPI.near(latitude, longitude, radius)
      .then((data) => setHazards(data.hazards || []))
      .catch(() => {});
    // The area, not every small movement, decides when to ask again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaKey, radius]);

  useEffect(() => {
    reload();
    const timer = setInterval(reload, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);

  return { hazards, reload };
}
