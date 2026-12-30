import React from 'react';
import { FiCornerUpRight } from 'react-icons/fi';
import { getDirectionArrow, getRiskColor } from '../../utils/helpers';

const POSITIONS = {
  front: { top: 2, left: '50%', transform: 'translateX(-50%)' },
  right: { top: '50%', right: 2, transform: 'translateY(-50%)' },
  back: { bottom: 2, left: '50%', transform: 'translateX(-50%)' },
  left: { top: '50%', left: 2, transform: 'translateY(-50%)' },
};

/** A card of the home page; its look is in DashboardPage.css. */
export default function EscapeArrow({ escapePath, riskLevel }) {
  if (!escapePath) {
    return (
      <div className="escape">
        <h4 className="escape__title">Escape Direction</h4>
        <div className="escape__clear">
          <span className="escape__clear-icon" aria-hidden="true"><FiCornerUpRight /></span>
          <span>All clear</span>
        </div>
      </div>
    );
  }

  const { safestDirection, directionRisks } = escapePath;
  const directions = ['front', 'right', 'back', 'left'];

  return (
    <div className="escape">
      <h4 className="escape__title">Escape Direction</h4>
      <div className="escape__compass">
        {directions.map((dir) => {
          const isSafe = dir === safestDirection;
          const risk = directionRisks?.[dir];

          return (
            <div
              key={dir}
              className={`escape__dir${isSafe ? ' is-safe' : ''}`}
              style={POSITIONS[dir]}
              title={`${dir}: danger=${risk?.dangerScore?.toFixed(0) || 0}, vehicles=${risk?.vehicleCount || 0}`}
            >
              {getDirectionArrow(dir)}
            </div>
          );
        })}
        <div
          className="escape__center"
          style={{
            background: getRiskColor(riskLevel),
            boxShadow: `0 0 12px ${getRiskColor(riskLevel)}40`,
          }}
        />
      </div>
      <div className="escape__go">
        Go {safestDirection.toUpperCase()}
      </div>
    </div>
  );
}
