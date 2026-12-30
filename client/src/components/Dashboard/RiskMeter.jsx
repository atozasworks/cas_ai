import React from 'react';

// The gauge is a 160° arc. Its drawing box is 208 x 92.
const CX = 104;
const CY = 100;
const RADIUS = 94;
const START_DEG = 190;
const SWEEP_DEG = 160;
const ARC_LENGTH = (RADIUS * SWEEP_DEG * Math.PI) / 180;

/** The part of the arc that lights up for each level, as shares of the arc. Only a picture: the server decides the level. */
const ZONES = {
  low: [0, 0.3],
  medium: [0.3, 0.6],
  high: [0.6, 1],
};

const pointAt = (share) => {
  const angle = ((START_DEG + SWEEP_DEG * share) * Math.PI) / 180;
  return { x: CX + RADIUS * Math.cos(angle), y: CY + RADIUS * Math.sin(angle) };
};

const ARC_PATH = (() => {
  const from = pointAt(0);
  const to = pointAt(1);
  return `M ${from.x.toFixed(2)} ${from.y.toFixed(2)} A ${RADIUS} ${RADIUS} 0 0 1 ${to.x.toFixed(2)} ${to.y.toFixed(2)}`;
})();

export default function RiskMeter({ riskScore = 0, riskLevel = 'low' }) {
  // 0 is the left end of the arc, 100 the right end.
  const share = Math.min(100, Math.max(0, Number(riskScore) || 0)) / 100;
  const zone = ZONES[riskLevel];
  // The lit part always reaches the dot, even when the score is just outside its level's part.
  const from = zone ? Math.min(zone[0], share) : share;
  const to = zone ? Math.max(zone[1], share) : share;
  const knob = pointAt(share);

  return (
    <div className={`risk risk--${zone ? riskLevel : 'unknown'}`}>
      <svg className="risk__gauge" viewBox="0 0 208 92" aria-hidden="true">
        <path
          className="risk__track"
          d={ARC_PATH}
          fill="none"
          strokeWidth="11"
          strokeLinecap="round"
        />
        {to > from && (
          <path
            className="risk__zone"
            d={ARC_PATH}
            fill="none"
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={`${((to - from) * ARC_LENGTH).toFixed(2)} ${ARC_LENGTH.toFixed(2)}`}
            strokeDashoffset={(-from * ARC_LENGTH).toFixed(2)}
          />
        )}
        <circle className="risk__knob" cx={knob.x.toFixed(2)} cy={knob.y.toFixed(2)} r="8" />
      </svg>
      <div className="risk__label">Risk level</div>
      <div className="risk__level">{riskLevel}</div>
      <div className="risk__score">{riskScore}/100</div>
    </div>
  );
}
