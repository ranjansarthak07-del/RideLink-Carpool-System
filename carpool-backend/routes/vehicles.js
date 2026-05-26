const express = require("express");
const router = express.Router();
const db = require("../config/db");

// ➕ ADD VEHICLE
router.post("/add", (req, res) => {
  const { user_id, car_type, car_number, total_seats } = req.body;

  if (!user_id || !car_type || !car_number) {
    return res.status(400).json({ message: "user_id, car_type and car_number are required" });
  }

  db.query(
    `INSERT INTO vehicles (user_id, car_type, car_number, total_seats)
     VALUES (?, ?, ?, ?)`,
    [user_id, car_type, car_number, total_seats],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({
        message: "Vehicle added 🚗",
        vehicle_id: result.insertId
      });
    }
  );
});

// 📄 GET USER VEHICLES
router.get("/:user_id", (req, res) => {
  db.query(
    "SELECT * FROM vehicles WHERE user_id=?",
    [req.params.user_id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
});

module.exports = router;

