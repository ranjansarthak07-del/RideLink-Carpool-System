const express = require("express");
const router = express.Router();
const db = require("../config/db");

// 💰 GET WALLET BALANCE
router.get("/:user_id", (req, res) => {
  const { user_id } = req.params;

  db.query(
    "SELECT balance FROM wallet WHERE user_id=?",
    [user_id],
    (err, result) => {
      if (err) return res.status(500).json(err);

      if (result.length === 0) {
        return res.json({ balance: 0 });
      }

      // 🔥 ensure number
      res.json({ balance: Number(result[0].balance) });
    }
  );
});

// 📄 GET TRANSACTIONS
router.get("/transactions/:user_id", (req, res) => {
  const { user_id } = req.params;

  db.query(
    `SELECT * FROM wallet_transactions 
     WHERE user_id=? 
     ORDER BY created_at DESC`,
    [user_id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
});

// 🔥 ADD MONEY (FIXED DECIMAL BUG + UPSERT)
router.post("/add", (req, res) => {
  const { user_id, amount } = req.body;

  if (!user_id || !amount) {
    return res.status(400).json({ message: "Invalid data" });
  }

  const amt = parseFloat(amount); // 🔥 FIX

  db.query(
    `INSERT INTO wallet (user_id, balance)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE balance = balance + ?`,
    [user_id, amt, amt],
    (err) => {
      if (err) return res.status(500).json(err);

      db.query(
        `INSERT INTO wallet_transactions
         (user_id, amount, type, description)
         VALUES (?, ?, 'CREDIT', 'Wallet top-up')`,
        [user_id, amt],
        (err) => {
          if (err) return res.status(500).json(err);

          res.json({ message: "₹500 added successfully" });
        }
      );
    }
  );
});

module.exports = router;
