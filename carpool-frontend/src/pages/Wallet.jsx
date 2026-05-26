import { useEffect, useState } from "react";
import { BASE_URL } from "../config";

export default function Wallet() {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);

  const user = JSON.parse(localStorage.getItem("user"));

  // 🔥 ADD MONEY FUNCTION
  const addMoney = async () => {
    try {
      const res = await fetch(`${BASE_URL}/wallet/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          user_id: user.user_id,
          amount: 500
        })
      });

      const data = await res.json();
      alert(data.message);

      // 🔥 update balance instantly
      setBalance((prev) => Number(prev) + 500);

      // 🔥 refresh transactions
      fetch(`${BASE_URL}/wallet/transactions/${user.user_id}`)
        .then(res => res.json())
        .then(data => setTransactions(data || []));

    } catch (err) {
      console.log(err);
      alert("Error adding money");
    }
  };

  useEffect(() => {
    if (!user) return;

    // 💰 fetch balance
    fetch(`${BASE_URL}/wallet/${user.user_id}`)
      .then(res => res.json())
      .then(data => setBalance(data.balance || 0));

    // 📄 fetch transactions
    fetch(`${BASE_URL}/wallet/transactions/${user.user_id}`)
      .then(res => res.json())
      .then(data => setTransactions(data || []));
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-slate-100 to-blue-50/40 px-4 py-8 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 md:text-4xl">Wallet</h1>
          <p className="mt-2 text-sm text-slate-500">Manage your balance and review recent activity.</p>
        </div>

        {/* 💰 Balance Card */}
        <div className="overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 p-6 text-white shadow-2xl shadow-slate-300/50 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-300">Current Balance</p>
              <p className="mt-3 text-4xl font-extrabold tracking-tight md:text-5xl">
                ₹ {balance}
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
                Wallet auto deducts on booking & credits to driver.
              </p>
            </div>

            {/* 🔥 +500 BUTTON */}
            <button
              onClick={addMoney}
              className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-900/20 transition-all duration-200 hover:-translate-y-0.5 hover:from-emerald-600 hover:to-green-700 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-emerald-200"
            >
              + ₹500 Add
            </button>
          </div>
        </div>

        {/* 📄 Transactions */}
        <div className="mt-6 overflow-hidden rounded-3xl border border-white/70 bg-white/90 shadow-xl shadow-slate-200/60">
          <div className="border-b border-slate-100 px-6 py-4 md:px-8">
            <h2 className="text-lg font-semibold tracking-tight text-slate-700">Recent Transactions</h2>
          </div>

          {transactions.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm font-medium text-slate-500 md:px-8">
              No transactions yet
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {transactions.map((t) => (
                <div
                  key={t.transaction_id}
                  className="flex flex-col gap-3 px-6 py-4 transition-colors duration-200 hover:bg-slate-50/80 md:flex-row md:items-center md:justify-between md:px-8"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800 md:text-base">{t.description}</p>
                    <p className="mt-1 text-xs text-slate-500 md:text-sm">
                      {new Date(t.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 self-start md:self-auto">
                    <span
                      className={
                        t.type === "CREDIT"
                          ? "rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100"
                          : "rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-100"
                      }
                    >
                      {t.type === "CREDIT" ? "Credit" : "Debit"}
                    </span>

                    <span
                      className={
                        t.type === "CREDIT"
                          ? "text-base font-bold tracking-tight text-emerald-600"
                          : "text-base font-bold tracking-tight text-rose-600"
                      }
                    >
                      {t.type === "CREDIT" ? "+" : "-"}₹{t.amount}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}


