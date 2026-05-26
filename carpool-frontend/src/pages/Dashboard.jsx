import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { BASE_URL } from "../config";

export default function Dashboard() {
  const [source, setSource] = useState("");
  const [dest, setDest] = useState("");
  const [rides, setRides] = useState([]);

  // ✅ user yahan define hoga (RETURN ke upar)
  const user = JSON.parse(localStorage.getItem("user")) || {name: "Guest"};

  // 🔍 SEARCH
  const searchRide = async () => {
    try {
      const res = await fetch(
        `${BASE_URL}/rides/search?source=${source}&destination=${dest}`
      );
      const data = await res.json();
      setRides(data);
    } catch (err) {
      console.log(err);
      alert("Error fetching rides");
    }
  };

  // 🚀 BOOK
  const bookRide = async (ride_id) => {
    try {
      if (!user) {
        alert("Please login first");
        return;
      }

      const res = await fetch(`${BASE_URL}/booking/book`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ride_id,
          user_id: user.user_id,
          distance: 10
        })
      });

      const data = await res.json();
      alert(`Booked! Fare: ₹${data.fare}`);
    } catch (err) {
      console.log(err);
      alert("Booking failed");
    }
  };

  return (
    <div className="flex">
      <Sidebar />

      <div className="flex-1 bg-gray-100 min-h-screen">
        <Navbar />

        <div className="p-6">
          <h1 className="text-2xl font-bold mb-4">
            Welcome {user ? user.name : "Guest"} 👋
          </h1>

          {/* 🔍 Search Box */}
          <div className="bg-white p-5 rounded-xl shadow mb-6">
            <h2 className="mb-3 font-semibold">Find a Ride</h2>

            <div className="flex gap-3">
              <input
                className="border p-2 rounded w-full"
                placeholder="Source"
                onChange={(e) => setSource(e.target.value)}
              />

              <input
                className="border p-2 rounded w-full"
                placeholder="Destination"
                onChange={(e) => setDest(e.target.value)}
              />

              <button
                onClick={searchRide}
                className="bg-blue-600 text-white px-4 rounded"
              >
                Search
              </button>
            </div>
          </div>

          {/* 🚗 Results */}
          {rides.length === 0 ? (
            <p className="text-gray-500">No rides found</p>
          ) : (
            rides.map((r) => (
              <div
                key={r.ride_id}
                className="p-4 bg-white shadow mb-3 rounded"
              >
                <p className="font-semibold">
                  {r.source} → {r.destination}
                </p>

                <p>Seats: {r.available_seats}</p>

                <button
                  onClick={() => bookRide(r.ride_id)}
                  className="mt-2 bg-green-600 text-white px-3 py-1 rounded"
                >
                  Book Ride
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
