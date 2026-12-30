import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { vehicleAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { FiTruck, FiPlay, FiSquare, FiPlus, FiTrash2, FiEdit2 } from 'react-icons/fi';
import { FaAmbulance, FaBicycle, FaBus, FaCarSide, FaMotorcycle, FaTruck } from 'react-icons/fa';
import toast from 'react-hot-toast';
import SearchableDropdown from '../Common/SearchableDropdown';
import {
  OTHER,
  prepareCatalog,
  typeLabels,
  typeLabelOf,
  typeKeyOf,
  baseTypeOf,
  vehicleTypeLabel,
  makeOptions as makesOf,
  modelOptions as modelsOf,
  toFormFields,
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

/** `category` is the chosen vehicle type. A make or model of "Other" is typed into its custom field. */
const EMPTY_VEHICLE = { plateNumber: '', category: '', make: '', customMake: '', model: '', customModel: '', phone: '' };

// Standard Indian format (KA19AB1234) or Bharat series (22BH1234AA)
const PLATE_REGEX = /^([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$/;

const sanitizePlate = (value) =>
  (value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);

/** The makes and models of every vehicle type: asked for once, then kept for the visit. */
let catalogRequest = null;
function loadCatalog() {
  if (!catalogRequest) {
    catalogRequest = vehicleAPI.getCatalog().then(prepareCatalog).catch((err) => {
      catalogRequest = null;
      throw err;
    });
  }
  return catalogRequest;
}

export default function VehicleSelector() {
  const [vehicles, setVehicles] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newVehicle, setNewVehicle] = useState(EMPTY_VEHICLE);
  const [catalog, setCatalog] = useState(null);
  const [catalogMissing, setCatalogMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);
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

  useEffect(() => {
    if (!showAdd || catalog) return undefined;
    let cancelled = false;
    loadCatalog()
      .then((loaded) => { if (!cancelled) { setCatalog(loaded); setCatalogMissing(false); } })
      .catch(() => { if (!cancelled) setCatalogMissing(true); });
    return () => { cancelled = true; };
  }, [showAdd, catalog]);

  useEffect(() => {
    if (editingId) formRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [editingId]);

  // Until the list has loaded there is nothing to choose; if it cannot load, every make is typed.
  const ready = Boolean(catalog) || catalogMissing;

  const typeOptions = useMemo(() => typeLabels(catalog), [catalog]);

  const makeOptions = useMemo(
    () => (ready ? makesOf(catalog, newVehicle.category) : []),
    [ready, catalog, newVehicle.category]
  );

  const modelOptions = useMemo(
    () => (ready ? modelsOf(catalog, newVehicle.category, newVehicle.make) : []),
    [ready, catalog, newVehicle.category, newVehicle.make]
  );

  const handleTypeChange = (label) => {
    const category = typeKeyOf(catalog, label);
    // A type without listed makes, such as Other: the make and the model are typed.
    const typedOnly = ready && category && makesOf(catalog, category).length === 1;
    setNewVehicle((current) => ({
      ...current,
      category,
      make: typedOnly ? OTHER : '',
      customMake: '',
      model: typedOnly ? OTHER : '',
      customModel: '',
    }));
  };

  /** `searched` is what was typed before choosing: with Other it becomes the make. */
  const handleMakeChange = (make, searched = '') => {
    setNewVehicle((current) => ({
      ...current,
      make,
      customMake: make === OTHER ? searched : '',
      model: make === OTHER ? OTHER : '',
      customModel: '',
    }));
  };

  const handleModelChange = (model, searched = '') => {
    setNewVehicle((current) => ({
      ...current,
      model,
      customModel: model === OTHER ? searched : '',
    }));
  };

  const closeForm = () => {
    setShowAdd(false);
    setEditingId(null);
    setNewVehicle(EMPTY_VEHICLE);
  };

  const handleAddClick = () => {
    if (showAdd && !editingId) {
      closeForm();
      return;
    }
    setEditingId(null);
    setNewVehicle(EMPTY_VEHICLE);
    setShowAdd(true);
  };

  const handleEdit = async (vehicle) => {
    let loaded = catalog;
    if (!loaded) {
      try {
        loaded = await loadCatalog();
        setCatalog(loaded);
      } catch {
        setCatalogMissing(true);
      }
    }
    setNewVehicle({
      plateNumber: vehicle.plateNumber || '',
      phone: vehicle.phone || '',
      ...toFormFields(vehicle, loaded),
    });
    setEditingId(vehicle._id || vehicle.id);
    setShowAdd(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    const make = (newVehicle.make === OTHER ? newVehicle.customMake : newVehicle.make).trim();
    const model = (newVehicle.model === OTHER ? newVehicle.customModel : newVehicle.model).trim();
    if (!newVehicle.category || !make || !model) {
      toast.error('Choose the vehicle type, make and model');
      return;
    }
    if (!editingId && !PLATE_REGEX.test(newVehicle.plateNumber)) {
      toast.error('Enter a valid registration number (e.g. KA19AB1234)');
      return;
    }
    const { category, plateNumber, phone } = newVehicle;
    setSaving(true);
    try {
      if (editingId) {
        await vehicleAPI.update(editingId, { category, make, model, phone });
        toast.success('Vehicle updated');
      } else {
        // `type` is the class of the chosen type; a server that does not know `category` yet still needs it.
        await vehicleAPI.create({ plateNumber, type: baseTypeOf(catalog, category), category, make, model, phone });
        toast.success('Vehicle added');
      }
      closeForm();
      loadVehicles();
    } catch (err) {
      toast.error(err?.message || (editingId ? 'Failed to update vehicle' : 'Failed to add vehicle'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(tr('Are you sure you want to delete this vehicle?'))) return;
    try {
      await vehicleAPI.remove(id);
      toast.success('Vehicle deleted');
      if (activeVehicleId === id) stopTracking();
      if (editingId === id) closeForm();
      loadVehicles();
    } catch (err) {
      toast.error(err?.message || 'Failed to delete vehicle');
    }
  };

  const typeLabel = typeLabelOf(catalog, newVehicle.category);
  const loadingHint = ready ? '' : 'Loading…';

  const makeHint = !newVehicle.category ? 'Select Vehicle Type first' : loadingHint || 'No makes found';
  const modelHint = !newVehicle.make ? 'Select Make first' : loadingHint || 'No models found';

  return (
    <div className="vehicles">
      <div className="vehicles__head">
        <h4 className="vehicles__title"><FiTruck /> Vehicles</h4>
        <button onClick={handleAddClick} className="vehicles__add">
          <FiPlus /> Add
        </button>
      </div>

      {showAdd && (
        <form ref={formRef} onSubmit={handleSave} className="vehicle-add-form">
          <SearchableDropdown
            options={typeOptions}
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
            pinned={OTHER}
            keepNames
          />

          {newVehicle.make === OTHER && (
            <input
              type="text"
              placeholder="Enter Make"
              value={newVehicle.customMake}
              onChange={(e) => setNewVehicle({ ...newVehicle, customMake: e.target.value })}
              required
              maxLength={50}
              autoComplete="off"
              className="vehicle-add-form__input"
            />
          )}

          <SearchableDropdown
            options={modelOptions}
            value={newVehicle.model}
            onChange={handleModelChange}
            placeholder="Select Model"
            required
            emptyMessage={modelHint}
            pinned={OTHER}
            keepNames
          />

          {newVehicle.model === OTHER && (
            <input
              type="text"
              placeholder="Enter Model"
              value={newVehicle.customModel}
              onChange={(e) => setNewVehicle({ ...newVehicle, customModel: e.target.value })}
              required
              maxLength={50}
              autoComplete="off"
              className="vehicle-add-form__input"
            />
          )}

          {catalogMissing && (
            <p className="vehicles__note">
              The list of makes could not be loaded. Choose Other and type the make and model.
            </p>
          )}

          <input
            type="text"
            placeholder="Plate Number (e.g. KA19AB1234)"
            value={newVehicle.plateNumber}
            onChange={(e) => setNewVehicle({ ...newVehicle, plateNumber: sanitizePlate(e.target.value) })}
            required
            readOnly={Boolean(editingId)}
            pattern={editingId ? undefined : '([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})'}
            title={editingId
              ? 'The registration number cannot be changed. Delete the vehicle and add it again.'
              : 'Enter a valid registration number, e.g. KA19AB1234'}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={editingId ? undefined : 10}
            className={`vehicle-add-form__input vehicle-add-form__input--plate${editingId ? ' is-locked' : ''}`}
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
          {baseTypeOf(catalog, newVehicle.category) === 'emergency' && (
            <p className="vehicles__note">
              An ambulance can ask drivers to give way only after the admin approves it.
            </p>
          )}
          <button type="submit" disabled={saving} className="btn btn-primary" style={{ width: '100%', padding: '8px 0' }}>
            Save Vehicle
          </button>
          {editingId && (
            <button type="button" onClick={closeForm} className="btn btn-outline vehicle-add-form__cancel">
              Cancel
            </button>
          )}
        </form>
      )}

      <div className="vehicles__list">
        {vehicles.length === 0 && !showAdd && (
          <p className="vehicles__empty">
            No vehicles. Add one to start tracking.
          </p>
        )}
        {vehicles.map((v) => {
          const id = v._id || v.id;
          const isActive = activeVehicleId === id;
          const TypeIcon = TYPE_ICONS[v.type] || FaCarSide;
          return (
            <div key={id} className={`vehicle-row${isActive ? ' is-active' : ''}${editingId === id ? ' is-editing' : ''}`}>
              <div className="vehicle-row__main">
                <span className="vehicle-row__icon" aria-hidden="true"><TypeIcon /></span>
                <div className="vehicle-row__text">
                  <div className="vehicle-row__plate">{v.plateNumber}</div>
                  <div className="vehicle-row__meta">
                    {vehicleTypeLabel(v, catalog)}{' '}
                    <span translate="no">{v.make && `| ${v.make}`} {v.model}</span>
                  </div>
                </div>
              </div>
              <div className="vehicle-row__actions">
                <button
                  onClick={() => isActive ? stopTracking() : startTracking(id)}
                  className={`vehicle-row__track${isActive ? ' is-active' : ''}`}
                >
                  {isActive ? <><FiSquare /> Stop</> : <><FiPlay /> Track</>}
                </button>
                <button
                  onClick={() => handleEdit(v)}
                  className="vehicle-row__edit"
                  title="Edit vehicle"
                >
                  <FiEdit2 />
                </button>
                <button
                  onClick={() => handleDelete(id)}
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
