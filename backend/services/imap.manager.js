const Imap = require('imap');
const redisClient = require('../config/redis');

const imapClients = new Map();

function _createImap(email, password) {
  return new Imap({
    user: email,
    password,
    host: 'mail',
    port: 143,
    tls: false,
    authTimeout: 3000,
  });
}

async function connectImap(email, password) {
  if (!email || !password) throw new Error('email/password required');
  const imap = _createImap(email, password);

  imap.once('ready', () => console.log(`✅ IMAP connected for ${email}`));
  imap.once('error', (err) => console.error(`❌ IMAP error for ${email}:`, err));
  imap.once('end', () => console.log(`🔌 IMAP connection ended for ${email}`));

  imap.connect();
  imapClients.set(email, imap);

  try { await redisClient.hSet('imapUsers', email, password); } catch (e) { console.error(e); }
  return imap;
}

async function reconnectImapByEmail(email) {
  const password = await redisClient.hGet('imapUsers', email);
  if (!password) {
    console.log(`⚠️ Không tìm thấy user ${email} trong Redis`);
    return null;
  }
  return connectImap(email, password);
}

function getClient(email) {
  return imapClients.get(email);
}

async function endClient(email) {
  const imap = imapClients.get(email);
  if (!imap) return;
  try {
    if (typeof imap.end === 'function') imap.end();
  } catch (err) { console.error(err); }
  imapClients.delete(email);
  try { await redisClient.hDel('imapUsers', email); } catch (e) {}
}

module.exports = { connectImap, reconnectImapByEmail, getClient, endClient };
