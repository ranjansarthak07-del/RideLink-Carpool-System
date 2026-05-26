const express = require("express");
const router = express.Router();
const db = require("../config/db");


// 🚀 BOOK RIDE (UPGRADED)
router.post("/book", (req, res) => {
  const { user_id, ride_id, pickup_stop_id, drop_stop_id, seats, pickup, drop } = req.body;

  // 🔥 NEW: HANDLE STRING BASED STOPS (SNU / Chennai)
  const processBooking = (pickupObj, dropObj) => {

    if (!pickupObj || !dropObj) {
      return res.status(400).json({ message: "Invalid stops selected" });
    }

    if (pickupObj.stop_order >= dropObj.stop_order) {
      return res.status(400).json({
        message: "Drop must come after pickup"
      });
    }

    db.query("SELECT * FROM rides WHERE ride_id=?", [ride_id], (err, rideResult) => {
      if (err) return res.status(500).json(err);

      if (rideResult.length === 0) {
        return res.status(404).json({ message: "Ride not found" });
      }

      const ride = rideResult[0];

      if (ride.available_seats < (seats || 1)) {
        return res.status(400).json({ message: "Not enough seats available" });
      }

      // 🧠 GET USER
      db.query("SELECT * FROM users WHERE user_id=?", [user_id], (err, userResult) => {
        if (err) return res.status(500).json(err);

        const user = userResult[0];

        if (ride.gender_preference === "FEMALE" && user.gender !== "FEMALE") {
          return res.status(403).json({
            message: "Only female users can join this ride"
          });
        }

        // ❌ already booked
        db.query(
          "SELECT * FROM bookings WHERE user_id=? AND ride_id=?",
          [user_id, ride_id],
          (err, existing) => {
            if (err) return res.status(500).json(err);

            if (existing.length > 0) {
              return res.status(400).json({
                message: "You already joined this ride"
              });
            }

            // 📏 distance calculation
            const distance =
              dropObj.distance_from_start - pickupObj.distance_from_start;

            const seatsBooked = seats || 1;

            // 🔥 NEW FAIR SPLIT LOGIC
            const totalDistance = ride.total_distance;
            const totalRidePrice = ride.total_distance * ride.price_per_km;

            // 👉 total passengers (including current)
            db.query(
              "SELECT COUNT(*) as count FROM bookings WHERE ride_id=?",
              [ride_id],
              (err, countResult) => {
                if (err) return res.status(500).json(err);

                const currentPassengers = countResult[0].count;
                const totalPassengers = currentPassengers + 1;

                const totalPrice = ride.total_distance * ride.price_per_km;
                const expectedFare = Math.round((ride.total_distance * ride.price_per_km) / totalPassengers);

                db.query(
                  "SELECT balance FROM wallet WHERE user_id=?",
                  [user_id],
                  (err, walletResult) => {
                    if (err) return res.status(500).json(err);

                    const balance = walletResult[0]?.balance || 0;
                    if (balance < expectedFare) {
                      return res.status(400).json({ message: "Insufficient balance" });
                    }

                    let fare =
                      (distance / ride.total_distance) *
                      totalPrice /
                      totalPassengers;

                    fare = Math.round(fare);

                    // ✅ यहीं से wallet check
                        // 🚀 FINAL BOOKING INSERT (WITHOUT FARE DEDUCTION)
                        db.query(
                          `INSERT INTO bookings
                          (user_id, ride_id, pickup_stop_id, drop_stop_id, distance, fare, seats_booked, booking_status)
                          VALUES (?, ?, ?, ?, ?, ?, ?, 'CONFIRMED')`,
                          [
                            user_id,
                            ride_id,
                            pickupObj.stop_id || null,
                            dropObj.stop_id || null,
                            distance,
                            fare,
                            seatsBooked
                          ],
                          (err, result) => {
                            if (err) return res.status(500).json(err);

                            // 💳 PAYMENT ENTRY (PENDING - WILL BE SETTLED ON COMPLETION)
                            db.query(
                              `INSERT INTO payments
                               (booking_id, user_id, amount, payment_method, payment_status)
                               VALUES (?, ?, ?, 'WALLET', 'PENDING')`,
                              [result.insertId, user_id, fare],
                              (err) => { if (err) return res.status(500).json(err); }
                            );

                            // seats update
                            db.query(
                              "UPDATE rides SET available_seats = available_seats - ? WHERE ride_id=?",
                              [seatsBooked, ride_id],
                              (err) => { if (err) return res.status(500).json(err); }
                            );

                            res.json({
                              message: "Ride booked successfully",
                              estimated_fare: fare,
                              expected_fare: expectedFare,
                              distance,
                              seats: seatsBooked,
                              note: "Fare will be deducted when ride completes"
                            });
                          }
                        );
                  }
                );
              }
            );
          }
        );
      });
    });
  };

  // 🔥 NEW: FETCH ALL STOPS (INCLUDING SOURCE + DEST)
  db.query(
    `SELECT * FROM ride_stops WHERE ride_id=?`,
    [ride_id],
    (err, stops) => {
      if (err) return res.status(500).json(err);

      // 🔥 add source & destination manually
      db.query("SELECT * FROM rides WHERE ride_id=?", [ride_id], (err, rideRes) => {
        if (err) return res.status(500).json(err);

        const ride = rideRes[0];

        const allStops = [
          { stop_name: ride.source, stop_order: 0, distance_from_start: 0 },
          ...stops,
          {
            stop_name: ride.destination,
            stop_order: 999,
            distance_from_start: ride.total_distance
          }
        ];

        const pickupObj = allStops.find(s => s.stop_name == pickup);
        const dropObj = allStops.find(s => s.stop_name == drop);

        processBooking(pickupObj, dropObj);
      });
    }
  );
});


