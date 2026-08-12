import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Navigation, Bus, Users, Gauge, Clock } from 'lucide-react';
import { getLivePositions } from '../services/api';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl: null, iconUrl: null, shadowUrl: null });

const STATUS_COLORS = {
  in_campus:   '#10b981',
  on_route:    '#06b6d4',
  maintenance: '#f59e0b',
  inactive:    '#475569',
  active:      '#3b82f6',
};

function createBusIcon(status) {
  const color = STATUS_COLORS[status] || '#06b6d4';
  const svg = `
    <svg width="36" height="42" viewBox="0 0 36 42" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="18" cy="39" rx="8" ry="3" fill="rgba(0,0,0,0.3)"/>
      <rect x="2" y="2" width="32" height="28" rx="6" fill="${color}" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
      <rect x="5" y="6" width="10" height="8" rx="2" fill="rgba(255,255,255,0.6)"/>
      <rect x="21" y="6" width="10" height="8" rx="2" fill="rgba(255,255,255,0.6)"/>
      <rect x="4" y="18" width="28" height="8" rx="2" fill="rgba(0,0,0,0.2)"/>
      <text x="18" y="26" text-anchor="middle" fill="white" font-size="8" font-weight="bold" font-family="Inter,sans-serif">BUS</text>
      <polygon points="18,38 11,30 25,30" fill="${color}"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [36, 42],
    iconAnchor: [18, 42],
    popupAnchor: [0, -42],
  });
}

function FlyToSelected({ selectedId, positions }) {
  const map = useMap();
  useEffect(() => {
    if (selectedId && positions[selectedId]) {
      const p = positions[selectedId];
      map.flyTo([p.latitude, p.longitude], 15, { duration: 1.5 });
    }
  }, [selectedId, positions, map]);
  return null;
}

export default function LiveTracking({ busPositions: wsPositions }) {
  const [positions, setPositions] = useState({});
  const [selectedBus, setSelectedBus] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load initial positions
  useEffect(() => {
    getLivePositions()
      .then(data => {
        const map = {};
        data.forEach(p => { map[p.bus_id] = p; });
        setPositions(map);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Merge live WebSocket updates
  useEffect(() => {
    if (Object.keys(wsPositions).length > 0) {
      setPositions(prev => ({ ...prev, ...wsPositions }));
    }
  }, [wsPositions]);

  const posList = Object.values(positions);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Live GPS Tracking</h1>
          <p className="page-subtitle">{posList.length} buses tracked — updates every 5 seconds</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {Object.entries(STATUS_COLORS).slice(0,3).map(([status, color]) => (
            <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
              {status.replace('_', ' ')}
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, height: 'calc(100vh - 180px)' }}>
        {/* Map */}
        <div className="map-container" style={{ height: '100%' }}>
          {!loading && (
            <MapContainer
              center={[11.0168, 76.9558]}
              zoom={12}
              style={{ height: '100%', width: '100%' }}
              zoomControl={true}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap'
              />
              <FlyToSelected selectedId={selectedBus} positions={positions} />
              {posList.map(pos => (
                <Marker
                  key={pos.bus_id}
                  position={[pos.latitude, pos.longitude]}
                  icon={createBusIcon(pos.status)}
                  eventHandlers={{ click: () => setSelectedBus(pos.bus_id) }}
                >
                  <Popup>
                    <div style={{ fontFamily: 'Inter, sans-serif', minWidth: 160 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8, color: STATUS_COLORS[pos.status] || '#06b6d4' }}>
                        🚌 {pos.bus_number}
                      </div>
                      <div style={{ fontSize: 12, marginBottom: 4 }}>📍 {pos.route}</div>
                      <div style={{ fontSize: 12, marginBottom: 4 }}>🚗 {pos.speed_kmh?.toFixed(1)} km/h</div>
                      <div style={{ fontSize: 12, marginBottom: 4 }}>👤 {pos.driver_name || 'Unknown'}</div>
                      <div style={{ fontSize: 12 }}>🧑‍🎓 {pos.current_students}/{pos.capacity} students</div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}
          {loading && <div className="loading-state"><div className="spinner" /><span>Loading map…</span></div>}
        </div>

        {/* Bus list panel */}
        <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {posList.length === 0 && (
            <div className="panel" style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              <Navigation size={28} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
              No GPS data yet.<br/>Start the backend server and seed data.
            </div>
          )}
          {posList.sort((a,b) => a.bus_number.localeCompare(b.bus_number)).map(pos => {
            const isSelected = selectedBus === pos.bus_id;
            const color = STATUS_COLORS[pos.status] || '#06b6d4';
            const isOverspeed = pos.speed_kmh > 20;
            return (
              <div
                key={pos.bus_id}
                className="panel"
                onClick={() => setSelectedBus(isSelected ? null : pos.bus_id)}
                style={{
                  cursor: 'pointer',
                  border: isSelected ? `1px solid ${color}` : '1px solid var(--card-border)',
                  boxShadow: isSelected ? `0 0 16px ${color}33` : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ padding: '14px 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontWeight: 700, color: color, fontFamily: 'var(--font-mono)' }}>{pos.bus_number}</span>
                    <span className={`badge badge-${pos.status === 'in_campus' ? 'success' : pos.status === 'on_route' ? 'info' : 'muted'}`}>
                      {pos.status?.replace('_', ' ')}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>📍 {pos.route}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      <Gauge size={11} style={{ display: 'inline', marginRight: 4 }} />
                      <span style={{ color: isOverspeed ? 'var(--danger)' : 'var(--text-secondary)', fontWeight: isOverspeed ? 700 : 400 }}>
                        {pos.speed_kmh?.toFixed(1)} km/h
                        {isOverspeed && ' ⚠'}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      <Users size={11} style={{ display: 'inline', marginRight: 4 }} />
                      <span style={{ color: 'var(--text-secondary)' }}>{pos.current_students}/{pos.capacity}</span>
                    </div>
                  </div>
                  {pos.driver_name && (
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                      👤 {pos.driver_name}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
