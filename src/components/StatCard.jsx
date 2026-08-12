export default function StatCard({ icon: Icon, value, label, color = 'cyan', trend, iconBg }) {
  const colors = {
    cyan:   { text: 'var(--accent-cyan)',   bg: 'var(--accent-cyan-dim)' },
    blue:   { text: 'var(--accent-blue)',   bg: 'var(--accent-blue-dim)' },
    green:  { text: 'var(--success)',       bg: 'var(--success-dim)' },
    yellow: { text: 'var(--warning)',       bg: 'var(--warning-dim)' },
    red:    { text: 'var(--danger)',        bg: 'var(--danger-dim)' },
    purple: { text: 'var(--accent-purple)', bg: 'var(--accent-purple-dim)' },
  };
  const c = colors[color] || colors.cyan;

  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ background: iconBg || c.bg }}>
        <Icon size={20} color={c.text} />
      </div>
      <div className="stat-value" style={{ color: c.text }}>{value ?? '—'}</div>
      <div className="stat-label">{label}</div>
      {trend && (
        <div className="stat-trend" style={{ color: c.text }}>
          {trend}
        </div>
      )}
    </div>
  );
}
