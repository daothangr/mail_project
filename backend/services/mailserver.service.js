const axios = require('axios');

async function registerMailUser(email, password) {
  try {
    const res = await axios.post('http://mail-api:3001/add-user', { email, password });
    console.log('📬 Mailserver response:', res.data);
  } catch (err) {
    console.error('❌ Failed to register mail user:', err.message);
  }
}

module.exports = { registerMailUser };
