
export default function Navbar() {
  const user = JSON.parse(localStorage.getItem("user")) || {name: "Guest"};

  const logout = () => {
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/40 bg-white/80 px-5 py-4 shadow-lg shadow-slate-200/70 backdrop-blur-md">
      <input
        placeholder="Search rides..."
        className="w-full max-w-xl rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm font-medium text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
      />

      <div className="flex shrink-0 items-center gap-4">
        {user ? (
          <>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold tracking-tight text-slate-700">
              {user.name}
            </span>

            <button
              onClick={logout}
              className="rounded-xl bg-gradient-to-r from-rose-500 to-red-500 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-rose-200 transition hover:from-rose-600 hover:to-red-600 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-rose-100"
            >
              Logout
            </button>
          </>
        ) : (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">Guest</span>
        )}
      </div>
    </div>
  );
}

