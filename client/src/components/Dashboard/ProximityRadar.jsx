import React from 'react';
import { getRiskColor } from '../../utils/helpers';
import './ProximityRadar.css';

export default function ProximityRadar({ nearbyVehicles = [], riskLevel = 'low' }) {
  const radarColor = getRiskColor(riskLevel);

  const mapToRadar = (vehicles) => {
    return vehicles.slice(0, 8).map((v, i) => {
      const maxDist = 500;
      const normDist = Math.min(v.distance || 100, maxDist) / maxDist;
      const angle = (i / Math.max(vehicles.length, 1)) * 2 * Math.PI - Math.PI / 2;
      const r = 30 + normDist * 50;
      return {
        x: 90 + r * Math.cos(angle),
        y: 90 + r * Math.sin(angle),
        dist: v.distance || 0,
        id: v.vehicleId || i,
      };
    });
  };

  const dots = mapToRadar(nearbyVehicles);

  return (
    <div className="radar">
      <h4 className="radar__title">Proximity Radar</h4>
      <svg className="radar__svg" width="180" height="180" viewBox="0 0 180 180">
        <g className="radar__scope">
          {/* Rings */}
          {[70, 50, 30].map((r) => (
            <circle key={r} cx="90" cy="90" r={r} fill="none"
              stroke="var(--radar-ring)" strokeWidth="1" strokeDasharray="4 3" />
          ))}
          {/* Cross lines */}
          <line x1="90" y1="20" x2="90" y2="160" stroke="var(--radar-cross)" strokeWidth="0.5" />
          <line x1="20" y1="90" x2="160" y2="90" stroke="var(--radar-cross)" strokeWidth="0.5" />
          {/* Center dot */}
          <circle className="radar__me" cx="90" cy="90" r="5" fill="#3b82f6" />
          {/* Sweep */}
          <circle className="radar__sweep" cx="90" cy="90" r="68" fill="none"
            stroke={radarColor} strokeWidth="1" opacity="0.3"
            strokeDasharray="30 185" style={{ animation: 'spin 3s linear infinite', transformOrigin: '90px 90px' }} />
          {/* Nearby vehicle dots */}
          {dots.map((d) => (
            <g key={d.id}>
              <circle cx={d.x} cy={d.y} r="4" fill={radarColor} opacity="0.9" />
              <circle cx={d.x} cy={d.y} r="8" fill={radarColor} opacity="0.2">
                <animate attributeName="r" values="4;12;4" dur="2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.3;0;0.3" dur="2s" repeatCount="indefinite" />
              </circle>
            </g>
          ))}
        </g>
        {/* Labels */}
        <text className="radar__n" x="90" y="16" textAnchor="middle">N</text>
        <text className="radar__e" x="164" y="94" textAnchor="middle">E</text>
        <text className="radar__s" x="90" y="176" textAnchor="middle">S</text>
        <text className="radar__w" x="16" y="94" textAnchor="middle">W</text>
      </svg>
      <div className="radar__count">
        {nearbyVehicles.length === 1 ? '1 vehicle detected' : `${nearbyVehicles.length} vehicles detected`}
      </div>
    </div>
  );
}
