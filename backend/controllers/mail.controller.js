const { buildRawMessage, sendMail, saveToSent } = require('../services/mail.service');
const { getClient, reconnectImapByEmail } = require('../services/imap.manager');
const simpleParser = require('mailparser').simpleParser;
const fs = require('fs');
const path = require('path');


async function sendEmailHandler(req, res) {
  try {
    const { to, subject, body } = req.body;
    const email = req.user.email;

    const attachments = (req.files || []).map(f => ({ filename: f.originalname, content: f.buffer }));
    const mailOptions = { from: email, to, subject, text: body, attachments };

    const rawMessage = await buildRawMessage(mailOptions);
    await sendMail(mailOptions);
    await saveToSent(email, rawMessage);

    res.json({ message: true });
  } catch (err) {
    console.error('Email send error:', err);
    res.status(500).json({ error: 'Failed to send email' });
  }
}

function buildSearchCriteria(filters) {
  let criteria = ['ALL'];

  if (filters.query) {
    criteria.push(['OR', ['HEADER', 'SUBJECT', filters.query], ['TEXT', filters.query]]);
  } else {
    if (filters.subject) criteria.push(['HEADER', 'SUBJECT', filters.subject]);
    if (filters.from) criteria.push(['FROM', filters.from]);
    if (filters.to) criteria.push(['TO', filters.to]);
    if (filters.dateFrom) criteria.push(['SINCE', new Date(filters.dateFrom)]);
    if (filters.dateTo) criteria.push(['BEFORE', new Date(filters.dateTo)]);
    if (filters.text) criteria.push(['TEXT', filters.text]);
  }

  return criteria.length > 1 ? criteria : ['ALL'];
}

const boxMap = {
  inbox: 'INBOX',
  sent: 'Sent',
  draftbox: 'Drafts',
  junk: 'Junk',
  trash: 'Trash',
};

async function getEmailsHandler(req, res) {
  const category = req.params.box?.toLowerCase();
  const imapBox = boxMap[category];
  if (!imapBox) return res.status(400).json({ error: 'Mailbox không hợp lệ' });

  let imap = getClient(req.user.email);
  if (!imap) {
    await reconnectImapByEmail(req.user.email);
    imap = getClient(req.user.email);
  }
  if (!imap) return res.status(500).json({ error: 'IMAP not connected' });

  let filters = {};
  if (req.query.filters) {
    try {
      filters = JSON.parse(req.query.filters);
    } catch {
      return res.status(400).json({ error: 'Filters không hợp lệ' });
    }
  }


  const fetchEmails = () => {
    imap.openBox(imapBox, true, (err, box) => {
      if (err) return res.status(500).json({ error: 'Không mở được hộp thư' });

      if (Object.keys(filters).length > 0) {
        const searchCriteria = buildSearchCriteria(filters);
        imap.search(searchCriteria, (err, results) => {
          if (err) return res.status(500).json({ error: 'Lỗi tìm kiếm thư' });
          if (!results || results.length === 0) return res.json([]);

          const f = imap.fetch(results, { bodies: '', markSeen: false });
          processFetch(f, results.length);
        });
      } else {
        if (box.messages.total === 0) return res.json([]);
        const f = imap.seq.fetch('1:*', { bodies: '', markSeen: false });
        processFetch(f, box.messages.total);
      }
    });
  };

  const processFetch = (fetcher) => {
    const fetchPromises = [];
    let responded = false;

    fetcher.on('message', (msg) => {
      let raw = '';
      let uid, seen = false;

      msg.on('attributes', (attrs) => {
        uid = attrs.uid;
        seen = attrs.flags.includes('\\Seen');
      });

      msg.on('body', (stream) => {
        stream.on('data', (chunk) => {
          raw += chunk.toString('utf8');
        });
      });

      const p = new Promise((resolve) => {
        msg.once('end', async () => {
          try {
            const parsed = await simpleParser(raw);

            const attachmentsInfo = [];
            const saveDir = path.join(__dirname, 'attachments', req.user.email);
            if (!fs.existsSync(saveDir)) fs.mkdirSync(saveDir, { recursive: true });

            if (parsed.attachments?.length > 0) {
              parsed.attachments.forEach(att => {
                const uniqueName = `${category}-${uid}-${att.filename}`;
                const filePath = path.join(saveDir, uniqueName);
                if (!fs.existsSync(filePath)) {
                  fs.writeFileSync(filePath, att.content);
                }
                attachmentsInfo.push({
                  filename: att.filename,
                  url: `/download/${req.user.email}/${uniqueName}`,
                });
              });
            }

            resolve({
              uid,
              seen,
              category,
              from: parsed.from?.text,
              to: parsed.to?.text,
              subject: parsed.subject,
              date: parsed.date,
              text: parsed.text,
              html: parsed.html,
              attachments: attachmentsInfo,
            });
          } catch (err) {
            console.error('❌ Lỗi phân tích email:', err);
            resolve(null);
          }
        });
      });

      fetchPromises.push(p);
    });

    fetcher.once('error', (err) => {
      if (!responded) {
        responded = true;
        console.error('❌ Lỗi fetch email:', err);
        return res.status(500).json({ error: 'Lỗi khi lấy thư' });
      }
    });

    fetcher.once('end', async () => {
      if (responded) return;
      responded = true;
      try {
        const results = (await Promise.all(fetchPromises)).filter(Boolean);
        return res.json(results);
      } catch (err) {
        console.error('❌ Lỗi xử lý toàn bộ thư:', err);
        return res.status(500).json({ error: 'Lỗi xử lý nội dung thư' });
      }
    });
  };

  if (imap.state === 'authenticated') {
    fetchEmails();
  } else {
    imap.once('ready', fetchEmails);
  }
}

async function markEmailReadHandler(req, res) {
  const category = req.params.box?.toLowerCase();
  const uid = req.params.uid;
  const imapBox = boxMap[category];
  if (!imapBox) return res.status(400).json({ error: 'Mailbox không hợp lệ' });

  const imap = getClient(req.user.email);
  if (!imap) return res.status(500).json({ error: 'IMAP not connected' });

  imap.openBox(imapBox, false, (err) => {
    if (err) return res.status(500).json({ error: 'Không thể mở mailbox' });
    imap.addFlags(uid, '\\Seen', (err) => {
      if (err) return res.status(500).json({ error: 'Không thể đánh dấu thư đã đọc' });
      return res.json({ message: 'Thư đã được đánh dấu là đã đọc', uid, box: imapBox });
    });
  });
}

module.exports = { sendEmailHandler, getEmailsHandler, markEmailReadHandler };
