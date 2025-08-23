const db = require('../config/db');

async function findByEmail(email) {
  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows;
}

async function createUser({ firstname, lastname, username, email, password }) {
  const [result] = await db.query(
    'INSERT INTO users (firstname, lastname, username, email, password) VALUES (?, ?, ?, ?, ?)',
    [firstname, lastname, username, email, password]
  );
  return result;
}

module.exports = { findByEmail, createUser };
