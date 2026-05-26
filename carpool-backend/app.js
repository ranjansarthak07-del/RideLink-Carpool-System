const simulator = require("./services/rideSimulator");
const db = require("./config/db");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

// ✅ ROUTES IMPORT
const authRoutes = require("./routes/auth");
const walletRoutes = require("./routes/wallet");
const rideRoutes = require("./routes/rides");
const bookingRoutes = require("./routes/booking");
const vehicleRoutes = require("./routes/vehicles"); // 🔥 NEW

// ✅ MIDDLEWARE
app.use(cors());
app.use(express.json());

// ✅ ROUTES USE
app.use("/auth", authRoutes);
app.use("/wallet", walletRoutes);
app.use("/rides", rideRoutes);
app.use("/booking", bookingRoutes);
app.use("/vehicles", vehicleRoutes); // 🔥 NEW

// 🔥 AUTO START RIDE SYSTEM
const RIDE_CHECK_INTERVAL_MS = 10000;
let rideStartPollRunning = false;

function pollAndStartDueRides() {
  if (rideStartPollRunning) return;
  rideStartPollRunning = true;

  db.query(
    `SELECT *
     FROM rides
     WHERE ride_status='ACTIVE'
       AND TIMESTAMP(ride_date, ride_time) <= NOW() + INTERVAL 5 HOUR + INTERVAL 30 MINUTE`,
    (err, rides) => {
      if (err) {
        console.error("Error fetching active rides:", err);
        rideStartPollRunning = false;
        return;
      }

      if (!rides || rides.length === 0) {
        rideStartPollRunning = false;
        return;
      }

      let pendingUpdates = rides.length;

      const finishPoll = () => {
        pendingUpdates -= 1;
        if (pendingUpdates === 0) {
          rideStartPollRunning = false;
        }
      };

      rides.forEach((ride) => {
        // Atomic state transition ensures only one successful trigger per ride.
        db.query(
          "UPDATE rides SET ride_status='ONGOING' WHERE ride_id=? AND ride_status='ACTIVE'",
          [ride.ride_id],
          (updateErr, updateResult) => {
            if (updateErr) {
              console.error(`Error updating ride ${ride.ride_id}:`, updateErr);
              finishPoll();
              return;
            }

            // Trigger simulation only when status changed in DB.
            if (updateResult.affectedRows > 0) {
              simulator.enqueueRideSimulation({
                ...ride,
                ride_status: "ONGOING",
              });
            }

            finishPoll();
          }
        );
      });
    }
  );
}

setInterval(pollAndStartDueRides, RIDE_CHECK_INTERVAL_MS);
pollAndStartDueRides();

// 🚀 SERVER
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running 🚀 on port ${PORT}`);
});




