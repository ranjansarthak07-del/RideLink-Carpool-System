import { useState } from "react";
import { BASE_URL } from "../config";

export default function CreateRide() {
  const user = JSON.parse(localStorage.getItem("user")) || { user_id: 1 };

  const [form, setForm] = useState({
    source: "",
    destination: "",
    total_distance: "",
    price_per_km: "",
    available_seats: "",
    ride_date: "",
    ride_time: "",
    vehicle_number: "",
    driver_name: "",
    contact_number: "",
    gender_preference: "ANY"
  });

  const [stops, setStops] = useState([]);

  // 🔄 form change
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // ➕ add stop
  const addStopField = () => {
    setStops([
      ...stops,
      { stop_name: "", distance_from_start: "" }
    ]);
  };

  // 🔄 stop change
  const handleStopChange = (i, field, value) => {
    const updated = [...stops];
    updated[i][field] = value;
    setStops(updated);
  };

  // 🚀 submit
  const handleSubmit = async () => {
    try {
      if (!form.source || !form.destination) {
        alert("Please fill source & destination");
        return;
      }

      if (!form.ride_date || !form.ride_time) {
        alert("Please select date & time");
        return;
      }

      const formattedRideTime = /^\d{2}:\d{2}$/.test(form.ride_time)
        ? `${form.ride_time}:00`
        : form.ride_time;

      const res = await fetch(`${BASE_URL}/rides/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...form,
          ride_time: formattedRideTime,
          driver_id: user.user_id,
          user_id: user.user_id,
          stops   // 🔥 NEW: direct send to backend
        })
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.message || "Error creating ride");
        return;
      }

      await res.json();

      alert("Ride Created Successfully 🚀");

    } catch (err) {
      console.log(err);
      alert("Something went wrong");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-blue-50/30 to-slate-100 px-4 py-8 md:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 md:text-4xl">
            Create Ride
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Set up a ride with clear trip details, pricing, timing, and stops in one clean form.
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/70 bg-white/90 shadow-xl shadow-slate-200/70 backdrop-blur-sm">
          <div className="border-b border-slate-100 px-6 py-4 md:px-8">
            <h2 className="text-lg font-semibold tracking-tight text-slate-700">Ride Details</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2 md:p-8">
            <input name="source" placeholder="Source" onChange={handleChange} className="form-input"/>
            <input name="destination" placeholder="Destination" onChange={handleChange} className="form-input"/>

            <input name="total_distance" placeholder="Distance (km)" onChange={handleChange} className="form-input"/>
            <input name="price_per_km" placeholder="Price / km" onChange={handleChange} className="form-input"/>

            <input name="available_seats" placeholder="Seats" onChange={handleChange} className="form-input"/>
            <input name="vehicle_number" placeholder="Vehicle Number" onChange={handleChange} className="form-input"/>

            <input name="driver_name" placeholder="Driver Name" onChange={handleChange} className="form-input"/>
            <input name="contact_number" placeholder="Contact Number" onChange={handleChange} className="form-input"/>

            <select
              name="gender_preference"
              onChange={handleChange}
              className="form-input"
            >
              <option value="ANY">Anyone</option>
              <option value="FEMALE">Female Only</option>
              <option value="MALE">Male Only</option>
            </select>

            <input
              type="date"
              name="ride_date"
              min={new Date().toLocaleDateString('en-CA')}
              onChange={handleChange}
              className="form-input"
            />

            <input type="time" name="ride_time" onChange={handleChange} className="form-input"/>
          </div>
        </div>

        {/* STOPS */}
        <div className="mt-6 overflow-hidden rounded-3xl border border-white/70 bg-white/90 shadow-xl shadow-slate-200/70 backdrop-blur-sm">
          <div className="border-b border-slate-100 px-6 py-4 md:px-8">
            <h2 className="text-lg font-semibold tracking-tight text-slate-700">
              Add Stops
            </h2>
          </div>

          <div className="space-y-4 p-6 md:p-8">
            {stops.map((s, i) => (
              <div key={i} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 md:grid-cols-2">
                <input
                  placeholder="Stop Name"
                  value={s.stop_name}
                  onChange={(e) =>
                    handleStopChange(i, "stop_name", e.target.value)
                  }
                  className="form-input"
                />

                <input
                  placeholder="Distance (km)"
                  value={s.distance_from_start}
                  onChange={(e) =>
                    handleStopChange(i, "distance_from_start", e.target.value)
                  }
                  className="form-input"
                />
              </div>
            ))}

            <button
              onClick={addStopField}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-slate-100"
            >
              + Add Stop
            </button>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={handleSubmit}
            className="rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition-all duration-200 hover:-translate-y-0.5 hover:from-blue-700 hover:via-indigo-700 hover:to-cyan-600 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-100"
          >
            Create Ride
          </button>
        </div>
      </div>

      <style>{`
        .form-input {
          width: 100%;
          border-radius: 1rem;
          border: 1px solid rgb(226 232 240);
          background: rgba(255, 255, 255, 0.95);
          padding: 0.85rem 1rem;
          font-size: 0.95rem;
          color: rgb(51 65 85);
          outline: none;
          transition: all 200ms ease;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
        }

        .form-input::placeholder {
          color: rgb(148 163 184);
        }

        .form-input:focus {
          border-color: rgb(59 130 246);
          box-shadow: 0 0 0 4px rgba(219, 234, 254, 0.9);
        }
      `}</style>
    </div>
  );
}




