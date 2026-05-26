
import { Link, useLocation } from "react-router-dom";

export default function Sidebar() {
  const location = useLocation();

  const items = [
    {
      label: "My Rides",
      to: "/my-rides",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 13l2-5a2 2 0 0 1 1.9-1.4h10.2A2 2 0 0 1 19 8l2 5" />
          <circle cx="7" cy="17" r="2" />
          <circle cx="17" cy="17" r="2" />
          <path d="M5 13h14v4a1 1 0 0 1-1 1h-1" />
          <path d="M6 18H5a1 1 0 0 1-1-1v-4" />
        </svg>
      ),
    },
    {
      label: "Dashboard",
      to: "/",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="4" rx="1" />
          <rect x="14" y="10" width="7" height="11" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      ),
    },
    {
      label: "Find Rides",
      to: "/find",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3" />
        </svg>
      ),
    },
    {
      label: "Create Ride",
      to: "/create",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
      ),
    },
    {
      label: "Wallet",
      to: "/wallet",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="6" width="18" height="12" rx="2" />
          <path d="M16 12h.01" />
        </svg>
      ),
    },
  ];

  const linkClasses = (to) => {
    const isActive = location.pathname === to;
    const base =
      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200";
    const active = "bg-white/16 text-white shadow-sm ring-1 ring-white/20";
    const idle = "text-slate-200 hover:bg-white/10 hover:text-white";
    return `${base} ${isActive ? active : idle}`;
  };

  return (
    <div className="h-screen w-64 border-r border-slate-700/50 bg-gradient-to-b from-slate-900 to-slate-800 p-5 shadow-2xl">
      <h1 className="mb-6 bg-gradient-to-r from-white to-slate-300 bg-clip-text text-xl font-extrabold tracking-tight text-transparent">
        RideLink
      </h1>

      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.to}>
            <Link to={item.to} className={linkClasses(item.to)}>
              <span className="text-slate-300 transition-colors group-hover:text-white">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
