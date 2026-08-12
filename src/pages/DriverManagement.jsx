import { useState, useEffect, useCallback } from 'react';
import { Users, Plus, Camera, Check, ShieldCheck, X, RefreshCw } from 'lucide-react';
import { getDrivers, createDriver } from '../services/api';
import axios from 'axios';

export default function DriverManagement({ addToast }) {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [enrollingDriver, setEnrollingDriver] = useState(null);

  // Form Fields
  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [photoFile, setPhotoFile] = useState(null);

  // Face enrollment photo
  const [faceFile, setFaceFile] = useState(null);
  const [enrollingFace, setEnrollingFace] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getDrivers();
      setDrivers(data);
    } catch (err) {
      console.error('Failed to load drivers:', err);
      addToast('danger', 'Load Error', 'Could not retrieve drivers list.');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setName('');
    setEmployeeId('');
    setPhone('');
    setLicenseNumber('');
    setLicenseExpiry('');
    setPhotoFile(null);
    setModalOpen(true);
  };

  const handleCreateDriver = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', name);
    formData.append('employee_id', employeeId);
    formData.append('phone', phone);
    formData.append('license_number', licenseNumber);
    formData.append('license_expiry', licenseExpiry);
    if (photoFile) {
      formData.append('photo', photoFile);
    }

    try {
      await createDriver(formData);
      addToast('success', 'Driver Added', `Driver ${name} registered successfully.`);
      setModalOpen(false);
      loadData();
    } catch (err) {
      console.error('Failed to add driver:', err);
      const detail = err.response?.data?.detail || 'Could not save driver information.';
      addToast('danger', 'Save Error', detail);
    }
  };

  const openEnrollModal = (driver) => {
    setEnrollingDriver(driver);
    setFaceFile(null);
    setEnrollModalOpen(true);
  };

  const handleEnrollFace = async (e) => {
    e.preventDefault();
    if (!faceFile || !enrollingDriver) return;

    const formData = new FormData();
    formData.append('photo', faceFile);

    try {
      setEnrollingFace(true);
      const res = await axios.post(`http://localhost:8000/api/drivers/${enrollingDriver.id}/enroll-face`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      addToast('success', 'Face Enrolled', `Facial features enrolled for ${enrollingDriver.name}.`);
      setEnrollModalOpen(false);
      loadData();
    } catch (err) {
      console.error('Failed to enroll face:', err);
      addToast('danger', 'Enrollment Error', 'Failed to generate facial embeddings.');
    } finally {
      setEnrollingFace(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Driver Records & Verification</h1>
          <p className="page-subtitle">Manage campus bus drivers and enroll facial recognition models</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} /> Add Driver Record
        </button>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">
            <Users size={16} /> Registered Drivers
          </span>
          <button className="btn btn-secondary" style={{ padding: '6px 12px' }} onClick={loadData} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Loading driver registry…</span>
          </div>
        ) : drivers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
            No drivers found. Register a driver to begin.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Driver Details</th>
                  <th>Employee ID</th>
                  <th>Phone Number</th>
                  <th>License Number</th>
                  <th>License Expiry</th>
                  <th>Face Auth</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((drv) => (
                  <tr key={drv.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: '50%',
                            background: 'var(--card-bg-hover)',
                            border: '1px solid var(--card-border)',
                            overflow: 'hidden',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {drv.photo_path ? (
                            <img
                              src={`http://localhost:8000/${drv.photo_path}`}
                              alt={drv.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              onError={(e) => {
                                e.target.onError = null;
                                e.target.src = '';
                                e.target.style.display = 'none';
                              }}
                            />
                          ) : (
                            <Users size={18} color="var(--text-muted)" />
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{drv.name}</div>
                          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Registered {new Date(drv.created_at).toLocaleDateString()}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-mono">{drv.employee_id}</td>
                    <td>{drv.phone}</td>
                    <td className="text-mono">{drv.license_number}</td>
                    <td>
                      <span
                        style={{
                          color: new Date(drv.license_expiry) < new Date() ? 'var(--danger)' : 'var(--text-secondary)',
                          fontWeight: new Date(drv.license_expiry) < new Date() ? '700' : '400',
                        }}
                      >
                        {new Date(drv.license_expiry).toLocaleDateString()}
                      </span>
                    </td>
                    <td>
                      {drv.face_enrolled ? (
                        <span className="badge badge-success" style={{ gap: 4 }}>
                          <ShieldCheck size={11} /> Enrolled
                        </span>
                      ) : (
                        <span className="badge badge-warning" style={{ gap: 4 }}>
                          Missing Face
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: 12 }}
                        onClick={() => openEnrollModal(drv)}
                      >
                        <Camera size={13} style={{ marginRight: 4 }} /> Enroll Face
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Driver Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: '520px' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 className="modal-title" style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                Register New Driver
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateDriver} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Ramesh Kumar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Employee ID</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. DRV011"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 9876543220"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">License Number</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. TN01-20220011"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">License Expiry Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={licenseExpiry}
                    onChange={(e) => setLicenseExpiry(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Driver Profile Photo (Optional)</label>
                <input
                  type="file"
                  className="form-input"
                  accept="image/*"
                  onChange={(e) => setPhotoFile(e.target.files[0])}
                />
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
                  Register Driver
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Face Enrollment Modal */}
      {enrollModalOpen && enrollingDriver && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: '450px' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 className="modal-title" style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                Enroll Driver Face Profile
              </h2>
              <button
                onClick={() => setEnrollModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEnrollFace} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ textAlign: 'center', padding: '10px 0' }}>
                <div
                  style={{
                    width: 70,
                    height: 70,
                    borderRadius: '50%',
                    background: 'var(--accent-cyan-dim)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 12px',
                  }}
                >
                  <Camera size={30} color="var(--accent-cyan)" />
                </div>
                <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 4px 0' }}>{enrollingDriver.name}</h3>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>ID: {enrollingDriver.employee_id}</p>
              </div>

              <div className="form-group">
                <label className="form-label">Upload Reference Face Image</label>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>
                  Image must clearly show the driver's face. The system will encode a 128-d representation vector.
                </p>
                <input
                  type="file"
                  className="form-input"
                  accept="image/*"
                  onChange={(e) => setFaceFile(e.target.files[0])}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEnrollModalOpen(false)}
                  disabled={enrollingFace}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!faceFile || enrollingFace}
                >
                  {enrollingFace ? 'Analyzing Face…' : 'Generate Encoding'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
