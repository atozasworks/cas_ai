import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { vehicleAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { FiTruck, FiPlay, FiSquare, FiPlus, FiTrash2 } from 'react-icons/fi';
import { FaAmbulance, FaBicycle, FaBus, FaCarSide, FaMotorcycle, FaTruck } from 'react-icons/fa';
import toast from 'react-hot-toast';
import SearchableDropdown from '../Common/SearchableDropdown';
import {
  VEHICLE_TYPE_LABELS,
  VEHICLE_TYPE_VALUE_BY_LABEL,
  VEHICLE_TYPE_LABEL_BY_VALUE,
  getMakesForType,
  getModelsForTypeAndMake,
} from '../../data/vehicleCatalog';
import './VehicleSelector.css';
import { tr } from '../../i18n';

/** The picture beside a vehicle on the home page. */
const TYPE_ICONS = {
  car: FaCarSide,
  truck: FaTruck,
  motorcycle: FaMotorcycle,
  bus: FaBus,
  bicycle: FaBicycle,
  emergency: FaAmbulance,
};

const EMPTY_VEHICLE = { plateNumber: '', type: '', make: '', model: '', phone: '' };

// Standard Indian format (KA19AB1234) or Bharat series (22BH1234AA)
const PLATE_REGEX = /^([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$/;

const sanitizePlate = (value) =>
  (value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);

export default function VehicleSelector() {
  const [vehicles, setVehicles] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newVehicle, setNewVehicle] = useState(EMPTY_VEHICLE);
  const { activeVehicleId, startTracking, stopTracking } = useSocket();

  const loadVehicles = useCallback(async () => {
    try {
      const data = await vehicleAPI.getAll();
      setVehicles(data.vehicles || []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  useEffect(() => {
    if (showAdd) {
      loadVehicles();
    }
  }, [showAdd, loadVehicles]);

  const makeOptions = useMemo(
    () => getMakesForType(newVehicle.type),
    [newVehicle.type]
  );

  const modelOptions = useMemo(
    () => getModelsForTypeAndMake(newVehicle.type, newVehicle.make),
    [newVehicle.type, newVehicle.make]
  );

  const handleTypeChange = (label) => {
    setNewVehicle({
      ...newVehicle,
      type: VEHICLE_TYPE_VALUE_BY_LABEL[label] || '',
      make: '',
      model: '',
    });
  };

  const handleMakeChange = (make) => {
    setNewVehicle({
      ...newVehicle,
      make,
      model: '',
    });
  };

  const handleModelChange = (model) => {
    setNewVehicle({
      ...newVehicle,
      model,
    });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!PLATE_REGEX.test(newVehicle.plateNumber)) {
      toast.error('Enter a valid registration number (e.g. KA19AB1234)');
      return;
    }
    try {
      await vehicleAPI.create(newVehicle);
      toast.success('Vehicle added');
      setNewVehicle(EMPTY_VEHICLE);
      setShowAdd(false);
      loadVehicles();
    } catch (err) {
      toast.error(err?.message || 'Failed to add vehicle');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(tr('Are you sure you want to delete this vehicle?'))) return;
    try {
      await vehicleAPI.remove(id);
      toast.success('Vehicle deleted');
      if (activeVehicleId === id) stopTracking();
      loadVehicles();
    } catch (err) {
      toast.error(err?.message || 'Failed to delete vehicle');
    }
  };

  const typeLabel = VEHICLE_TYPE_LABEL_BY_VALUE[newVehicle.type] || '';

  const makeHint = !newVehicle.type ? 'Select Vehicle Type first' : 'No makes found';
  const modelHint = !newVehicle.make ? 'Select Make first' : 'No models found';

  return (
    <div className="vehicles">
      <div className="vehicles__head">
        <h4 className="vehicles__title"><FiTruck /> Vehicles</h4>
        <button onClick={() => setShowAdd(!showAdd)} className="vehicles__add">
          <FiPlus /> Add
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="vehicle-add-form">
          <SearchableDropdown
            options={VEHICLE_TYPE_LABELS}
            value={typeLabel}
            onChange={handleTypeChange}
            placeholder="Select Vehicle Type"
            required
          />

          <SearchableDropdown
            options={makeOptions}
            value={newVehicle.make}
            onChange={handleMakeChange}
            placeholder="Select Make"
            required
            emptyMessage={makeHint}
          />

          <SearchableDropdown
            options={modelOptions}
            value={newVehicle.model}
            onChange={handleModelChange}
            placeholder="Select Model"
            required
            emptyMessage={modelHint}
          />

          <input
            type="text"
            placeholder="Plate Number (e.g. KA19AB1234)"
            value={newVehicle.plateNumber}
            onChange={(e) => setNewVehicle({ ...newVehicle, plateNumber: sanitizePlate(e.target.value) })}
            required
            pattern="([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})"
            title="Enter a valid registration number, e.g. KA19AB1234"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={10}
            className="vehicle-add-form__input vehicle-add-form__input--plate"
          />

          <input
            type="tel"
            placeholder="Phone Number"
            value={newVehicle.phone}
            onChange={(e) => setNewVehicle({ ...newVehicle, phone: e.target.value })}
            required
            pattern="[0-9+\\-\\s]{7,15}"
            title="Enter a valid phone number"
            className="vehicle-add-form__input"
          />
          {newVehicle.type === 'emergency' && (
            <p className="vehicles__note">
              An ambulance can ask drivers to give way only after the admin approves it.
            </p>
          )}
          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '8px 0' }}>
            Save Vehicle
          </button>
        </form>
      )}

      <div className="vehicles__list">
        {vehicles.length === 0 && !showAdd && (
          <p className="vehicles__empty">
            No vehicles. Add one to start tracking.
          </p>
        )}
        {vehicles.map((v) => {
          const isActive = activeVehicleId === (v._id || v.id);
          const TypeIcon = TYPE_ICONS[v.type] || FaCarSide;
          return (
            <div key={v._id || v.id} className={`vehicle-row${isActive ? ' is-active' : ''}`}>
              <div className="vehicle-row__main">
                <span className="vehicle-row__icon" aria-hidden="true"><TypeIcon /></span>
                <div className="vehicle-row__text">
                  <div className="vehicle-row__plate">{v.plateNumber}</div>
                  <div className="vehicle-row__meta">
                    {VEHICLE_TYPE_LABEL_BY_VALUE[v.type] || v.type} {v.make && `| ${v.make}`} {v.model && v.model}
                  </div>
                </div>
              </div>
              <div className="vehicle-row__actions">
                <button
                  onClick={() => isActive ? stopTracking() : startTracking(v._id || v.id)}
                  className={`vehicle-row__track${isActive ? ' is-active' : ''}`}
                >
                  {isActive ? <><FiSquare /> Stop</> : <><FiPlay /> Track</>}
                </button>
                <button
                  onClick={() => handleDelete(v._id || v.id)}
                  className="vehicle-row__delete"
                  title="Delete vehicle"
                >
                  <FiTrash2 />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
