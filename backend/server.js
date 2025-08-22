const express = require('express');
const mysql = require('mysql2/promise'); 
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
require('dotenv').config();
const nodemailer = require('nodemailer');
const Imap = require('imap');
const { simpleParser } = require('mailparser');
const MailComposer = require('nodemailer/lib/mail-composer');
const WebSocket = require('ws');
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT;

// Connect to MySQL database Web
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});




// Function to send user to Mailserver
const axios = require('axios');

async function registerMailUser(email, password) {
  try {
    const res = await axios.post('http://mail-api:3001/add-user', {
      email,
      password
    });

    console.log('📬 Mailserver response:', res.data);
  } catch (err) {
    console.error('❌ Failed to register mail user:', err.message);
  }
}

//Function login Imap
const imapClients = new Map();
async function connectImap(email, password) {
  const imap = new Imap({
    user: email,
    password: password,
    host: 'mail',
    port: 143,
    tls: false,
    authTimeout: 3000, 
  });


  imap.once('ready', () => {
    console.log(`✅ IMAP connected for ${email}`);
  });
  imap.once('error', (err) => {
    console.error(`❌ IMAP error for ${email}:`, err);
  });

  imap.once('end', () => {
    console.log(`🔌 IMAP connection ended for ${email}`);
  });

  imap.connect();
  console.log(imapClients.size);

  imapClients.set(email, imap);
}

