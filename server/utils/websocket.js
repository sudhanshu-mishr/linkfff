const jwt = require('jsonwebtoken');

// Map of userId -> Set of WebSocket connections
const clients = new Map();

function getUserIdFromToken(token) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded.id;
  } catch {
    return null;
  }
}

function sendToUser(userId, data) {
  const userIdStr = userId.toString();
  const sockets = clients.get(userIdStr);
  if (!sockets) return;
  const payload = JSON.stringify(data);
  sockets.forEach(ws => {
    if (ws.readyState === 1) { // OPEN
      ws.send(payload);
    }
  });
}

function wsHandler(ws, req) {
  let userId = null;

  // Parse token from query string or cookie
  const urlParams = new URLSearchParams(req.url.split('?')[1] || '');
  const token = urlParams.get('token');

  if (token) {
    userId = getUserIdFromToken(token);
  }

  if (!userId) {
    ws.close(4001, 'Unauthorized');
    return;
  }

  // Register connection
  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId).add(ws);

  // Send online confirmation
  ws.send(JSON.stringify({ type: 'connected', userId }));

  ws.on('message', (raw) => {
    try {
      const data = JSON.parse(raw);

      // Handle ping/keepalive
      if (data.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }));
      }

      // Handle typing indicator
      if (data.type === 'typing' && data.to) {
        sendToUser(data.to, { type: 'typing', from: userId });
      }

      // Handle read receipt
      if (data.type === 'read' && data.from) {
        sendToUser(data.from, { type: 'read', by: userId });
      }
    } catch (err) {
      // ignore malformed messages
    }
  });

  ws.on('close', () => {
    if (userId) {
      const sockets = clients.get(userId);
      if (sockets) {
        sockets.delete(ws);
        if (sockets.size === 0) clients.delete(userId);
      }
    }
  });

  ws.on('error', () => ws.close());
}

module.exports = { wsHandler, sendToUser };
