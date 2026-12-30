import React, { useState, useEffect } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { vehicleAPI } from '../../services/api';
import { useIsMobile } from '../../hooks/useIsMobile';
import TrackingMap from '../Map/TrackingMap';
import RiskMeter from './RiskMeter';
import ProximityRadar from './ProximityRadar';
import EscapeArrow from './EscapeArrow';
import AlertPanel from './AlertPanel';
import VehicleSelector from './VehicleSelector';
import AIAssistant from './AIAssistant';
import './DashboardPage.css';

export default function DashboardPage() {
  const { riskData, nearbyVehicles, behaviorAlert, activeVehicleId } = useSocket();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [vehicles, setVehicles] = useState([]);
  const [allMapVehicles, setAllMapVehicles] = useState([]);

  const loadVehicles = () => {
    vehicleAPI.getAll()
      .then((data) => setVehicles(data.vehicles || []))
      .catch(() => {});
  };

  const loadMapVehicles = () => {
    vehicleAPI.getAllForMap()
      .then((data) => setAllMapVehicles(data.vehicles || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadVehicles();
    loadMapVehicles();
    const interval = setInterval(() => {
      loadVehicles();
      loadMapVehicles();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const activeVehicle = vehicles.find(
    (v) => (v._id || v.id) === activeVehicleId
  );

  const riskLevel = riskData?.riskLevel || 'low';
  const riskScore = riskData?.finalRisk || 0;

  // One layout for every screen: two columns on a laptop, one column on a phone (see DashboardPage.css).
  return (
    <div className={`dash${isMobile ? ' mobile-root' : ''}`}>

      <div className={`dash__inner${isMobile ? ' mobile-main' : ''}`}>
        {/* Behavior Alert Banner */}
        {behaviorAlert && (
          <div className="dash__banner">
            <span className="dash__banner-mark">
              {behaviorAlert.type === 'hard_brake' ? '!!!' :
               behaviorAlert.type === 'sharp_turn' ? '!!!' :
               behaviorAlert.type === 'overspeed' ? '!!!' : '!!!'}
            </span>
            {behaviorAlert.message}
          </div>
        )}

        <div className="dash__grid">
          {/* Left Column: Map + Vehicles */}
          <div className="dash__col dash__col--main">
            <section className="dash-card dash-map">
              <TrackingMap
                controls
                userName={user?.name}
                activeVehicle={activeVehicle}
                vehicles={vehicles}
                allMapVehicles={allMapVehicles}
              />
            </section>
            <section className="dash-card dash-vehicles">
              <VehicleSelector />
            </section>
          </div>

          {/* Right Column: Risk Panel */}
          <div className="dash__col dash__col--side">
            <section className="dash-card dash-risk">
              <RiskMeter riskScore={riskScore} riskLevel={riskLevel} />
            </section>

            <AlertPanel riskData={riskData} />

            {/* Radar + Escape */}
            <div className="dash__pair">
              <section className="dash-card dash-radar">
                <ProximityRadar nearbyVehicles={nearbyVehicles} riskLevel={riskLevel} />
              </section>
              <section className="dash-card dash-escape">
                <EscapeArrow escapePath={riskData?.escapePath} riskLevel={riskLevel} />
              </section>
            </div>

            <section className="dash-card dash-ai">
              <AIAssistant />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
