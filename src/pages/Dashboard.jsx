import { useState, useEffect, useCallback } from 'react';
import {
  Bus, Users, MapPin, AlertTriangle, TrendingUp,
  Activity, CheckCircle2, Clock, ArrowUpRight, UserCheck
} from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';
import StatCard from '../components/StatCard';
import { getDashboardSummary, getEntries, getAlerts, getChartData } from '../services/api';

const statusLabel = (s) => ({
  in_campus: { label: 'In Campus', color: 'success' },
  on_route:  { label: 'On Route',  color: 'info' },
  maintenance:{ label: 'Maintenance', color: 'warning' },
  inactive:  { label: 'Inactive',  color: 'muted' },
})[s] || { label: s, color: 'muted' };

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--card-border)', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, fontWeight: 600 }}>{p.name}: {p.value}</div>
      ))}
    </div>
  );
};

export default function Dashboard({ busPositions }) {
  const [summary, setSummary] = useState(null);
  const [entries, setEntries] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [s, e, a, c] = await Promise.all([
        getDashboardSummary(),
        getEntries({ limit: 6 }),
        getAlerts({ resolved: false, limit: 5 }),
        getChartData(7),
      ]);
      setSummary(s);
      setEntries(e);
      setAlerts(a);
      setChartData(c);
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);

  if (loading) return (
    <div className="page-container">
      <div className="loading-state"><div className="spinner" /><span>Loading dashboard…</span></div>
    </div>
  );

  const liveCount = Object.keys(busPositions).length;

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Transport Dashboard</h1>
          <p className="page-subtitle">Sri Ramakrishna College of Engineering — Live Monitoring</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-muted)' }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--success)', animation: 'pulse-dot 2s infinite' }} />
          {liveCount > 0 ? `${liveCount} buses transmitting live` : 'Awaiting GPS data…'}
        </div>
      </div>

      {/* Stat Grid */}
      {summary && (
        <div className="stat-grid">
          <StatCard icon={Bus}         value={summary.total_buses}          label="Total Buses"      color="cyan" />
          <StatCard icon={MapPin}       value={summary.buses_in_campus}      label="In Campus"        color="green" />
          <StatCard icon={TrendingUp}   value={summary.buses_on_route}       label="On Route"         color="blue" />
          <StatCard icon={AlertTriangle} value={summary.delayed_buses}       label="Delayed Buses"    color="yellow" />
          <StatCard icon={Users}        value={summary.total_students_today} label="Students Today"   color="purple" />
          <StatCard icon={Activity}     value={summary.total_entries_today}  label="Entries Today"    color="cyan" />
          <StatCard icon={UserCheck}    value={`${summary.driver_verification_rate}%`} label="Driver Verified" color="green" />
          <StatCard icon={AlertTriangle} value={summary.active_alerts}       label="Active Alerts"    color="red" />
        </div>
      )}

      {/* Charts + Activity */}
      <div className="dashboard-grid">
        <div className="dashboard-left">
          {/* 7-Day Entry Chart */}
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title"><TrendingUp size={16} /> 7-Day Entry Trends</span>
            </div>
            <div className="panel-body" style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                    tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="entries" name="Entries" stroke="#06b6d4" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Student Load Chart */}
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title"><Users size={16} /> Daily Student Count</span>
            </div>
            <div className="panel-body" style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                    tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="students" name="Students" fill="#8b5cf6" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Entries Table */}
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title"><Clock size={16} /> Recent Bus Entries</span>
              <a href="/entries" style={{ fontSize: 12, color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: 4 }}>
                View all <ArrowUpRight size={13} />
              </a>
            </div>
            <table className="data-table">
              <thead>
                <tr><th>Bus</th><th>Route</th><th>Driver</th><th>Entry Time</th><th>Speed</th><th>Students</th><th>Verified</th></tr>
              </thead>
              <tbody>
                {entries.map(e => (
                  <tr key={e.id}>
                    <td><span className="text-mono" style={{ color: 'var(--accent-cyan)' }}>{e.bus_number}</span></td>
                    <td>{e.route || '—'}</td>
                    <td>{e.driver_name || '—'}</td>
                    <td style={{ fontSize: 12 }}>{e.entry_time ? new Date(e.entry_time).toLocaleTimeString() : '—'}</td>
                    <td>
                      <span style={{ color: e.entry_speed_kmh > 20 ? 'var(--danger)' : 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                        {e.entry_speed_kmh ? `${e.entry_speed_kmh.toFixed(1)} km/h` : '—'}
                      </span>
                    </td>
                    <td>{e.students_entered ?? '—'}</td>
                    <td>
                      {e.driver_verified
                        ? <span className="badge badge-success"><CheckCircle2 size={10} /> Yes</span>
                        : <span className="badge badge-danger">No</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right panel — alerts */}
        <div className="dashboard-right">
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title"><AlertTriangle size={16} /> Active Alerts</span>
              <span className="badge badge-danger">{alerts.length}</span>
            </div>
            <div className="panel-body" style={{ padding: '12px 16px' }}>
              {alerts.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24, fontSize: 13 }}>
                  <CheckCircle2 size={28} color="var(--success)" style={{ margin: '0 auto 8px', display: 'block' }} />
                  No active alerts
                </div>
              ) : alerts.map(a => (
                <div key={a.id} className={`alert-item ${a.severity}`}>
                  <AlertTriangle size={16} color={
                    a.severity === 'critical' ? 'var(--danger)' :
                    a.severity === 'high' ? 'var(--warning)' :
                    'var(--accent-cyan)'
                  } style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
                      {a.bus_number || 'System'} — {a.alert_type.replace('_', ' ').toUpperCase()}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{a.message}</div>
                    <div className="alert-meta">{new Date(a.created_at).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bus Status Summary */}
          {summary && (
            <div className="panel">
              <div className="panel-header">
                <span className="panel-title"><Bus size={16} /> Fleet Status</span>
              </div>
              <div className="panel-body">
                {[
                  { label: 'In Campus',    value: summary.buses_in_campus,  color: 'var(--success)' },
                  { label: 'On Route',     value: summary.buses_on_route,   color: 'var(--accent-cyan)' },
                  { label: 'Maintenance',  value: summary.buses_maintenance, color: 'var(--warning)' },
                  { label: 'Inactive',     value: summary.buses_inactive,   color: 'var(--text-muted)' },
                ].map(row => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--card-border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: row.color }} />
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{row.label}</span>
                    </div>
                    <span style={{ fontWeight: 700, color: row.color, fontFamily: 'var(--font-mono)' }}>{row.value}</span>
                  </div>
                ))}
                <div style={{ marginTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                    <span>Avg Entry Speed</span>
                    <span style={{ color: summary.avg_entry_speed_kmh > 20 ? 'var(--danger)' : 'var(--success)' }}>
                      {summary.avg_entry_speed_kmh} km/h
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
                    <span>Today's Exits</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{summary.total_exits_today}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
