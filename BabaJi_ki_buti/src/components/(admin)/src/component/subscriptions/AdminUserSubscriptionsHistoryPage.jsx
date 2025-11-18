// AdminUserSubscriptionsHistoryPage.jsx
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Crown, Clock } from "lucide-react";
import { subscriptionApi } from "../../../../../auth/subscription/subscriptionApi";
import { userApi } from "../../../../../auth/user/userApi";

const formatDateTime = (v) => {
  if (!v) return "—";
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusBadgeClass = (s) => {
  const v = (s || "").toUpperCase();
  if (v === "ACTIVE") return "bg-emerald-100 text-emerald-800";
  if (v === "TRIAL") return "bg-indigo-100 text-indigo-800";
  if (v === "CANCELED") return "bg-red-100 text-red-800";
  if (v === "EXPIRED") return "bg-amber-100 text-amber-800";
  return "bg-gray-100 text-gray-800";
};

export default function AdminUserSubscriptionsHistoryPage() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError("");

        // userApi.getById returns the user object directly
        const [u, histRes] = await Promise.all([
          userApi.getById(Number(userId)),
          subscriptionApi.myHistory(Number(userId)),
        ]);

        if (cancelled) return;

        setUser(u);

        if (histRes.ok) {
          setHistory(histRes.data || []);
        } else {
          setError(histRes.userMessage || histRes.error || "Failed to load history.");
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) setError("Failed to load history.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Back button */}
        <button
          onClick={() => navigate("/admin/subscriptions")}
          className="inline-flex items-center gap-2 text-sm text-gray-700 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              Subscription History
            </h1>
            {user && (
              <p className="text-sm text-gray-600">
                {user.name} • {user.email} • ID: {user.id}
              </p>
            )}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-500">
            Loading history…
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
            {error}
          </div>
        ) : history.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-500">
            No subscriptions found for this user.
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-white overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Plan
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Started
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Ends
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {history.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-800">
                      <div className="flex items-center gap-2">
                        <Crown className="h-4 w-4 text-amber-500" />
                        <span className="font-medium">
                          {s.planName || "Membership"}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${statusBadgeClass(
                          s.status
                        )}`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {formatDateTime(s.startAt)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {formatDateTime(s.endAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Legend */}
        <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
          <Clock className="h-4 w-4" />
          <span>
            After a subscription expires or is canceled, the user can manually purchase again
            from the membership page. No automatic renewals are configured.
          </span>
        </div>
      </div>
    </div>
  );
}
