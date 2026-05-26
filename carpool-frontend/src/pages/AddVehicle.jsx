import { useState } from "react";
import { BASE_URL } from "../config";

export default function AddVehicle() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [form, setForm] = useState({
    car_type: "",
    car_number: "",
    total_seats: ""
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const addVehicle = async () => {
    const res = await fetch(`${BASE_URL}/vehicles/add`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...form,
        user_id: user.user_id
      })
    });

    const data = await res.json();
    alert(data.message);
  };

  return (
    <div className="p-8 bg-gray-100 min-h-screen">
      <h1 className="text-3xl font-bold mb-6">🚗 Add Vehicle</h1>

      <div className="bg-white p-5 rounded-xl shadow flex flex-col gap-3">

        <input
          name="car_type"
          placeholder="Car Type (SUV, Sedan)"
          onChange={handleChange}
          className="border p-2 rounded"
        />

        <input
          name="car_number"
          placeholder="Car Number"
          onChange={handleChange}
          className="border p-2 rounded"
        />

        <input
          name="total_seats"
          placeholder="Total Seats"
          onChange={handleChange}
          className="border p-2 rounded"
        />

        <button
          onClick={addVehicle}
          className="bg-blue-600 text-white p-2 rounded"
        >
          Add Vehicle
        </button>

      </div>
    </div>
  );
}
