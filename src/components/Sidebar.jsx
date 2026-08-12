import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Bus, Users, ClipboardList,
  Map, Bell, BarChart3, Wifi, Shield, LogOut
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const navItems = [
  { label: 'Dashboard',    icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Live Tracking', icon: Map,            to: '/tracking' },
  { label: 'Entry Log',    icon: ClipboardList,   to: '/entries' },
  { label: 'Buses',        icon: Bus,             to: '/buses' },
  { label: 'Drivers',      icon: Users,           to: '/drivers' },
  { label: 'Alerts',       icon: Bell,            to: '/alerts' },
  { label: 'Reports',      icon: BarChart3,       to: '/reports' },
];

export default function Sidebar({ wsStatus, alertCount }) {
  const { user, logout } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Bus size={20} color="white" />
        </div>
        <h2>SmartBus</h2>
        <p>Transport Management</p>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {navItems.map(({ label, icon: Icon, to }) => (
          <NavLink
            key={to}
            to={to}
            id={`nav-${label.toLowerCase().replace(' ', '-')}`}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Icon size={17} className="nav-icon" />
            {label}
            {label === 'Alerts' && alertCount > 0 && (
              <span className="nav-badge">{alertCount > 99 ? '99+' : alertCount}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="ws-indicator">
          {wsStatus === 'connected'
            ? <><div className="ws-dot" /><span>Live — Connected</span></>
            : <><div className="ws-dot disconnected" /><span>Reconnecting…</span></>
          }
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Shield size={13} />
            <span>{user?.full_name || user?.username || 'Transport Office'}</span>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: 4,
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => e.target.style.color = 'var(--danger)'}
            onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}
