const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { findByEmail, createUser } = require('../services/user.service');
const { registerMailUser } = require('../services/mailserver.service');
const { connectImap, endClient } = require('../services/imap.manager');

async function signup(req, res) {
  const { firstname, lastname, username, password } = req.body;
  if (!firstname || !lastname || !username || !password) return res.status(400).json({ message: 'All fields are required' });

  try {
    const email = `${username}@daothang.com`.toLowerCase();
    const users = await findByEmail(email);
    if (users.length > 0) return res.status(400).json({ message: 'User already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await createUser({ firstname, lastname, username, email, password: hashedPassword });

    registerMailUser(email, password); 
    await connectImap(email, password);

    const token = jwt.sign({ id: result.insertId, email }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ success: true, token });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  try {
    const users = await findByEmail(email);
    if (users.length === 0) return res.status(401).json({ message: 'Invalid email or password' });

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid username or password' });

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1d' });

    await connectImap(user.email, password);

    res.json({ success: true, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

async function logout(req, res) {
  const email = req.user.email;
  try {
    await endClient(email);
    res.json({ message: 'Logged out' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error during logout' });
  }
}

module.exports = { signup, login, logout };
