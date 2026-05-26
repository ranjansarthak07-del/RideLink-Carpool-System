const db = require("../config/db");

const activeSimulations = new Map(); // ride_id -> { timer }
const scheduledRides = new Map();    // ride_id -> timeout
const pendingRides = [];             // sorted by startAt

const TOTAL_TIME_SEC = 300;          // 5 min
const UPDATE_INTERVAL_SEC = 20;      // 20 sec (low DB load)
const MAX_CONCURRENT = 2;            // clash control
const COMPLETE_RETRY_MS = 5000;

let schedulerTimer = null;

function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, result) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(result);
    });
  });
}

function stopSchedulerIfIdle() {
  if (
    schedulerTimer &&
    pendingRides.length === 0 &&
    scheduledRides.size === 0
  ) {
    stopScheduler();
  }
}

function clearRideTimers(state) {
  if (!state) return;
  if (state.updateTimer) {
    clearInterval(state.updateTimer);
    state.updateTimer = null;
  }
  if (state.completionRetryTimer) {
    clearTimeout(state.completionRetryTimer);
    state.completionRetryTimer = null;
  }
  if (state.completionTimer) {
    clearTimeout(state.completionTimer);
    state.completionTimer = null;
  }
}

function toStartAt(ride) {
  // Expecting ride.ride_date: YYYY-MM-DD and ride.ride_time: HH:mm:ss
  const dt = new Date(`${ride.ride_date}T${ride.ride_time}`);
  return Number.isNaN(dt.getTime()) ? Date.now() : dt.getTime();
}

function addToPending(ride) {
  const startAt = toStartAt(ride);
  pendingRides.push({ ride, startAt });
  pendingRides.sort((a, b) => a.startAt - b.startAt);
}

function dispatchDueRides() {
  const now = Date.now();

  while (
    pendingRides.length > 0 &&
    pendingRides[0].startAt <= now &&
    activeSimulations.size + scheduledRides.size < MAX_CONCURRENT
  ) {
    const { ride } = pendingRides.shift();

    // same-time clash stagger (0-4 sec deterministic)
    const staggerMs = (Number(ride.ride_id) % 5) * 1000;

    const t = setTimeout(() => {
      scheduledRides.delete(ride.ride_id);

      // Slot check again at execution time to avoid burst starts.
      if (activeSimulations.size >= MAX_CONCURRENT) {
        addToPending(ride);
        dispatchDueRides();
        return;
      }

      startRideSimulation(ride);
    }, staggerMs);

    scheduledRides.set(ride.ride_id, t);
  }

  stopSchedulerIfIdle();
}

function startScheduler() {
  if (schedulerTimer) return;
  schedulerTimer = setInterval(dispatchDueRides, 1000);
}

function stopScheduler() {
  if (!schedulerTimer) return;
  clearInterval(schedulerTimer);
  schedulerTimer = null;
}

function enqueueRideSimulation(ride) {
  if (!ride || !ride.ride_id) return;
  if (activeSimulations.has(ride.ride_id) || scheduledRides.has(ride.ride_id)) return;
  if (pendingRides.some((x) => x.ride.ride_id === ride.ride_id)) return;

  addToPending(ride);
  startScheduler();
  dispatchDueRides();
}

