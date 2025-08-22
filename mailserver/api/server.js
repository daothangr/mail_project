const express = require("express");
const bodyParser = require("body-parser");
const { exec } = require("child_process");

const app = express();
app.use(bodyParser.json());

app.post("/add-user", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "Missing email or password" });
    }

    // Lệnh tạo user ảo trong docker-mailserver
    const cmd = `docker exec mailserver setup email add ${email} ${password}`;

    exec(cmd, (err, stdout, stderr) => {
        if (err) {
            console.error("❌ Error creating user:", stderr);
            return res.status(500).json({ error: "Failed to create user", details: stderr });
        }

        console.log(`✅ User added: ${email}`);
        res.json({ message: "User created successfully", output: stdout.trim() });
    });
});

const PORT = 3001;
app.listen(PORT, () => {
    console.log(`🚀 API server is running on port ${PORT}`);
});
