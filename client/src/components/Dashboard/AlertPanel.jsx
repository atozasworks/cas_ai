import React from 'react';
import { getRiskColor, getRiskBadgeClass, formatDistance } from '../../utils/helpers';
import { FiAlertTriangle, FiNavigation, FiInfo } from 'react-icons/fi';

/** A card of the home page; its look is in DashboardPage.css. */
export default function AlertPanel({ riskData }) {
  if (!riskData || riskData.riskLevel === 'low') {
    return (
      <div className="dash-card alert-panel alert-panel--clear">
        <div className="alert-panel__icon" aria-hidden="true">
          <FiNavigation />
        </div>
        <div className="alert-panel__copy">
          <h3 className="alert-panel__title">All Clear</h3>
          <p className="alert-panel__text">
            No immediate threats detected. Drive safely.
          </p>
        </div>
      </div>
    );
  }

  const isHigh = riskData.riskLevel === 'high';

  return (
    <div
      className="dash-card alert-panel"
      style={{
        borderColor: getRiskColor(riskData.riskLevel),
        animation: isHigh ? 'emergencyFlash 1s ease infinite' : 'none',
      }}
    >
      <div className="alert-panel__head">
        <FiAlertTriangle style={{ color: getRiskColor(riskData.riskLevel), fontSize: 20 }} />
        <span className={`badge ${getRiskBadgeClass(riskData.riskLevel)}`}>
          {riskData.riskLevel?.toUpperCase()} RISK
        </span>
        <span className="alert-panel__score">Score: {riskData.finalRisk}</span>
      </div>

      <div className="alert-panel__action">
        <strong style={{ color: getRiskColor(riskData.riskLevel), fontSize: 16 }}>
          {riskData.actionLabel || riskData.action}
        </strong>
      </div>

      {riskData.explanation && (
        <div className="alert-panel__why">
          <FiInfo />
          <p>{riskData.explanation}</p>
        </div>
      )}

      {riskData.assessments?.length > 0 && (
        <div className="alert-panel__details">
          {riskData.assessments.slice(0, 3).map((a, i) => (
            <div key={i} className="alert-panel__detail">
              <span className="alert-panel__detail-label">Vehicle {i + 1}</span>
              <span className="alert-panel__detail-value">
                {formatDistance(a.components?.distance || 0)} | Risk: {a.riskScore}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
