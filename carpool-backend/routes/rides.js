const express = require("express");
const router = express.Router();
const db = require("../config/db");


// 🚀 CREATE RIDE (UPDATED)
router.post("/create", (req, res) => {
  const {
    driver_id,
    vehicle_id,
    source,
    destination,
    total_distance,
    price_per_km,
    available_seats,
    ride_date,
    ride_time,
    vehicle_number,
    driver_name,
    contact_number,
    gender_preference,
    stops,
    user_id
  } = req.body;

  if (!user_id) {
    return res.status(400).json({ message: "User ID is required" });
  }

  if (!ride_date) {
    return res.status(400).json({ message: "Ride date is required" });
  }

  if (!ride_time) {
    return res.status(400).json({ message: "Ride time is required" });
  }

  const rideTotalDistance = Number(total_distance || 0);
  const totalStopDistance = Array.isArray(stops)
    ? stops.reduce((sum, s) => sum + (Number(s?.distance_from_start || 0)), 0)
    : 0;

  if (totalStopDistance > rideTotalDistance) {
    return res.status(400).json({ message: "Total stops distance cannot exceed ride total distance" });
  }

  const normalizedRideTime = /^\d{2}:\d{2}$/.test(ride_time)
    ? `${ride_time}:00`
    : ride_time;

  // Strict local datetime validation (no string comparison)
  const now = new Date();
  const [year, month, day] = ride_date.split("-").map(Number);
  const [hour, minute, second = 0] = ride_time.split(":").map(Number);

  const selectedRideDateTime = new Date(
    year,
    month - 1,
    day,
    hour,
    minute,
    second,
    0
  );

  const invalidDateTime =
    Number.isNaN(selectedRideDateTime.getTime()) ||
    selectedRideDateTime.getFullYear() !== year ||
    selectedRideDateTime.getMonth() !== month - 1 ||
    selectedRideDateTime.getDate() !== day;

  if (invalidDateTime) {
    return res.status(400).json({ message: "Invalid ride date or time" });
  }

  if (selectedRideDateTime.getTime() < now.getTime()) {
    return res.status(400).json({ message: "Cannot create ride for past date and time" });
  }

  const sql = `
    INSERT INTO rides
    (driver_id, source, destination, total_distance, price_per_km, available_seats, ride_date, ride_time, vehicle_number, driver_name, contact_number, gender_preference)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [
      driver_id,
      source,
      destination,
      total_distance,
      price_per_km,
      available_seats,
      ride_date,
      normalizedRideTime,
      vehicle_number,
      driver_name,
      contact_number,
      gender_preference || "ANY"
    ],
    (err, result) => {
      if (err) return res.status(400).json(err);

      let pendingOperations = 1;
      let responseSent = false;

      const finishIfDone = () => {
        pendingOperations -= 1;
        if (!responseSent && pendingOperations === 0) {
          responseSent = true;
          res.json({
            message: "Ride created",
            ride_id: result.insertId
          });
        }
      };

      const failIfNeeded = (error) => {
        if (!responseSent) {
          responseSent = true;
          res.status(400).json(error);
        }
      };

      // 🔥 ADD CREATOR AS CONFIRMED PASSENGER (with duplicate check)
      pendingOperations += 1;
      db.query(
        "SELECT COUNT(*) as count FROM bookings WHERE user_id=? AND ride_id=?",
        [user_id, result.insertId],
        (err, countResult) => {
          if (err) {
            failIfNeeded(err);
            return;
          }

          // Only insert if creator is not already a passenger
          if (countResult[0].count === 0) {
            pendingOperations += 1;
            db.query(
              `INSERT INTO bookings
               (user_id, ride_id, booking_status)
               VALUES (?, ?, 'CONFIRMED')`,
              [user_id, result.insertId],
              (err) => {
                if (err) {
                  failIfNeeded(err);
                  return;
                }

                finishIfDone();
              }
            );
          }

          finishIfDone();
        }
      );

      // 🔥 INSERT STOPS
      if (stops && stops.length > 0) {
        stops.forEach((s, index) => {
          pendingOperations += 1;
          db.query(
            `INSERT INTO ride_stops
             (ride_id, stop_name, stop_order, distance_from_start)
             VALUES (?, ?, ?, ?)` ,
            [
              result.insertId,
              s.stop_name,
              index + 1,
              s.distance_from_start
            ]
            ,
            (err) => {
              if (err) {
                failIfNeeded(err);
                return;
              }

              finishIfDone();
            }
          );
        });
      }

      finishIfDone();
    }
  );
});


// 🔍 SEARCH RIDES (UPDATED FULL)
router.get("/search", (req, res) => {
  const { source, destination } = req.query;

  const sql = `
    SELECT DISTINCT
      r.ride_id,
      r.source,
      r.destination,
      r.ride_date,
      r.ride_time,
      r.available_seats,
      r.price_per_km,
      r.total_distance,
      r.driver_name,
      r.contact_number,
      calc_fare(r.total_distance, r.price_per_km) AS total_fare
    FROM ride_search_view r
    WHERE (
      r.source LIKE ?
      OR r.destination LIKE ?
      OR r.stop_name LIKE ?
      OR r.stop_name LIKE ?
    )
    AND r.available_seats > 0
    AND r.ride_status = 'ACTIVE'
    AND r.ride_date >= CURDATE()
  `;

  db.query(
    sql,
    [`%${source}%`, `%${destination}%`, `%${source}%`, `%${destination}%`],
    async (err, rides) => {
      if (err) {
        console.error("SEARCH ERROR:", err);
        return res.status(500).json({ message: "Server error" });
      }

      const getPassengers = (ride) => {
        return new Promise((resolve) => {
          db.query(
            `SELECT u.name, u.phone
             FROM bookings b
             JOIN users u ON b.user_id = u.user_id
             WHERE b.ride_id = ? AND b.booking_status='CONFIRMED'`,
            [ride.ride_id],
            (err, users) => {
              ride.passengers = users || [];
              resolve(ride);
            }
          );
        });
      };

      const getStops = (ride) => {
        return new Promise((resolve) => {
          db.query(
            `SELECT stop_name, stop_order, distance_from_start FROM ride_stops
             WHERE ride_id=?
             ORDER BY stop_order ASC`,
            [ride.ride_id],
            (err, stops) => {
              if (err) {
                console.log("STOPS ERROR:", err);
                ride.stops = [];
              } else {
                // Construct full stops list: source -> intermediate stops -> destination
                const allStops = [
                  { stop_name: ride.source, stop_order: 0, distance_from_start: 0 },
                  ...(stops || []),
                  { stop_name: ride.destination, stop_order: 999, distance_from_start: ride.total_distance }
                ];
                ride.stops = allStops;
              }
              resolve(ride);
            }
          );
        });
      };

      const result = await Promise.all(
        rides.map(async (r) => {
          r = await getPassengers(r);
          r = await getStops(r);
          return r;
        })
      );

      // Add first passenger details to top level for frontend compatibility
      const enrichedResult = result.map(r => {
        r.stops = r.stops || [];
        r.passengers = r.passengers || [];

        if (r.passengers && r.passengers.length > 0) {
          r.passenger_name = r.passengers[0].name;
          r.passenger_phone = r.passengers[0].phone;
        }
        return r;
      });

      res.json(enrichedResult);
    }
  );
});


// 🔥 NEW: GET STOPS
router.get("/stops/:ride_id", (req, res) => {
  db.query(
    `SELECT * FROM ride_stops WHERE ride_id=? ORDER BY stop_order`,
    [req.params.ride_id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
});


// ➕ ADD STOP
router.post("/add-stop", (req, res) => {
  const { ride_id, stop_name, stop_order, distance_from_start } = req.body;

  db.query(
    `INSERT INTO ride_stops
     (ride_id, stop_name, stop_order, distance_from_start)
     VALUES (?, ?, ?, ?)`,
    [ride_id, stop_name, stop_order, distance_from_start],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Stop added" });
    }
  );
});


// 🚗 LIVE TRACKING API
router.get("/tracking/:ride_id", (req, res) => {
  const { ride_id } = req.params;

  db.query(
    "SELECT * FROM live_tracking WHERE ride_id=? ORDER BY tracking_id ASC",
    [ride_id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
});

module.exports = router;








