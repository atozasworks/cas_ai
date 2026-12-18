import React, { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { hazardIcon } from '../../utils/hazards';
import HazardInfo from './HazardInfo';

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
const INDIA_CENTER = [20.5937, 78.9629];

const dot = (color, size) => L.divIcon({
  className: '',
  html: `<div style="width:${size}px;height:${size}px;background:${color};border:3px solid white;border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.45);"></div>`,
  iconSize: [size, size],
  iconAnchor: [size / 2, size / 2],
});
const savedSpotIcon = dot('#b91c1c', 18);
const pendingSpotIcon = dot('#f59e0b', 20);
const newSpotIcon = dot('#2563eb', 24);

/** Tapping the map picks the place for the new black spot. */
function MapClickPicker({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function MapRecenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, Math.max(map.getZoom(), 15), { animate: true });
  }, [center, map]);
  return null;
}

const spotMarker = (spot, icon) => (
  <Marker key={spot.id} position={[spot.latitude, spot.longitude]} icon={icon}>
    <Popup>{spot.name}{spot.reason ? ` — ${spot.reason}` : ''}</Popup>
  </Marker>
);

/**
 * Map for choosing a black spot. Red = approved, orange = waiting for
 * approval, blue = the place being picked now. Hazards show their own symbol.
 */
export default function BlackSpotMap({ center, onPick, picked, spots = [], pending = [], hazards = [], onHazardChange }) {
  return (
    <div className="settings-blackspot__map">
      <MapContainer center={center || INDIA_CENTER} zoom={center ? 15 : 5} style={{ width: '100%', height: '100%' }}>
        <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} maxZoom={19} referrerPolicy="strict-origin-when-cross-origin" />
        <MapClickPicker onPick={onPick} />
        <MapRecenter center={center} />
        {spots.map((s) => spotMarker(s, savedSpotIcon))}
        {pending.map((s) => spotMarker(s, pendingSpotIcon))}
        {hazards.map((h) => (
          <Marker key={h.id} position={[h.latitude, h.longitude]} icon={hazardIcon(h.type)}>
            <Popup><HazardInfo hazard={h} onChange={onHazardChange} /></Popup>
          </Marker>
        ))}
        {picked && <Marker position={picked} icon={newSpotIcon} />}
      </MapContainer>
    </div>
  );
}