// 📄 बाकी code SAME है (छेड़ा नहीं)
router.get("/my-rides/:user_id", (req, res) => {
  const { user_id } = req.params;

  db.query(
    `SELECT b.*, r.source, r.destination, r.ride_date, r.ride_time, r.ride_status,
            s1.stop_name AS pickup, s2.stop_name AS drop_stop,
            d.name AS driver_name, d.phone AS driver_phone
     FROM bookings b
     JOIN rides r ON b.ride_id = r.ride_id
     JOIN users d ON r.driver_id = d.user_id
     LEFT JOIN ride_stops s1 ON b.pickup_stop_id = s1.stop_id
     LEFT JOIN ride_stops s2 ON b.drop_stop_id = s2.stop_id
     WHERE b.user_id=?`,
    [user_id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
});

router.post("/cancel", (req, res) => {
  const { user_id, ride_id } = req.body;

  db.query(
    "SELECT * FROM bookings WHERE user_id=? AND ride_id=?",
    [user_id, ride_id],
    (err, result) => {
      if (err) return res.status(500).json(err);

      if (result.length === 0) {
        return res.status(404).json({ message: "Booking not found" });
      }

      const booking = result[0];
      const refund = booking.fare;

      db.query(
        "UPDATE bookings SET booking_status='CANCELLED' WHERE booking_id=?",
        [booking.booking_id],
        (err) => { if (err) return res.status(500).json(err); }
      );

      db.query(
        "UPDATE rides SET available_seats = available_seats + ? WHERE ride_id=?",
        [booking.seats_booked, ride_id],
        (err) => { if (err) return res.status(500).json(err); }
      );

      db.query(
        "UPDATE wallet SET balance = balance + ? WHERE user_id=?",
        [refund, user_id],
        (err) => { if (err) return res.status(500).json(err); }
      );

      db.query(
        `INSERT INTO wallet_transactions
         (user_id, amount, type, description)
         VALUES (?, ?, 'CREDIT', 'Ride refund')`,
        [user_id, refund],
        (err) => { if (err) return res.status(500).json(err); }
      );

      res.json({ message: "Ride cancelled & refunded" });
    }
  );
});

router.post("/rate", (req, res) => {
  const { ride_id, from_user, to_user, rating, review } = req.body;

  db.query(
    "SELECT * FROM ratings WHERE ride_id=? AND from_user=? AND to_user=?",
    [ride_id, from_user, to_user],
    (err, existing) => {
      if (err) return res.status(500).json(err);

      if (existing.length > 0) {
        return res.status(400).json({ message: "Already rated" });
      }

      db.query(
        `INSERT INTO ratings (ride_id, from_user, to_user, rating, review)
         VALUES (?, ?, ?, ?, ?)`,
        [ride_id, from_user, to_user, rating, review],
        (err) => {
          if (err) return res.status(500).json(err);

          db.query(
            "SELECT AVG(rating) as avg FROM ratings WHERE to_user=?",
            [to_user],
            (err, result) => {
              if (err) return res.status(500).json(err);

              const avg = result[0].avg;

              db.query(
                "UPDATE users SET rating=? WHERE user_id=?",
                [avg, to_user],
                (err) => { if (err) return res.status(500).json(err); }
              );
            }
          );

          res.json({ message: "Rating submitted ⭐" });
        }
      );
    }
  );
});

router.post("/complete", (req, res) => {
  const { ride_id } = req.body;

  // 🔒 IDEMPOTENCY CHECK: Prevent duplicate completion
  db.query(
    "SELECT ride_status FROM rides WHERE ride_id=?",
    [ride_id],
    (err, rideStatus) => {
      if (err) return res.status(500).json(err);

      if (!rideStatus || rideStatus.length === 0) {
        return res.status(404).json({ message: "Ride not found" });
      }

      if (rideStatus[0].ride_status === 'COMPLETED') {
        return res.status(400).json({ message: "Ride already completed" });
      }

      // Only the stored procedure handles settlement, wallet deductions, and final status updates.
      db.query(
        "CALL complete_ride_and_settle(?)",
        [ride_id],
        (procErr) => {
          if (procErr) return res.status(500).json(procErr);
          res.json({ message: "Ride completed ✅" });
        }
      );
    }
  );
});

module.exports = router;



