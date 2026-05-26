                                                                                                                                                                                                                   MyRides.jsx
import { useEffect, useState } from "react";
import { BASE_URL } from "../config";
import RideMap from "../components/RideMap";

export default function MyRides() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [rides, setRides] = useState([]);
  const [rating, setRating] = useState({});
  const [review, setReview] = useState({});

  const fetchRides = () => {
    fetch(`${BASE_URL}/booking/my-rides/${user.user_id}`)
      .then(res => res.json())
      .then(data => setRides(data));
  };

  useEffect(() => {
    fetchRides();
  }, []);

  const cancelRide = async (ride_id) => {
    const res = await fetch(`${BASE_URL}/booking/cancel`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        user_id: user.user_id,
        ride_id
      })
    });

    const data = await res.json();
    alert(data.message);
    fetchRides();
  };

  const completeRide = async (ride_id) => {
    const res = await fetch(`${BASE_URL}/booking/complete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ ride_id })
    });

    const data = await res.json();
    alert(data.message);
    fetchRides();
  };

  const submitRating = async (ride) => {
    const res = await fetch(`${BASE_URL}/booking/rate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ride_id: ride.ride_id,
        from_user: user.user_id,
        to_user: ride.driver_id,
        rating: rating[ride.ride_id],
        review: review[ride.ride_id] || ""
      })
    });

    const data = await res.json();
    alert(data.message);
    fetchRides();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-blue-50/40 px-4 py-8 md:px-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-6 text-3xl font-extrabold tracking-tight text-slate-800 md:text-4xl">My Rides</h1>

        {rides.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center text-sm font-medium text-slate-500 shadow-sm">
            No bookings yet
          </div>
        ) : (
          <div className="space-y-5">
            {rides.map((r) => (
              <div
                key={r.booking_id}
                className="rounded-2xl border border-white/70 bg-white/90 p-5 shadow-lg shadow-slate-200/60 transition-all duration-200 hover:translate-y-[-2px] hover:shadow-xl md:p-6"
              >

                <h2 className="text-xl font-bold tracking-tight text-slate-800 md:text-2xl">
                  {r.source} → {r.destination}
                </h2>

                <p className="mt-1 text-sm font-medium text-slate-600">
                  {r.ride_date} | {r.ride_time}
                </p>

                <p className="mt-3 text-sm text-slate-700">
                  <span className="font-semibold">Pickup/Drop:</span> {r.pickup} → {r.drop_stop}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-100">
                    Seats: {r.seats_booked}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
                    Fare: ₹{r.fare}
                  </span>
                  <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-100">
                    Payment: SUCCESS (Wallet)
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-100">
                    Booking: {r.booking_status}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                    Ride: {r.ride_status}
                  </span>
                </div>

                <RideMap ride={r} />

                {/* 🔥 NEW: SHOW REVIEW */}
                {r.review && (
                  <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600 ring-1 ring-slate-100">
                    <span className="font-semibold text-slate-700">Review:</span> {r.review}
                  </p>
                )}

                {/* 🔥 ACTIONS */}
                {r.booking_status === "COMPLETED" && r.ride_status === "COMPLETED" ? (
                  <div className="mt-4 flex flex-wrap items-center gap-2">

                    <select
                      onChange={(e) =>
                        setRating({
                          ...rating,
                          [r.ride_id]: e.target.value
                        })
                      }
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                    >
                      <option value="">Rate</option>
                      <option value="1">⭐ 1</option>
                      <option value="2">⭐ 2</option>
                      <option value="3">⭐ 3</option>
                      <option value="4">⭐ 4</option>
                      <option value="5">⭐ 5</option>
                    </select>

                    <input
                      placeholder="Write review"
                      onChange={(e) =>
                        setReview({
                          ...review,
                          [r.ride_id]: e.target.value
                        })
                      }
                      className="min-w-[220px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                    />

                    <button
                      onClick={() => submitRating(r)}
                      className="rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-200 transition-all duration-200 hover:translate-y-[-1px] hover:from-emerald-600 hover:to-green-700 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-emerald-100"
                    >
                      Submit
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center gap-2">

                    {r.booking_status !== "CANCELLED" && (
                      <button
                        onClick={() => cancelRide(r.ride_id)}
                        className="rounded-xl bg-gradient-to-r from-rose-500 to-red-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-rose-200 transition-all duration-200 hover:translate-y-[-1px] hover:from-rose-600 hover:to-red-700 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-rose-100"
                      >
                        Cancel
                      </button>
                    )}

                    {r.ride_status === "ONGOING" && (
                      <button
                        onClick={() => completeRide(r.ride_id)}
                        className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-200 transition-all duration-200 hover:translate-y-[-1px] hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-100"
                      >
                        Mark Complete
                      </button>
                    )}

                  </div>
                )}

              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}








