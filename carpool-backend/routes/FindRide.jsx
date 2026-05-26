                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       FindRide.jsx
import { useState } from "react";
import { BASE_URL } from "../config";

export default function FindRide() {
  const [source, setSource] = useState("");
  const [dest, setDest] = useState("");
  const [rides, setRides] = useState([]);
  const [selectedRide, setSelectedRide] = useState(null);
  const [pickup, setPickup] = useState("");
  const [drop, setDrop] = useState("");
  const [seats, setSeats] = useState(1);

  const user = JSON.parse(localStorage.getItem("user"));

  const formatRideTime = (rideTime) => {
    if (!rideTime) return "N/A";
    return rideTime.length >= 5 ? rideTime.slice(0, 5) : rideTime;
  };

  const searchRide = async () => {
    try {
      const res = await fetch(
        `${BASE_URL}/rides/search?source=${source}&destination=${dest}`
      );
      const data = await res.json();
      setRides(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log(err);
      alert("Error fetching rides");
    }
  };

  const bookRide = async (ride_id) => {
    try {
      if (!user) {
        alert("Please login first");
        return;
      }

      if (!pickup || !drop) {
        alert("Select pickup & drop");
        return;
      }

      const res = await fetch(`${BASE_URL}/booking/book`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        // 🔥 FIXED PAYLOAD
        body: JSON.stringify({
          ride_id,
          user_id: user.user_id,
          pickup,
          drop,
          seats
        })
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.message);
        return;
      }

      const data = await res.json();
      alert(`Booked! ₹${data.fare} paid via Wallet`);
      setSelectedRide(null);

    } catch (err) {
      console.log(err);
      alert("Booking failed");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-blue-50/40 px-4 py-8 md:px-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-6 text-3xl font-extrabold tracking-tight text-slate-800 md:text-4xl">Find a Ride</h1>

        <div className="mb-8 rounded-2xl border border-white/60 bg-white/85 p-5 shadow-lg shadow-slate-200/70 backdrop-blur-sm md:p-6">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]">
            <input
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              placeholder="Source"
              onChange={(e) => setSource(e.target.value)}
            />

            <input
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              placeholder="Destination"
              onChange={(e) => setDest(e.target.value)}
            />

            <button
              onClick={searchRide}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-200 transition-all duration-200 hover:translate-y-[-1px] hover:from-blue-700 hover:to-cyan-600 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-100"
            >
              Search
            </button>
          </div>
        </div>

        {rides.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center text-sm font-medium text-slate-500 shadow-sm">
            No rides found
          </div>
        ) : (
          <div className="space-y-5">
            {rides.map((r) => (
              <div
                key={r.ride_id}
                className="rounded-2xl border border-white/70 bg-white/90 p-5 shadow-lg shadow-slate-200/60 transition-all duration-200 hover:translate-y-[-2px] hover:shadow-xl md:p-6"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <h2 className="text-xl font-bold tracking-tight text-slate-800 md:text-2xl">
                    {r.source} → {r.destination}
                  </h2>
                  {r.gender_preference === "FEMALE" && (
                    <span className="rounded-full bg-pink-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-pink-600 ring-1 ring-pink-100">
                      Female Only
                    </span>
                  )}
                </div>

                <div className="grid gap-1.5 text-sm text-slate-600 md:grid-cols-2 md:gap-x-8">
                  <p><span className="font-semibold text-slate-700">Vehicle:</span> {r.vehicle_number}</p>
                  <p><span className="font-semibold text-slate-700">Driver:</span> {r.driver_name || r.driver || "N/A"}</p>
                  <p><span className="font-semibold text-slate-700">Driver Contact:</span> {r.driver_phone || r.driver_contact || r.contact_number || "N/A"}</p>
                  <p><span className="font-semibold text-slate-700">Passenger:</span> {r.passenger_name || r.user_name || "N/A"}</p>
                  <p><span className="font-semibold text-slate-700">Passenger Contact:</span> {r.passenger_phone || r.user_phone || "N/A"}</p>
                  <p><span className="font-semibold text-slate-700">Date:</span> {r.ride_date || "N/A"}</p>
                  <p><span className="font-semibold text-slate-700">Time:</span> {formatRideTime(r.ride_time)}</p>
                  <p><span className="font-semibold text-slate-700">Seats:</span> {r.available_seats}</p>
                </div>

                <p style={{ marginTop: "12px", color: "green", fontWeight: "bold", fontSize: "14px" }}>
                  Total Fare: ₹{r.total_fare || "N/A"}
                </p>

                {r.stops.length > 0 && (
                  <div className="mt-4 rounded-xl bg-slate-50/80 p-3 ring-1 ring-slate-100">
                    <p className="mb-2 text-sm font-semibold text-slate-700">Stops</p>
                    <div className="space-y-1">
                      {r.stops.map((s) => (
                        <div key={s.stop_order} className="text-sm text-slate-600">
                          {s.stop_order}. {s.stop_name} ({s.distance_from_start} km)
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRide === r.ride_id && (
                  <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 md:grid-cols-[1fr_1fr_110px_auto] md:items-center">
                    <select
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                      onChange={(e) => setPickup(e.target.value)}
                    >
                      <option>Select Pickup</option>
                      {r.stops.map((s) => (
                        <option key={s.stop_order} value={s.stop_name}>
                          {s.stop_name}
                        </option>
                      ))}
                    </select>

                    <select
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                      onChange={(e) => setDrop(e.target.value)}
                    >
                      <option>Select Drop</option>
                      {r.stops.map((s) => (
                        <option key={s.stop_order} value={s.stop_name}>
                          {s.stop_name}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="1"
                      value={seats}
                      onChange={(e) => setSeats(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                    />

                    <button
                      onClick={() => bookRide(r.ride_id)}
                      className="rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-200 transition-all duration-200 hover:translate-y-[-1px] hover:from-emerald-600 hover:to-green-700 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-emerald-100"
                    >
                      Confirm
                    </button>
                  </div>
                )}

                <button
                  onClick={() => setSelectedRide(r.ride_id)}
                  className="mt-5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition-all duration-200 hover:translate-y-[-1px] hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-100"
                >
                  Join Ride
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}