async function completeRide(rideId) {
  const state = activeSimulations.get(rideId);
  if (!state || state.completing) return;

  state.completing = true;
  if (state.updateTimer) {
    clearInterval(state.updateTimer);
    state.updateTimer = null;
  }

  try {
    const rideRows = await queryAsync(
      "SELECT ride_id, total_distance, price_per_km, driver_id FROM rides WHERE ride_id=?",
      [rideId]
    );

    if (!rideRows || rideRows.length === 0) {
      throw new Error(`Ride ${rideId} not found`);
    }

    const ride = rideRows[0];
    const pricePerKm = Number(ride.price_per_km || 0) || 0;
    const rideTotalDistance = Number(ride.total_distance || 0) || 0;
    const totalRidePrice = Math.round(rideTotalDistance * pricePerKm * 100) / 100;

    const bookings = await queryAsync(
      "SELECT booking_id, user_id, distance FROM bookings WHERE ride_id=? AND booking_status='CONFIRMED'",
      [rideId]
    );

    const transactionDescription = `Ride ${rideId}`;
    const participants = [
      ...bookings.map((booking) => ({
        user_id: booking.user_id,
        booking_id: booking.booking_id,
        distance: Number(booking.distance || 0) || 0,
        isDriver: false,
      })),
      {
        user_id: ride.driver_id,
        booking_id: null,
        distance: rideTotalDistance,
        isDriver: true,
      },
    ];

    const totalParticipantDistance = participants.reduce(
      (sum, participant) => sum + (Number(participant.distance || 0) || 0),
      0
    );

    const shares = participants.map((participant) => {
      const distance = Number(participant.distance || 0) || 0;
      const rawFare = totalParticipantDistance > 0
        ? (distance / totalParticipantDistance) * totalRidePrice
        : 0;
      const roundedFare = Math.round(rawFare * 100) / 100;

      return {
        ...participant,
        fare: roundedFare || 0,
        rawFare,
        remainder: rawFare - roundedFare,
      };
    });

    // Keep total collected at or below total ride cost, with 2-decimal precision.
    let allocatedTotal = Math.round(shares.reduce((sum, item) => sum + item.fare, 0) * 100) / 100;
    const maxAllowed = totalRidePrice;
    if (allocatedTotal > maxAllowed) {
      const overflow = Math.round((allocatedTotal - maxAllowed) * 100);
      shares.sort((a, b) => b.remainder - a.remainder);
      let remainingOverflow = overflow;
      for (const share of shares) {
        if (remainingOverflow <= 0) break;
        if (share.fare <= 0) continue;
        share.fare = Math.round((share.fare - 0.01) * 100) / 100;
        remainingOverflow -= 1;
      }
      allocatedTotal = Math.round(shares.reduce((sum, item) => sum + item.fare, 0) * 100) / 100;
    }

    const fareByUser = new Map();
    shares.forEach((share) => {
      fareByUser.set(share.user_id, Math.round((share.fare || 0) * 100) / 100);
    });

    for (const booking of bookings) {
      const distance = Number(booking.distance || 0) || 0;
      const fare = fareByUser.get(booking.user_id) || 0;

      const dbFareRows = await queryAsync(
        "SELECT calc_fare(?, ?) AS db_fare",
        [distance, pricePerKm]
      );
      const dbFare = Number(dbFareRows?.[0]?.db_fare || 0) || 0;

      console.log("Ride completion fare calc", {
        booking_id: booking.booking_id,
        distance,
        js_fare: fare,
        db_fare: dbFare,
      });

      await queryAsync(
        "UPDATE bookings SET fare=? WHERE booking_id=?",
        [fare || 0, booking.booking_id]
      );

      const passengerDebitDescription = transactionDescription;
      const existingPassengerDebit = await queryAsync(
        "SELECT transaction_id FROM wallet_transactions WHERE user_id=? AND type='DEBIT' AND description=? LIMIT 1",
        [booking.user_id, passengerDebitDescription]
      );

      if (fare > 0 && (!existingPassengerDebit || existingPassengerDebit.length === 0)) {
        const passengerDebitResult = await queryAsync(
          "UPDATE wallet SET balance = balance - ? WHERE user_id = ? AND balance >= ?",
          [fare, booking.user_id, fare]
        );

        if (passengerDebitResult?.affectedRows > 0) {
          await queryAsync(
            `INSERT INTO wallet_transactions
             (user_id, amount, type, description)
             VALUES (?, ?, 'DEBIT', ?)`,
            [booking.user_id, fare || 0, passengerDebitDescription]
          );
        } else {
          console.warn(`Insufficient wallet balance, skipping debit for user ${booking.user_id} on ride ${rideId}`);
        }
      }
    }

    const driverDistance = Math.max(
      Number(rideTotalDistance || 0),
      ...bookings.map((booking) => Number(booking.distance || 0) || 0)
    );
    const driverFare = fareByUser.get(ride.driver_id) || Math.round((driverDistance / (totalParticipantDistance || 1)) * totalRidePrice * 100) / 100;
    const driverDebitDescription = transactionDescription;

    const driverDbFareRows = await queryAsync(
      "SELECT calc_fare(?, ?) AS db_fare",
      [driverDistance, pricePerKm]
    );
    const driverDbFare = Number(driverDbFareRows?.[0]?.db_fare || 0) || 0;

    console.log("Ride completion driver fare calc", {
      driver_distance: driverDistance,
      js_fare: driverFare,
      db_fare: driverDbFare,
    });

    const existingDriverDebit = await queryAsync(
      "SELECT transaction_id FROM wallet_transactions WHERE user_id=? AND type='DEBIT' AND description=? LIMIT 1",
      [ride.driver_id, driverDebitDescription]
    );

    if (!existingDriverDebit || existingDriverDebit.length === 0) {
      if (driverFare > 0) {
        const driverDebitResult = await queryAsync(
          "UPDATE wallet SET balance = balance - ? WHERE user_id = ? AND balance >= ?",
          [driverFare, ride.driver_id, driverFare]
        );

        if (driverDebitResult?.affectedRows > 0) {
          await queryAsync(
            `INSERT INTO wallet_transactions
             (user_id, amount, type, description)
             VALUES (?, ?, 'DEBIT', ?)`,
            [ride.driver_id, driverFare || 0, driverDebitDescription]
          );
        } else {
          console.warn(`Insufficient wallet balance, skipping debit for driver ${ride.driver_id} on ride ${rideId}`);
        }
      }
    }

    await Promise.all([
      queryAsync("UPDATE rides SET ride_status='COMPLETED' WHERE ride_id=?", [rideId]),
      queryAsync("UPDATE bookings SET booking_status='COMPLETED' WHERE ride_id=?", [rideId]),
    ]);

    try {
      await queryAsync("CALL demo_complete(?)", [rideId]);
    } catch (demoErr) {
      console.warn(`demo_complete failed for ride ${rideId}:`, demoErr);
    }

    clearRideTimers(state);
    activeSimulations.delete(rideId);
    console.log(`Ride ${rideId} completed`);
    dispatchDueRides(); // start next pending ride if slot is free
  } catch (err) {
    console.error(`Completion update failed for ride ${rideId}, retrying...`, err);
    state.completing = false;

    if (!state.completionRetryTimer) {
      state.completionRetryTimer = setTimeout(() => {
        const latest = activeSimulations.get(rideId);
        if (!latest) return;
        latest.completionRetryTimer = null;
        completeRide(rideId);
      }, COMPLETE_RETRY_MS);
    }
  }
}