// API register
app.post('/signup', async (req, res) => {
  const { firstname, lastname, username, password } = req.body;

  if (!firstname || !lastname || !username || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    const email = `${username}@daothang.com`.toLowerCase();
    const [users] = await db.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    if (users.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const [result] = await db.query(
      'INSERT INTO users (firstname, lastname, username, email, password) VALUES (?, ?, ?, ?, ?)',
      [firstname, lastname, username, email, hashedPassword]
    );

    registerMailUser(email, password);

    const token = jwt.sign(
      { id: result.insertId, email: email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    connectImap(email, password);

    res.json({ success: true, token });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// API Login
app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    connectImap(user.email, password);

    res.json({ success: true, token });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// API login by LaoId
app.post("/laoid/auth/callback", async (req, res) => {
  const { authorization_code } = req.body;

  try {
    // 1. Gửi authorization_code để lấy access_token
    const response = await fetch("https://demo-sso.tinasoft.io/api/v1/third-party/verify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Accept-Language": "vi" 
      },
      body: JSON.stringify({
        code: authorization_code,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET
      })
    });

    const tokenData = await response.json();

    if (!tokenData?.data?.accessToken) {
      return res.status(400).json({ message: "Không lấy được access token", raw: tokenData });
    }

    const accessToken = tokenData.data.accessToken;

    const userRes = await fetch("https://demo-sso.tinasoft.io/api/v1/third-party/me", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Accept-Language": "vi",
        "Authorization": `Bearer ${accessToken}`,
        "x-api-key": process.env.CLIENT_ID
      }
    });

    const userData = await userRes.json();

    if (!userData.success) {
      return res.status(400).json({ message: "Lấy thông tin người dùng thất bại" });
    }

    const username = userData.data.username;
    const firstName = userData.data.firstName;
    const lastName = userData.data.lastName;
    const email = `${username}@daothang.com`.toLowerCase();
    const password = "bcryptlaoid"; 

    const [users] = await db.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    let userId;

    if (users.length === 0) {
      const [result] = await db.query(
        'INSERT INTO users (firstname, lastname, username, email, password) VALUES (?, ?, ?, ?, ?)',
        [firstName, lastName, username, email, password]
      );
      registerMailUser(email, password);
      userId = result.insertId;
    } else {
      userId = users[0].id;
    }

    const token = jwt.sign(
      { id: userId, email: email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    connectImap(email, password);

    res.json({ success: true, token, user: { email } });

  } catch (err) {
    console.error("Lỗi khi gọi LaoID:", err);
    res.status(500).json({
      message: "Lỗi hệ thống khi kết nối LaoID"
    });
  }
});


// Middleware to authenticate JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization']; 
  const token = authHeader && authHeader.split(' ')[1]; 

  if (!token) return res.status(401).json({ error: 'Token not found' });

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  req.user = decoded;
  next();
};

// API logout
app.post('/logout', authenticateToken, async (req, res) => {
  const email = req.user.email;

  const imapConn = imapClients.get(email);
  if (imapConn) {
    try {
      await imapConn.end(); 
      imapClients.delete(email); 
      console.log(`✅ Đã ngắt IMAP cho ${email}`);
    } catch (err) {
      console.error('❌ Lỗi ngắt IMAP:', err);
    }
  }

  res.json({ message: 'Logged out' });
});


// Middleware to serve static files
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     cb(null, 'uploads/'); // lưu vào thư mục uploads
//   },
//   filename: (req, file, cb) => {
//     const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
//     cb(null, uniqueSuffix + path.extname(file.originalname));
//   }
// });
// const upload = multer({ storage });


// API send email
const storage = multer.memoryStorage();
const upload = multer({ storage });
app.post('/send-email', authenticateToken, upload.array("attachments"), async (req, res) => {
  const { to, subject, body } = req.body;

  try {
    const email = req.user.email;

    const mailOptions = {
      from: email,
      to,
      subject,
      text: body,
      attachments: req.files.map(file => ({
        filename: file.originalname,
        content: file.buffer,
      }))
    };

    const mail = new MailComposer(mailOptions);
    const rawMessage = await new Promise((resolve, reject) => {
      mail.compile().build((err, message) => {
        if (err) reject(err);
        else resolve(message);
      });
    });

    const transporter = nodemailer.createTransport({
      host: 'mail',
      port: 25,
      secure: false,
      tls: {
        rejectUnauthorized: false,
      },
    });

    await transporter.sendMail(mailOptions);

    const imap = imapClients.get(req.user.email);

    if (imap.state === 'authenticated') {
      imap.append(rawMessage, { mailbox: 'Sent', flags: ['\\Seen'] }, (err) => {
        if (err) {
          console.error('❌ Lỗi lưu Sent:', err);
        } else {
          console.log('✅ Đã lưu thư vào Sent');
        }
      });
    }

    res.json({ message: true });

  } catch (err) {
    console.error('Email send error:', err);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

const boxMap = {
  inbox: 'INBOX',
  sent: 'Sent',
  draftbox: 'Drafts',
  junk: 'Junk',
  trash: 'Trash',
};

  // Function Search IMAP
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

// API get emails
app.get('/emails/:box', authenticateToken, async (req, res) => {

  const category = req.params.box?.toLowerCase();
  const imapBox = boxMap[category];
  if (!imapBox) {
    return res.status(400).json({ error: 'Mailbox không hợp lệ' });
  }

  let imap = imapClients.get(req.user.email);
  if (!imap) {
    connectImap(req.user.email, "123");
    imap = imapClients.get(req.user.email);
  }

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

  const processFetch = (fetcher, totalMessages) => {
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
});

app.post('/emails/:box/:uid', authenticateToken, async (req, res) => {
  const category = req.params.box?.toLowerCase();
  const uid = req.params.uid;
  const imapBox = boxMap[category];
  if (!imapBox) {
    return res.status(400).json({ error: 'Mailbox không hợp lệ' });
  }

  const imap = imapClients.get(req.user.email);  

    imap.openBox(imapBox, false, (err, box) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'Không thể mở mailbox' });
        }

        // Đánh dấu thư đã đọc
        imap.addFlags(uid, '\\Seen', (err) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ error: 'Không thể đánh dấu thư đã đọc' });
            }

            return res.json({ message: 'Thư đã được đánh dấu là đã đọc', uid, box: imapBox });
        });
    });

  // if (imap.state === 'authenticated') {
  //   fetchEmails();
  // } else {
  //   imap.once('ready', fetchEmails);
  // }

})


//API download attachment


// WebSocket for realtime mail
const wss = new WebSocket.Server({ port: 4000 });
wss.on('connection', (ws, req) => {
  const params = new URLSearchParams(req.url.replace(/^\/\?/, ''));
  const token = params.get('token');
  if (!token) return ws.close();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const email = decoded.email;
    const imap = imapClients.get(email);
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
  console.log(` running on port ${PORT}`);
});
