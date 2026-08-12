import { useState, useEffect, useCallback } from 'react';
import { ClipboardList, Play, ArrowRightLeft, UserCheck, ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';
import { getEntries, simulateEntry, logExit, getBuses } from '../services/api';

export default function EntryLog({ addToast }) {
  const [entries, setEntries] = useState([]);
  const [buses, setBuses] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState('');
  const [selectedGate, setSelectedGate] = useState('MAIN');
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [detectionResult, setDetectionResult] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [entriesData, busesData] = await Promise.all([
        getEntries({ date_filter: dateFilter }),
        getBuses()
      ]);
      setEntries(entriesData);
      setBuses(busesData);
    } catch (err) {
      console.error('Failed to load entry log data:', err);
      addToast('danger', 'Load Error', 'Could not fetch entries or buses');
    } finally {
      setLoading(false);
    }
  }, [dateFilter, addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSimulateEntry = async (e) => {
    e.preventDefault();
    if (!selectedBusId) return;
    try {
      setSimulating(true);
      setDetectionResult(null);
      const result = await simulateEntry(selectedBusId, selectedGate);
      setDetectionResult(result);
      addToast('success', 'Simulation Complete', `Bus ${result.bus_number} entry simulated successfully`);
      loadData();
    } catch (err) {
      console.error('Simulation error:', err);
      addToast('danger', 'Simulation Failed', 'Could not run AI entry simulation');
    } finally {
      setSimulating(false);
    }
  };

  const handleLogExit = async (entryId, busNum) => {
    try {
      await logExit(entryId);
      addToast('success', 'Exit Logged', `Exit time recorded for Bus ${busNum}`);
      loadData();
    } catch (err) {
      console.error('Exit log error:', err);
      addToast('danger', 'Action Failed', 'Could not record exit time');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Entry & Exit Monitoring</h1>
          <p className="page-subtitle">Record and verify campus bus entries with AI simulation</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>
        {/* Left Side: Entry Logs Table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="panel">
            <div className="panel-header" style={{ flexWrap: 'wrap', gap: 12 }}>
              <span className="panel-title">
                <ClipboardList size={16} /> Entry Logs
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <label className="form-label" style={{ margin: 0, fontSize: 11 }}>Filter Date:</label>
                <input
                  type="date"
                  className="form-input"
                  style={{ width: 'auto', padding: '6px 12px', fontSize: 13 }}
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                />
              </div>
            </div>

            {loading ? (
              <div className="loading-state">
                <div className="spinner" />
                <span>Loading logs…</span>
              </div>
            ) : entries.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                No entry logs found for this date.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Bus</th>
                      <th>Route</th>
                      <th>Driver</th>
                      <th>Entry Time</th>
                      <th>Exit Time</th>
                      <th>Verified</th>
                      <th>Students (In/Out)</th>
                      <th>Speed</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id}>
                        <td>
                          <span className="text-mono" style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>
                            {entry.bus_number}
                          </span>
                          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{entry.plate_detected || '—'}</div>
                        </td>
                        <td>{entry.route || '—'}</td>
                        <td>{entry.driver_name || '—'}</td>
                        <td>{entry.entry_time ? new Date(entry.entry_time).toLocaleTimeString() : '—'}</td>
                        <td>
                          {entry.exit_time ? (
                            new Date(entry.exit_time).toLocaleTimeString()
                          ) : (
                            <span className="badge badge-success">Inside</span>
                          )}
                        </td>
                        <td>
                          {entry.driver_verified ? (
                            <span className="badge badge-success" style={{ gap: 4 }}>
                              <CheckCircle2 size={10} /> Yes
                            </span>
                          ) : (
                            <span className="badge badge-danger" style={{ gap: 4 }}>
                              <ShieldAlert size={10} /> Alert
                            </span>
                          )}
                        </td>
                        <td>
                          <span className="text-mono" style={{ fontWeight: 600 }}>
                            {entry.students_entered ?? 0}
                          </span>
                          <span style={{ color: 'var(--text-muted)', margin: '0 4px' }}>/</span>
                          <span className="text-mono" style={{ color: 'var(--text-muted)' }}>
                            {entry.students_exited ?? 0}
                          </span>
                        </td>
                        <td>
                          <span
                            className="text-mono"
                            style={{
                              color: entry.entry_speed_kmh > 20 ? 'var(--danger)' : 'var(--text-secondary)',
                              fontWeight: entry.entry_speed_kmh > 20 ? 700 : 400,
                            }}
                          >
                            {entry.entry_speed_kmh ? `${entry.entry_speed_kmh.toFixed(1)} km/h` : '—'}
                          </span>
                        </td>
                        <td>
                          {!entry.exit_time && (
                            <button
                              className="btn btn-secondary"
                              style={{ padding: '4px 10px', fontSize: 11 }}
                              onClick={() => handleLogExit(entry.id, entry.bus_number)}
                            >
                              <ArrowRightLeft size={11} /> Log Exit
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: AI Simulation Trigger */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">
                <Play size={16} color="var(--accent-cyan)" /> AI Entry Simulator
              </span>
            </div>
            <div className="panel-body">
              <form onSubmit={handleSimulateEntry} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Select Bus</label>
                  <select
                    className="form-select"
                    value={selectedBusId}
                    onChange={(e) => setSelectedBusId(e.target.value)}
                    required
                  >
                    <option value="">-- Choose Bus --</option>
                    {buses.map((bus) => (
                      <option key={bus.id} value={bus.id}>
                        {bus.bus_number} ({bus.license_plate})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Gate Location</label>
                  <select
                    className="form-select"
                    value={selectedGate}
                    onChange={(e) => setSelectedGate(e.target.value)}
                  >
                    <option value="MAIN">Main Gate</option>
                    <option value="NORTH">North Gate</option>
                    <option value="SOUTH">South Gate</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                  disabled={simulating || !selectedBusId}
                >
                  {simulating ? 'Processing AI Pipeline…' : 'Trigger Gate Detection'}
                </button>
              </form>
            </div>
          </div>

          {/* AI Result Card */}
          {detectionResult && (
            <div className="ai-result-card">
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                🤖 AI Detection Results
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Detected Plate:</span>
                  <span className="text-mono" style={{ fontWeight: 700, color: detectionResult.plate_match ? 'var(--success)' : 'var(--danger)' }}>
                    {detectionResult.plate_detected} ({Math.round(detectionResult.plate_confidence * 100)}%)
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Driver Verified:</span>
                  <span>
                    {detectionResult.driver_verified ? (
                      <span className="badge badge-success" style={{ gap: 4 }}>
                        <CheckCircle2 size={10} /> Verified
                      </span>
                    ) : (
                      <span className="badge badge-danger" style={{ gap: 4 }}>
                        <ShieldAlert size={10} /> Alert
                      </span>
                    )}
                  </span>
                </div>

                {detectionResult.driver_name && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Driver Name:</span>
                    <span style={{ fontWeight: 600 }}>{detectionResult.driver_name}</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Entry Speed:</span>
                  <span style={{ color: detectionResult.overspeed ? 'var(--danger)' : 'var(--success)', fontWeight: 700 }}>
                    {detectionResult.entry_speed_kmh.toFixed(1)} km/h {detectionResult.overspeed && '⚠️'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Student Counter:</span>
                  <span style={{ fontWeight: 600 }}>
                    +{detectionResult.students_entered} / -{detectionResult.students_exited} (In Bus: {detectionResult.students_current})
                  </span>
                </div>

                <div className="confidence-bar-wrap">
                  <div className="confidence-bar">
                    <div
                      className="confidence-bar-fill"
                      style={{
                        width: `${Math.round(detectionResult.driver_confidence * 100)}%`,
                        background: detectionResult.driver_verified ? 'var(--success)' : 'var(--danger)',
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    Face Match: {Math.round(detectionResult.driver_confidence * 100)}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
