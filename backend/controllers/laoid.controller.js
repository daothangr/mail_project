const jwt = require('jsonwebtoken');
const { findByEmail, createUser } = require('../services/user.service');
const { registerMailUser } = require('../services/mailserver.service');
const { connectImap } = require('../services/imap.manager');

async function laoidCallback(req, res) {
  const { authorization_code } = req.body;
  try {
    const response = await fetch("https://demo-sso.tinasoft.io/api/v1/third-party/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Accept-Language": "vi" },
      body: JSON.stringify({ code: authorization_code, clientId: process.env.CLIENT_ID, clientSecret: process.env.CLIENT_SECRET })
    });
    const tokenData = await response.json();
    if (!tokenData?.data?.accessToken) return res.status(400).json({ message: "Không lấy được access token", raw: tokenData });

    const accessToken = tokenData.data.accessToken;
    const userRes = await fetch("https://demo-sso.tinasoft.io/api/v1/third-party/me", {
      method: "GET",
      headers: { "Content-Type": "application/json", "X-Accept-Language": "vi", "Authorization": `Bearer ${accessToken}`, "x-api-key": process.env.CLIENT_ID }
    });
    const userData = await userRes.json();
    if (!userData.success) return res.status(400).json({ message: "Lấy thông tin người dùng thất bại" });

    const username = userData.data.username;
    const firstName = userData.data.firstName;
    const lastName = userData.data.lastName;
    const email = `${username}@daothang.com`.toLowerCase();
    const password = "bcryptlaoid";

    const users = await findByEmail(email);
    let userId;
    if (users.length === 0) {
      const result = await createUser({ firstname: firstName, lastname: lastName, username, email, password });
      registerMailUser(email, password);
      userId = result.insertId;
    } else {
      userId = users[0].id;
    }

    const token = jwt.sign({ id: userId, email }, process.env.JWT_SECRET, { expiresIn: '1h' });
    await connectImap(email, password);
    res.json({ success: true, token, user: { email } });

  } catch (err) {
    console.error("Lỗi khi gọi LaoID:", err);
    res.status(500).json({ message: "Lỗi hệ thống khi kết nối LaoID" });
  }
}

module.exports = { laoidCallback };
