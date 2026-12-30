import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { vehicleAPI } from '../../services/api';
import TrackingMap from '../Map/TrackingMap';
import ProximityRadar from '../Dashboard/ProximityRadar';
import VehicleSelector from '../Dashboard/VehicleSelector';
import { getRiskColor } from '../../utils/helpers';
import { formatSpeed } from '../../utils/helpers';
import { FiWifi, FiWifiOff, FiNavigation } from 'react-icons/fi';

export default function MobileTrackScreen() {
  const { riskData, nearbyVehicles, lastPosition, connected, activeVehicleId } = useSocket();
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [allMapVehicles, setAllMapVehicles] = useState([]);
  const [showVehicles, setShowVehicles] = useState(false);
  const [showRadar, setShowRadar] = useState(false);

  useEffect(() => {
    const load = () => {
      vehicleAPI.getAll()
        .then((data) => setVehicles(data.vehicles || []))
        .catch(() => {});
      vehicleAPI.getAllForMap()
        .then((data) => setAllMapVehicles(data.vehicles || []))
        .catch(() => {});
    };
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  const activeVehicle = vehicles.find((v) => (v._id || v.id) === activeVehicleId);
  const riskLevel = riskData?.riskLevel || 'low';
  const speed = lastPosition?.speed ?? 0;
  const color = getRiskColor(riskLevel);

  return (
    <div className="mobile-track-screen">
      <div className="mobile-track-map-wrap">
        <TrackingMap userName={user?.name} activeVehicle={activeVehicle} vehicles={vehicles} allMapVehicles={allMapVehicles} />
      </div>

      <div className="mobile-track-floating">
        <div className="mobile-track-speed-card">
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
              Speed
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>
              {formatSpeed(speed)}
            </div>
          </div>
          <span
            className="mobile-track-risk-badge"
            style={{
              background: `${color}20`,
              color,
            }}
          >
            {riskLevel}
          </span>
        </div>
        <div className="mobile-track-gps">
          {connected ? (
            <>
              <FiWifi style={{ color: '#22c55e', fontSize: 14 }} />
              <span>GPS Live</span>
            </>
          ) : (
            <>
              <FiWifiOff style={{ color: '#ef4444', fontSize: 14 }} />
              <span>Connecting...</span>
            </>
          )}
        </div>
      </div>

      <div className="mobile-track-fab-row">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowVehicles(!showVehicles)}
          style={{
            padding: '12px 20px',
            borderRadius: 12,
            fontSize: 14,
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)',
          }}
        >
          <FiNavigation style={{ marginRight: 6 }} />
          Vehicles
        </button>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => setShowRadar((prev) => !prev)}
          style={{
            padding: '12px 20px',
            borderRadius: 12,
            fontSize: 14,
            fontWeight: 600,
            background: 'var(--bg-overlay)',
            backdropFilter: 'blur(12px)',
            border: '1px solid var(--border-color)',
          }}
        >
          Radar
        </button>
      </div>

      {/* Drawn on the page itself (a portal), not inside the map's own layer:
          so they lie over the buttons that float on every page. */}
      {showRadar && createPortal(
        <div className="mobile-track-radar-overlay" onClick={() => setShowRadar(false)}>
          <div className="mobile-track-radar-float dash" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="mobile-track-radar-close"
              onClick={() => setShowRadar(false)}
              aria-label="Close radar"
            >
              X
            </button>
            <ProximityRadar nearbyVehicles={nearbyVehicles} riskLevel={riskLevel} />
          </div>
        </div>,
        document.body
      )}

      {showVehicles && createPortal(
        <div className="mobile-track-sheet dash">
          <div className="mobile-track-sheet__head">
            <h3>My Vehicles</h3>
            <button type="button" onClick={() => setShowVehicles(false)}>Close</button>
          </div>
          <VehicleSelector />
        </div>,
        document.body
      )}
    </div>
  );
}
