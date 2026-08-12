import { useState, useEffect, useCallback } from 'react';
import { BarChart3, FileText, Download, Calendar, Activity, Users, AlertCircle, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  Tooltip, CartesianGrid, Legend, BarChart, Bar
} from 'recharts';
import { getDailyReport, getChartData, downloadPDF, downloadExcel } from '../services/api';
import api from '../services/api';

export default function Reports() {
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [dailyData, setDailyData] = useState(null);
  const [dailyLoading, setDailyLoading] = useState(true);
  const [exportStart, setExportStart] = useState(new Date().toISOString().split('T')[0]);
  const [exportEnd, setExportEnd] = useState(new Date().toISOString().split('T')[0]);
  const [chartDays, setChartDays] = useState(7);
  const [analyticsData, setAnalyticsData] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  const [reportTab, setReportTab] = useState('daily');
  const [periodData, setPeriodData] = useState(null);
  const [periodLoading, setPeriodLoading] = useState(false);

  const loadDailyReport = useCallback(async () => {
    try {
      setDailyLoading(true);
      const data = await getDailyReport(reportDate);
      setDailyData(data);
    } catch (err) {
      console.error('Failed to load daily report:', err);
    } finally {
      setDailyLoading(false);
    }
  }, [reportDate]);

  const loadAnalytics = useCallback(async () => {
    try {
      setAnalyticsLoading(true);
      const data = await getChartData(chartDays);
      setAnalyticsData(data);
    } catch (err) {
      console.error('Failed to load chart analytics:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [chartDays]);

  const loadPeriodReport = useCallback(async () => {
    try {
      setPeriodLoading(true);
      let data;
      if (reportTab === 'weekly') {
        const res = await api.get('/reports/weekly', { params: { report_date: reportDate } });
        data = res.data;
      } else if (reportTab === 'monthly') {
        const d = new Date(reportDate);
        const res = await api.get('/reports/monthly', { params: { year: d.getFullYear(), month: d.getMonth() + 1 } });
        data = res.data;
      }
      setPeriodData(data);
    } catch (err) {
      console.error('Failed to load period report:', err);
    } finally {
      setPeriodLoading(false);
    }
  }, [reportTab, reportDate]);

  useEffect(() => { loadDailyReport(); }, [loadDailyReport]);
  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);
  useEffect(() => { if (reportTab !== 'daily') loadPeriodReport(); }, [loadPeriodReport, reportTab]);

  const handleExportPDF = () => downloadPDF(exportStart, exportEnd);
  const handleExportExcel = () => downloadExcel(exportStart, exportEnd);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports & Data Analytics</h1>
          <p className="page-subtitle">Generate official transport records, audit logs, and export PDF/Excel reports</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 24 }}>
        {/* Left Side: Export Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">
                <Download size={16} color="var(--accent-cyan)" /> Export Reports
              </span>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={exportStart} onChange={(e) => setExportStart(e.target.value)} />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">End Date</label>
                <input type="date" className="form-input" value={exportEnd} onChange={(e) => setExportEnd(e.target.value)} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                <button className="btn btn-primary" onClick={handleExportPDF} style={{ justifyContent: 'center' }}>
                  <FileText size={16} /> Export PDF Report
                </button>
                <button className="btn btn-secondary" onClick={handleExportExcel} style={{ justifyContent: 'center' }}>
                  <Download size={16} /> Export Excel Spreadsheet
                </button>
              </div>
            </div>
          </div>

          {/* Report Period Tabs */}
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">
                <Calendar size={16} /> Period Reports
              </span>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', gap: 4, background: 'var(--card-bg)', borderRadius: 'var(--radius-md)', padding: 3 }}>
                {['daily', 'weekly', 'monthly'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setReportTab(tab)}
                    style={{
                      flex: 1, padding: '7px 0', fontSize: 12, fontWeight: 600,
                      background: reportTab === tab ? 'var(--accent-cyan-dim)' : 'transparent',
                      color: reportTab === tab ? 'var(--accent-cyan)' : 'var(--text-muted)',
                      border: 'none', borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer', textTransform: 'capitalize', transition: 'all 0.2s',
                    }}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Select Date</label>
                <input type="date" className="form-input" value={reportDate} onChange={(e) => setReportDate(e.target.value)} />
              </div>

              {reportTab === 'daily' ? (
                dailyLoading ? (
                  <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)' }}>
                    <div className="spinner" style={{ margin: '0 auto 10px' }} />
                    <span>Loading stats...</span>
                  </div>
                ) : dailyData ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {[
                      { label: 'Total Entries', value: dailyData.total_entries, color: 'var(--accent-cyan)' },
                      { label: 'Students Hauled', value: dailyData.total_students, color: 'var(--accent-purple)' },
                      { label: 'Verify Success Rate', value: `${dailyData.verification_rate}%`, color: dailyData.verification_rate > 90 ? 'var(--success)' : 'var(--warning)' },
                      { label: 'Alerts Triggered', value: dailyData.total_alerts, color: dailyData.total_alerts > 0 ? 'var(--danger)' : 'var(--text-muted)' },
                    ].map(row => (
                      <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--card-border)' }}>
                        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{row.label}</span>
                        <span className="text-mono" style={{ fontWeight: 700, color: row.color }}>{row.value}</span>
                      </div>
                    ))}
                  </div>
                ) : null
              ) : (
                periodLoading ? (
                  <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)' }}>
                    <div className="spinner" style={{ margin: '0 auto 10px' }} />
                    <span>Loading {reportTab} report...</span>
                  </div>
                ) : periodData ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: 4 }}>
                      {periodData.period}
                    </div>
                    {[
                      { label: 'Total Entries', value: periodData.total_entries, color: 'var(--accent-cyan)' },
                      { label: 'Students Hauled', value: periodData.total_students, color: 'var(--accent-purple)' },
                      { label: 'Verification Rate', value: `${periodData.verification_rate}%`, color: 'var(--success)' },
                      { label: 'Total Alerts', value: periodData.total_alerts, color: 'var(--danger)' },
                    ].map(row => (
                      <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--card-border)' }}>
                        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{row.label}</span>
                        <span className="text-mono" style={{ fontWeight: 700, color: row.color }}>{row.value}</span>
                      </div>
                    ))}

                    {/* Breakdown chart */}
                    <div style={{ marginTop: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                        {reportTab === 'weekly' ? 'Daily Breakdown' : 'Weekly Breakdown'}
                      </div>
                      <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={periodData[reportTab === 'weekly' ? 'daily_breakdown' : 'weekly_breakdown']}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                          <XAxis
                            dataKey={reportTab === 'weekly' ? 'day_name' : 'week_start'}
                            tick={{ fill: 'var(--text-muted)', fontSize: 9 }}
                            tickFormatter={(v) => reportTab === 'weekly' ? v.slice(0, 3) : v.slice(5)}
                          />
                          <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                          <Tooltip
                            contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--card-border)', borderRadius: 8, fontSize: 12 }}
                          />
                          <Bar dataKey="entries" name="Entries" fill="var(--accent-cyan)" radius={[3,3,0,0]} />
                          <Bar dataKey="students" name="Students" fill="var(--accent-purple)" radius={[3,3,0,0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                ) : null
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Charts and Daily Table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="panel">
            <div className="panel-header" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="panel-title">
                <BarChart3 size={16} color="var(--accent-cyan)" /> Trend Analytics
              </span>
              <select
                className="form-select"
                style={{ width: 'auto', padding: '4px 10px', fontSize: 12 }}
                value={chartDays}
                onChange={(e) => setChartDays(parseInt(e.target.value))}
              >
                <option value="7">Last 7 Days</option>
                <option value="15">Last 15 Days</option>
                <option value="30">Last 30 Days</option>
              </select>
            </div>
            <div className="panel-body" style={{ height: 260 }}>
              {analyticsLoading ? (
                <div className="loading-state"><div className="spinner" /><span>Loading trends chart...</span></div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analyticsData}>
                    <defs>
                      <linearGradient id="colorEntries" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-cyan)" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="var(--accent-cyan)" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-purple)" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="var(--accent-purple)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--card-border)', borderRadius: '8px' }}
                      labelStyle={{ color: 'var(--text-muted)' }}
                    />
                    <Legend />
                    <Area type="monotone" dataKey="entries" name="Entries" stroke="var(--accent-cyan)" fillOpacity={1} fill="url(#colorEntries)" strokeWidth={2} />
                    <Area type="monotone" dataKey="students" name="Students" stroke="var(--accent-purple)" fillOpacity={1} fill="url(#colorStudents)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">
                <FileText size={16} /> Audit Log Details — {reportDate}
              </span>
            </div>
            {dailyLoading ? (
              <div className="loading-state"><div className="spinner" /><span>Loading report details...</span></div>
            ) : !dailyData || dailyData.entries.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                No entry log audit records for this date.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Bus</th><th>Route</th><th>Driver</th><th>Gate Log Times</th><th>Speed</th><th>Status</th><th>Students</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailyData.entries.map((entry, idx) => (
                      <tr key={idx}>
                        <td><span className="text-mono" style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>{entry.bus_number}</span></td>
                        <td>{entry.route}</td>
                        <td>{entry.driver_name || '—'}</td>
                        <td style={{ fontSize: 12 }}>
                          <div>In: {entry.entry_time ? new Date(entry.entry_time).toLocaleTimeString() : '—'}</div>
                          {entry.exit_time && <div>Out: {new Date(entry.exit_time).toLocaleTimeString()}</div>}
                        </td>
                        <td className="text-mono">{entry.speed ? `${entry.speed.toFixed(1)} km/h` : '—'}</td>
                        <td>
                          {entry.verified ? (
                            <span className="badge badge-success">Verified</span>
                          ) : (
                            <span className="badge badge-danger">Mismatch</span>
                          )}
                        </td>
                        <td className="text-mono">{entry.students || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
