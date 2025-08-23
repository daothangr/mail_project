require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

const authRoutes = require('./routes/auth.routes');
const mailRoutes = require('./routes/mail.routes');
const laoidRoutes = require('./routes/laoid.routes');

const { getClient } = require('./services/imap.manager');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/download', express.static(path.join(__dirname, 'attachments')));

app.use('/', authRoutes);
app.use('/', mailRoutes);
app.use('/', laoidRoutes);

const PORT = process.env.PORT || 3000;

// WebSocket for realtime mail
const wss = new WebSocket.Server({ port: 4000 });
wss.on('connection', (ws, req) => {
  const params = new URLSearchParams(req.url.replace(/^\/\?/, ''));
  const token = params.get('token');
  if (!token) return ws.close();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const email = decoded.email;
    const imap = getClient(email);
    if (!imap) return ws.close();

    console.log(`🔌 WebSocket connected for ${email}`);

    const mailListener = (numNewMsgs) => {

      console.log(`📩 ${email} nhận ${numNewMsgs} thư mới`);
      ws.send(JSON.stringify({ type: 'new_mail', count: numNewMsgs }));
    };

    imap.on('mail', mailListener);

    ws.on('close', () => {
      console.log(`❌ WS closed for ${email}`);
      imap.removeListener('mail', mailListener); 
    });

  } catch (err) {
    ws.close();
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

