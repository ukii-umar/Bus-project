/**
 * WebSocket client — maintains a persistent connection to the backend.
 * Reconnects automatically on disconnect.
 */

const WS_URL = 'ws://localhost:8000/ws';
let ws = null;
let handlers = {};
let reconnectTimer = null;
let clientId = null;

function generateClientId() {
  return 'dash_' + Math.random().toString(36).slice(2, 9);
}

function connect(onStatusChange) {
  if (!clientId) clientId = generateClientId();

  try {
    ws = new WebSocket(`${WS_URL}/${clientId}`);

    ws.onopen = () => {
      console.log('[WS] Connected');
      onStatusChange?.('connected');
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        const h = handlers[msg.type];
        if (h) h(msg);
        // Also call wildcard handler
        if (handlers['*']) handlers['*'](msg);
      } catch (e) {
        console.warn('[WS] Parse error', e);
      }
    };

    ws.onerror = () => {
      console.warn('[WS] Error');
    };

    ws.onclose = () => {
      console.warn('[WS] Disconnected — reconnecting in 3s');
      onStatusChange?.('disconnected');
      ws = null;
      reconnectTimer = setTimeout(() => connect(onStatusChange), 3000);
    };
  } catch (e) {
    console.error('[WS] Failed to connect', e);
    reconnectTimer = setTimeout(() => connect(onStatusChange), 5000);
  }
}

function disconnect() {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  if (ws) ws.close();
  ws = null;
}

function on(type, handler) {
  handlers[type] = handler;
}

function off(type) {
  delete handlers[type];
}

function send(msg) {
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function ping() {
  send({ type: 'ping' });
}

export default { connect, disconnect, on, off, send, ping };