function startRideSimulation(ride) {
  if (!ride || !ride.ride_id) return;
  if (activeSimulations.has(ride.ride_id)) return;

  const state = {
    updateTimer: null,
    completionTimer: null,
    completionRetryTimer: null,
    startedAt: Date.now(),
    tickInProgress: false,
    completing: false,
  };

  activeSimulations.set(ride.ride_id, state);
  console.log("Starting ride:", ride.ride_id);

  // Complete exactly after 5 minutes from ONGOING start.
  state.completionTimer = setTimeout(() => {
    completeRide(ride.ride_id);
  }, TOTAL_TIME_SEC * 1000);

  state.updateTimer = setInterval(() => {
    const latest = activeSimulations.get(ride.ride_id);
    if (!latest || latest.completing || latest.tickInProgress) return;

    latest.tickInProgress = true;

    const elapsedSec = Math.floor((Date.now() - latest.startedAt) / 1000);
    const progress = Math.min(elapsedSec / TOTAL_TIME_SEC, 1);

    if (progress >= 1) {
      latest.tickInProgress = false;
      return;
    }

    const lat = 28.5 + progress * 0.1;
    const lng = 77.1 + progress * 0.1;

    db.query(
      "INSERT INTO live_tracking (ride_id, latitude, longitude) VALUES (?, ?, ?)",
      [ride.ride_id, lat, lng],
      (err) => {
        if (err) console.error(`Live tracking insert failed for ${ride.ride_id}`, err);
        const current = activeSimulations.get(ride.ride_id);
        if (current) current.tickInProgress = false;
      }
    );
  }, UPDATE_INTERVAL_SEC * 1000);
}

module.exports = {
  startRideSimulation,      // direct start (if needed)
  enqueueRideSimulation,    // preferred: use this from app.js
  startScheduler,
  stopScheduler
};






