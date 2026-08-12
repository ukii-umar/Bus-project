import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle, Trash2, Filter, BellRing, RefreshCw } from 'lucide-react';
import { getAlerts, resolveAlert, deleteAlert } from '../services/api';

export default function Alerts({ onResolve }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterResolved, setFilterResolved] = useState('false'); // 'all', 'true', 'false'
  const [filterType, setFilterType] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('');

  const loadAlerts = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterResolved !== 'all') {
        params.resolved = filterResolved === 'true';
      }
      if (filterType) {
        params.alert_type = filterType;
      }
      if (filterSeverity) {
        params.severity = filterSeverity;
      }

      const data = await getAlerts(params);
      setAlerts(data);
    } catch (err) {
      console.error('Failed to load alerts:', err);
    } finally {
      setLoading(false);
    }
  }, [filterResolved, filterType, filterSeverity]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleResolve = async (id) => {
    try {
      await resolveAlert(id);
      onResolve(); // Update parent unread badge counter
      loadAlerts();
    } catch (err) {
      console.error('Could not resolve alert:', err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this alert record permanently?')) return;
    try {
      await deleteAlert(id);
      loadAlerts();
    } catch (err) {
      console.error('Could not delete alert:', err);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Security & Transport Alerts</h1>
          <p className="page-subtitle">Monitor driving speeds, scheduled delays, and driver authorization alerts</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="panel" style={{ marginBottom: 24 }}>
        <div className="panel-header" style={{ borderBottom: 'none', paddingBottom: 12 }}>
          <span className="panel-title" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            <Filter size={14} /> Filter Alerts
          </span>
        </div>
        <div className="panel-body" style={{ paddingTop: 0, display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 150 }}>
            <label className="form-label" style={{ fontSize: 10 }}>Status</label>
            <select
              className="form-select"
              value={filterResolved}
              onChange={(e) => setFilterResolved(e.target.value)}
            >
              <option value="false">Active Only</option>
              <option value="true">Resolved Only</option>
              <option value="all">Show All</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 150 }}>
            <label className="form-label" style={{ fontSize: 10 }}>Alert Type</label>
            <select
              className="form-select"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="">All Types</option>
              <option value="overspeed">Overspeed</option>
              <option value="delay">Schedule Delay</option>
              <option value="driver_mismatch">Driver Mismatch</option>
              <option value="capacity_exceeded">Capacity Exceeded</option>
              <option value="unauthorized_bus">Unauthorized Bus</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 150 }}>
            <label className="form-label" style={{ fontSize: 10 }}>Severity</label>
            <select
              className="form-select"
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
            >
              <option value="">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={loadAlerts} style={{ gap: 6 }}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Alerts Feed */}
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">
            <BellRing size={16} /> Activity Stream
          </span>
          <span className="badge badge-purple">{alerts.length} Records</span>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Scanning alerts database…</span>
          </div>
        ) : alerts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-muted)' }}>
            <CheckCircle size={36} color="var(--success)" style={{ margin: '0 auto 12px', display: 'block', opacity: 0.6 }} />
            No alerts found matching current filters.
          </div>
        ) : (
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {alerts.map((alert) => {
              const severityClass = alert.is_resolved ? 'low' : alert.severity;
              return (
                <div
                  key={alert.id}
                  className={`alert-item ${severityClass}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '16px 20px',
                    margin: 0,
                  }}
                >
                  <div style={{ display: 'flex', gap: 16 }}>
                    <div
                      className="alert-icon-wrap"
                      style={{
                        background: alert.is_resolved
                          ? 'rgba(16, 185, 129, 0.1)'
                          : alert.severity === 'critical'
                          ? 'rgba(239, 68, 68, 0.15)'
                          : alert.severity === 'high'
                          ? 'rgba(245, 158, 11, 0.15)'
                          : 'rgba(6, 182, 212, 0.15)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <AlertTriangle
                        size={18}
                        color={
                          alert.is_resolved
                            ? 'var(--success)'
                            : alert.severity === 'critical'
                            ? 'var(--danger)'
                            : alert.severity === 'high'
                            ? 'var(--warning)'
                            : 'var(--accent-cyan)'
                        }
                      />
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 4px 0', fontSize: 14, fontWeight: 700 }}>
                        {alert.bus_number ? `Bus ${alert.bus_number}` : 'System'} — {alert.alert_type.replace('_', ' ').toUpperCase()}
                      </h4>
                      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>{alert.message}</p>
                      <div className="alert-meta" style={{ marginTop: 6, display: 'flex', gap: 12 }}>
                        <span>Logged: {new Date(alert.created_at).toLocaleString()}</span>
                        {alert.is_resolved && alert.resolved_at && (
                          <span style={{ color: 'var(--success)', fontWeight: 500 }}>
                            Resolved: {new Date(alert.resolved_at).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    {!alert.is_resolved && (
                      <button
                        className="btn btn-success"
                        style={{ padding: '6px 12px', fontSize: 12 }}
                        onClick={() => handleResolve(alert.id)}
                      >
                        <CheckCircle size={13} style={{ marginRight: 4 }} /> Resolve
                      </button>
                    )}
                    <button
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', borderColor: 'transparent' }}
                      onClick={() => handleDelete(alert.id)}
                      title="Delete record"
                    >
                      <Trash2 size={13} color="var(--text-muted)" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
