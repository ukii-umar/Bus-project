import { useState, useEffect, useCallback } from 'react';
import { Bus as BusIcon, Plus, Edit2, Trash2, X, RefreshCw } from 'lucide-react';
import { getBuses, getDrivers, createBus, updateBus, deleteBus } from '../services/api';

export default function BusManagement({ addToast }) {
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBus, setEditingBus] = useState(null);

  // Form Fields
  const [busNumber, setBusNumber] = useState('');
  const [route, setRoute] = useState('');
  const [capacity, setCapacity] = useState(50);
  const [licensePlate, setLicensePlate] = useState('');
  const [makeModel, setMakeModel] = useState('');
  const [year, setYear] = useState('');
  const [gpsDeviceId, setGpsDeviceId] = useState('');
  const [driverId, setDriverId] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [busesData, driversData] = await Promise.all([
        getBuses(),
        getDrivers()
      ]);
      setBuses(busesData);
      setDrivers(driversData);
    } catch (err) {
      console.error('Load error in Bus Management:', err);
      addToast('danger', 'Load Error', 'Failed to retrieve buses or drivers list.');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingBus(null);
    setBusNumber('');
    setRoute('');
    setCapacity(50);
    setLicensePlate('');
    setMakeModel('');
    setYear(new Date().getFullYear());
    setGpsDeviceId('');
    setDriverId('');
    setModalOpen(true);
  };

  const openEditModal = (bus) => {
    setEditingBus(bus);
    setBusNumber(bus.bus_number);
    setRoute(bus.route);
    setCapacity(bus.capacity);
    setLicensePlate(bus.license_plate);
    setMakeModel(bus.make_model || '');
    setYear(bus.year || new Date().getFullYear());
    setGpsDeviceId(bus.gps_device_id || '');
    setDriverId(bus.driver_id || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      bus_number: busNumber,
      route,
      capacity: parseInt(capacity),
      license_plate: licensePlate,
      make_model: makeModel || null,
      year: year ? parseInt(year) : null,
      gps_device_id: gpsDeviceId || null,
      driver_id: driverId ? parseInt(driverId) : null,
    };

    try {
      if (editingBus) {
        // Edit flow — can change subset of fields
        await updateBus(editingBus.id, {
          route: payload.route,
          capacity: payload.capacity,
          driver_id: payload.driver_id,
          make_model: payload.make_model,
          gps_device_id: payload.gps_device_id,
        });
        addToast('success', 'Bus Updated', `Bus ${busNumber} registration updated.`);
      } else {
        // Create flow
        await createBus(payload);
        addToast('success', 'Bus Registered', `Bus ${busNumber} registered successfully.`);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      console.error('Form submission error:', err);
      const detail = err.response?.data?.detail || 'An error occurred during submission.';
      addToast('danger', 'Save Error', detail);
    }
  };

  const handleDelete = async (id, num) => {
    if (!window.confirm(`Are you sure you want to remove Bus ${num}?`)) return;
    try {
      await deleteBus(id);
      addToast('success', 'Bus Removed', `Bus ${num} has been removed.`);
      loadData();
    } catch (err) {
      console.error('Delete error:', err);
      addToast('danger', 'Delete Error', `Could not delete Bus ${num}.`);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Bus Fleet Registration</h1>
          <p className="page-subtitle">Add and configure college bus details, routes, and GPS device pairs</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} /> Register New Bus
        </button>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">
            <BusIcon size={16} /> Current Fleet
          </span>
          <button className="btn btn-secondary" style={{ padding: '6px 12px' }} onClick={loadData} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Retrieving fleet details…</span>
          </div>
        ) : buses.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
            No buses registered. Click the button above to add your first bus.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bus Number</th>
                  <th>License Plate</th>
                  <th>Route</th>
                  <th>Capacity</th>
                  <th>Assigned Driver</th>
                  <th>GPS Device ID</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {buses.map((bus) => (
                  <tr key={bus.id}>
                    <td>
                      <span className="text-mono" style={{ color: 'var(--accent-cyan)', fontWeight: 700, fontSize: 14 }}>
                        {bus.bus_number}
                      </span>
                      {bus.make_model && (
                        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          {bus.make_model} ({bus.year})
                        </div>
                      )}
                    </td>
                    <td className="text-mono">{bus.license_plate}</td>
                    <td>{bus.route}</td>
                    <td>{bus.capacity} seats</td>
                    <td>
                      {bus.driver ? (
                        <div>
                          <div style={{ fontWeight: 600 }}>{bus.driver.name}</div>
                          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{bus.driver.employee_id}</div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Unassigned</span>
                      )}
                    </td>
                    <td className="text-mono">{bus.gps_device_id || '—'}</td>
                    <td>
                      <span className={`badge badge-${
                        bus.status === 'in_campus' ? 'success' :
                        bus.status === 'on_route' ? 'info' :
                        bus.status === 'maintenance' ? 'warning' : 'muted'
                      }`}>
                        {bus.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px' }}
                          onClick={() => openEditModal(bus)}
                        >
                          <Edit2 size={13} /> Edit
                        </button>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '6px 10px' }}
                          onClick={() => handleDelete(bus.id, bus.bus_number)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: '580px' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 className="modal-title" style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                {editingBus ? `Edit Bus ${editingBus.bus_number}` : 'Register New Bus'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Bus Number</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. BUS-011"
                    value={busNumber}
                    onChange={(e) => setBusNumber(e.target.value)}
                    required
                    disabled={!!editingBus}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">License Plate</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. TN 32 AB 1234"
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value)}
                    required
                    disabled={!!editingBus}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Route Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. North Terminal"
                    value={route}
                    onChange={(e) => setRoute(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Seat Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    min="10"
                    max="100"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Make & Model</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Tata Starbus"
                    value={makeModel}
                    onChange={(e) => setMakeModel(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Year of Manufacture</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="e.g. 2021"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    disabled={!!editingBus}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">GPS Device ID</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. GPS-BUS-011"
                    value={gpsDeviceId}
                    onChange={(e) => setGpsDeviceId(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Assigned Driver</label>
                  <select
                    className="form-select"
                    value={driverId}
                    onChange={(e) => setDriverId(e.target.value)}
                  >
                    <option value="">-- Unassigned --</option>
                    {drivers.map((drv) => (
                      <option key={drv.id} value={drv.id}>
                        {drv.name} ({drv.employee_id})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                >
                  {editingBus ? 'Save Changes' : 'Register Bus'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
