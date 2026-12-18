import L from 'leaflet';

/** Hazards a driver can report. The keys match the server's HAZARD_TYPES. */
export const HAZARDS = {
  pothole: {
    emoji: '🕳️', en: 'Pothole', kn: 'ಗುಂಡಿ', adviceEn: 'Slow down.', adviceKn: 'ನಿಧಾನವಾಗಿ ಹೋಗಿ.',
  },
  speed_breaker: {
    emoji: '〰️', en: 'Unmarked speed breaker', kn: 'ಗುರುತಿಲ್ಲದ speed breaker', adviceEn: 'Slow down.', adviceKn: 'ನಿಧಾನವಾಗಿ ಹೋಗಿ.',
  },
  cattle: {
    emoji: '🐄', en: 'Cattle on the road', kn: 'ರಸ್ತೆಯಲ್ಲಿ ದನ', adviceEn: 'Slow down and be ready to stop.', adviceKn: 'ನಿಧಾನವಾಗಿ ಹೋಗಿ, ನಿಲ್ಲಿಸಲು ಸಿದ್ಧರಾಗಿರಿ.',
  },
  waterlogging: {
    emoji: '🌊', en: 'Water on the road', kn: 'ರಸ್ತೆಯಲ್ಲಿ ನೀರು', adviceEn: 'Slow down or take another road.', adviceKn: 'ನಿಧಾನವಾಗಿ ಹೋಗಿ ಅಥವಾ ಬೇರೆ ದಾರಿ ಹಿಡಿಯಿರಿ.',
  },
  wrong_side: {
    emoji: '⛔', en: 'Wrong-side vehicle', kn: 'ತಪ್ಪು ದಿಕ್ಕಿನ ವಾಹನ', adviceEn: 'Slow down and keep left.', adviceKn: 'ನಿಧಾನವಾಗಿ, ಎಡಕ್ಕೆ ಹೋಗಿ.',
  },
};

const icons = Object.fromEntries(Object.entries(HAZARDS).map(([type, { emoji }]) => [type, L.divIcon({
  className: '',
  html: `<div class="hazard-marker">${emoji}</div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
})]));

export const hazardIcon = (type) => icons[type];

/** Time since a report, e.g. "5 min". */
export function hazardAge(reportedAt) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(reportedAt).getTime()) / 60000));
  if (minutes < 60) return `${minutes} ನಿಮಿಷ · ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ಗಂಟೆ · ${hours} h`;
  const days = Math.round(hours / 24);
  return `${days} ದಿನ · ${days} d`;
}
