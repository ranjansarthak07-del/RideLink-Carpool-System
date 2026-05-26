                                                                                                                                                                                                                 RideMap.jsx
                                                                                                                   RideMap.jsx
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import { useEffect, useState } from "react";
import L from "leaflet";
import { BASE_URL } from "../config";

// fix default marker
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

// 🗺️ Predefined coordinates for common locations
const LOCATION_COORDINATES = {
  "Delhi": [28.6139, 77.2090],
  "Noida": [28.5355, 77.3910],
  "Gurgaon": [28.4595, 77.0266],
  "Faridabad": [28.4089, 77.3178],
  "Greater Noida": [28.4744, 77.5686],
  "Dwarka": [28.5920, 77.0460],
  "Indirapuram": [28.6162, 77.4101],
  "Ghaziabad": [28.6692, 77.4538],
  "Meerut": [28.9845, 77.7064],
};

// 🎯 Get coordinates for a location name
const getCoordinates = (location) => {
  if (!location) return [28.6139, 77.2090]; // Default to Delhi

  const normalized = location.trim().toLowerCase();
  for (const [key, coords] of Object.entries(LOCATION_COORDINATES)) {
    if (normalized.includes(key.toLowerCase())) {
      return coords;
    }
  }
  // Fallback with slight variation for unknown locations
  return [28.6139 + Math.random() * 0.1, 77.2090 + Math.random() * 0.1];
};

// 🔴 Custom icon for source (green)
const sourceIcon = L.icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// 🔵 Custom icon for destination (red)
const destinationIcon = L.icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// 📍 Auto move map
function ChangeMapView({ center }) {
  const map = useMap();
  map.setView(center);
  return null;
}

export default function RideMap({ ride }) {
  const [position, setPosition] = useState(null);
  const [sourceCoords, setSourceCoords] = useState(null);
  const [destCoords, setDestCoords] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);

  // 📍 Get user's browser location via geolocation API
  useEffect(() => {
    if (!navigator.geolocation) {
      console.warn("Geolocation not supported, using predefined location");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation([latitude, longitude]);
        setLocationError(null);
      },
      (error) => {
        console.warn("Geolocation error:", error.message);
        setLocationError(error.message);
        // Fallback to Delhi if geolocation fails
        setUserLocation([28.6139, 77.2090]);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }, []);

  // 🗺️ Initialize destination coordinates and use user location as source
  useEffect(() => {
    if (ride?.destination) {
      const dest = getCoordinates(ride.destination);
      setDestCoords(dest);
    }
  }, [ride?.destination]);

  // ⚪ Set source to user location (use it when available)
  useEffect(() => {
    if (userLocation) {
      setSourceCoords(userLocation);
    }
  }, [userLocation]);

  // 🔁 Fetch tracking (ONGOING only)
  const fetchTracking = async () => {
    try {
      const res = await fetch(`${BASE_URL}/rides/tracking/${ride.ride_id}`);
      const data = await res.json();

      if (data.length > 0) {
        const last = data[data.length - 1];
        setPosition([last.latitude, last.longitude]);
      }
    } catch (err) {
      console.error("Tracking fetch error:", err);
    }
  };

  // 🟢 ONGOING → live movement
  useEffect(() => {
    if (ride.ride_status !== "ONGOING") return;

    fetchTracking();
    const interval = setInterval(fetchTracking, 5000);

    return () => clearInterval(interval);
  }, [ride]);

  // 🔴 COMPLETED → show destination
  useEffect(() => {
    if (ride.ride_status === "COMPLETED" && destCoords) {
      setPosition(destCoords);
    }
  }, [ride, destCoords]);

  // ⚪ fallback to user location if no current position during SCHEDULED
  useEffect(() => {
    if (!position && sourceCoords && ride.ride_status === "SCHEDULED") {
      setPosition(sourceCoords);
    }
  }, [sourceCoords, position, ride.ride_status]);

  // Calculate center for map (midpoint between user location and destination)
  const mapCenter = sourceCoords && destCoords
    ? [(sourceCoords[0] + destCoords[0]) / 2, (sourceCoords[1] + destCoords[1]) / 2]
    : position || [28.6139, 77.2090];

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-lg shadow-slate-200/70">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <h3 className="text-sm font-semibold tracking-tight text-slate-700">Ride Map</h3>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">Live Route</span>
      </div>

      <MapContainer
        center={mapCenter}
        zoom={13}
        style={{ height: "250px", width: "100%" }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {mapCenter && <ChangeMapView center={mapCenter} />}

      {/* 📍 Source Marker (Green) - User's Current Location */}
        {sourceCoords && (
          <Marker position={sourceCoords} icon={sourceIcon}>
            <Popup>
              <strong>Your Location</strong><br />
              {locationError ? "Using fallback location" : "Current Location"}
            </Popup>
          </Marker>
        )}

      {/* 🎯 Destination Marker (Red) */}
        {destCoords && (
          <Marker position={destCoords} icon={destinationIcon}>
            <Popup>
              <strong>Ending Point</strong><br />
              {ride.destination}
            </Popup>
          </Marker>
        )}

      {/* 📈 Route Polyline */}
        {sourceCoords && destCoords && (
          <Polyline positions={[sourceCoords, destCoords]} color="blue" weight={3} opacity={0.7} />
        )}

      {/* 🚗 Current Position Marker (during ONGOING/COMPLETED rides) */}
        {position && ride.ride_status !== "SCHEDULED" && (
          <Marker position={position}>
            <Popup>
              {ride.ride_status === "COMPLETED"
                ? "Ride Completed"
                : ride.ride_status === "ONGOING"
                ? "Current Location"
                : "Ride Status"}
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}


