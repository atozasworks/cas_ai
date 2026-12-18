import React from 'react';
import { getRiskColor } from '../../utils/helpers';

export default function RiskMeter({ riskScore = 0, riskLevel = 'low' }) {
  const color = getRiskColor(riskLevel);
  // 0 points to the left end of the arc, 100 to the right end.
  const angle = (Math.min(100, Math.max(0, riskScore)) / 100) * 180 - 180;

  return (
    <div style={styles.container}>
      <svg width="200" height="120" viewBox="0 0 200 120">
        <defs>
          <linearGradient id="meterGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset="50%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>
        {/* Background arc */}
        <path
          d="M 20 110 A 80 80 0 0 1 180 110"
          fill="none"
          stroke="var(--bg-tertiary)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Colored arc */}
        <path
          d="M 20 110 A 80 80 0 0 1 180 110"
          fill="none"
          stroke="url(#meterGrad)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${(riskScore / 100) * 251.2} 251.2`}
        />
        {/* Needle */}
        <line
          x1="100" y1="110"
          x2={100 + 60 * Math.cos((angle * Math.PI) / 180)}
          y2={110 + 60 * Math.sin((angle * Math.PI) / 180)}
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="100" cy="110" r="6" fill={color} />
      </svg>
      <div style={styles.title}>Risk level</div>
      <div style={{ ...styles.level, color }}>{riskLevel}</div>
      <div style={styles.detail}>{riskScore}/100</div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '8px 0',
  },
  title: { marginTop: 6, fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)' },
  level: { fontSize: 28, fontWeight: 800, lineHeight: 1.4, textTransform: 'capitalize' },
  detail: { fontSize: 13, color: 'var(--text-muted)' },
};
