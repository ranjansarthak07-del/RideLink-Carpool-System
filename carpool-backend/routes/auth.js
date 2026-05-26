const express = require("express");
const router = express.Router();
const db = require("../config/db");

// ✅ SIGNUP
router.post("/signup", (req, res) => {
  const { name, email, password, phone, gender } = req.body;

  const sql = `
    INSERT INTO users (name, email, password, phone, gender) 
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(sql, [name, email, password, phone, gender], (err, result) => {
    if (err) {
      console.log("SIGNUP ERROR:", err); // 🔥 debug
      return res.status(500).json(err);
    }

    res.json({ message: "User created successfully" });
  });
});


// ✅ LOGIN
router.post("/login", (req, res) => {
  const { email, password } = req.body;

  const sql = "SELECT * FROM users WHERE email=? AND password=?";

  db.query(sql, [email, password], (err, results) => {
    if (err) {
      console.log("LOGIN ERROR:", err);
      return res.status(500).json(err);
    }

    if (results.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    res.json(results[0]);
  });
});

module.exports = router;
