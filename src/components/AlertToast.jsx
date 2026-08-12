import { useEffect } from 'react';
import { AlertTriangle, Info, CheckCircle, Zap, X } from 'lucide-react';

const ICONS = {
  danger:  { Icon: AlertTriangle, color: 'var(--danger)' },
  warning: { Icon: Zap,           color: 'var(--warning)' },
  success: { Icon: CheckCircle,   color: 'var(--success)' },
  info:    { Icon: Info,          color: 'var(--accent-cyan)' },
};

export default function AlertToast({ toasts, onDismiss }) {
  return (
    <div className="toast-container">
      {toasts.map((t) => {
        const { Icon, color } = ICONS[t.type] || ICONS.info;
        return (
          <div key={t.id} className={`toast ${t.type}`}>
            <Icon size={18} color={color} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
                {t.title}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {t.message}
              </div>
            </div>
            <button
              onClick={() => onDismiss(t.id)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, flexShrink: 0 }}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
