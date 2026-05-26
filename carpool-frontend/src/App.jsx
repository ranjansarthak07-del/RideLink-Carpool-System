import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MyRides from "./pages/MyRides";
import Dashboard from "./pages/Dashboard";
import FindRide from "./pages/FindRide";
import CreateRide from "./pages/CreateRide";
import Wallet from "./pages/Wallet";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import "leaflet/dist/leaflet.css";

// 🔐 PROTECTED ROUTE
function PrivateRoute({ children }) {
  const user = localStorage.getItem("user");
  return user ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* PUBLIC */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* PROTECTED */}
        <Route path="/my-rides" element={<MyRides />} />
        <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/find" element={<PrivateRoute><FindRide /></PrivateRoute>} />
        <Route path="/create" element={<PrivateRoute><CreateRide /></PrivateRoute>} />
        <Route path="/wallet" element={<PrivateRoute><Wallet /></PrivateRoute>} />

      </Routes>
    </BrowserRouter>
  );
}
