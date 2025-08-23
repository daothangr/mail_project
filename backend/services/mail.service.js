const MailComposer = require('nodemailer/lib/mail-composer');
const transporter = require('../config/mailer');
const { getClient, reconnectImapByEmail } = require('./imap.manager');

async function buildRawMessage(mailOptions) {
  const mail = new MailComposer(mailOptions);
  return new Promise((resolve, reject) => {
    mail.compile().build((err, message) => {
      if (err) return reject(err);
      resolve(message);
    });
  });
}

async function sendMail(mailOptions) {
  await transporter.sendMail(mailOptions);
}

async function saveToSent(userEmail, rawMessage) {
  let imap = getClient(userEmail);
  if (!imap) {
    await reconnectImapByEmail(userEmail);
    imap = getClient(userEmail);
  }
  if (!imap) return;
  if (imap.state === 'authenticated') {
    imap.append(rawMessage, { mailbox: 'Sent', flags: ['\\Seen'] }, (err) => {
      if (err) console.error('❌ Lỗi lưu Sent:', err);
      else console.log('✅ Đã lưu thư vào Sent');
    });
  }
}

module.exports = { buildRawMessage, sendMail, saveToSent };
