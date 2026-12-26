import { useEffect, useState } from "react";

import {
  Target,
  Radar,
  Bug,
  ShieldAlert,
  Activity,
  Clock,
} from "lucide-react";

import StatCard from "../components/StatCard";
import api from "../services/api";

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [recentScans, setRecentScans] = useState([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [scansError, setScansError] = useState("");

  // Fetch dashboard statistics
  useEffect(() => {
    let cancelled = false;

    const fetchOverview = async () => {
      try {
        const response = await api.get("/dashboard/overview");

        if (!cancelled) {
          setOverview(response.data);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.detail ||
              err.message ||
              "Unable to load dashboard data."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchOverview();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch recent scans
  useEffect(() => {
    let cancelled = false;

    const fetchRecentScans = async () => {
      try {
        const response = await api.get("/scans/?skip=0&limit=5");

        if (!cancelled) {
          setRecentScans(response.data.scans || []);
          setScansError("");
        }
      } catch (err) {
        if (!cancelled) {
          setScansError(
            err.response?.data?.detail ||
              err.message ||
              "Unable to load recent scans."
          );
        }
      } finally {
        if (!cancelled) {
          setScansLoading(false);
        }
      }
    };

    fetchRecentScans();

    return () => {
      cancelled = true;
    };
  }, []);

  // Statistics cards
  const stats = [
    {
      title: "Total Targets",
      value: overview?.targets?.total ?? "—",
      icon: Target,
      color: "cyan",
      description: `${overview?.targets?.active ?? "—"} active assets`,
    },
    {
      title: "Total Scans",
      value: overview?.scans?.total ?? "—",
      icon: Radar,
      color: "blue",
      description: `${overview?.scans?.completed ?? "—"} completed scans`,
    },
    {
      title: "Total Findings",
      value: overview?.findings?.total ?? "—",
      icon: Bug,
      color: "orange",
      description: "Detected security findings",
    },
    {
      title: "Critical Findings",
      value: overview?.findings?.critical ?? "—",
      icon: ShieldAlert,
      color: "red",
      description: "Require immediate attention",
    },
  ];

  // Vulnerability severity levels
  const severityLevels = [
    { name: "Critical", key: "critical", color: "bg-red-500" },
    { name: "High", key: "high", color: "bg-orange-500" },
    { name: "Medium", key: "medium", color: "bg-yellow-500" },
    { name: "Low", key: "low", color: "bg-blue-500" },
    { name: "Info", key: "info", color: "bg-cyan-500" },
  ];

  return (
    <div className="space-y-8">

      {/* Dashboard heading */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Security Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Monitor your assets, scans and security posture.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2">
          <span
            className={`h-2 w-2 rounded-full ${
              overview ? "bg-green-400" : "bg-yellow-400"
            }`}
          />

          <span className="text-xs font-medium text-slate-300">
            {loading
              ? "Connecting..."
              : overview
                ? "Backend Connected"
                : "Connection Failed"}
          </span>
        </div>
      </section>

      {/* Dashboard API error */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
          Dashboard API Error: {error}
        </div>
      )}

      {/* Loading indicator */}
      {loading && (
        <p className="text-sm text-cyan-400">
          Loading dashboard data...
        </p>
      )}

      {/* Statistics cards */}
      <section>
        <h2 className="mb-4 font-semibold text-white">
          Security Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* Scan and severity overview */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* Scan overview */}
        <div className="rounded-xl border border-slate-800 bg-[#111c30] p-6">

          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-white">
                Scan Overview
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Current scan status
              </p>
            </div>

            <Activity size={20} className="text-cyan-400" />
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4">

            <div className="rounded-lg bg-green-500/10 p-5">
              <p className="text-sm text-slate-400">
                Completed
              </p>

              <h3 className="mt-2 text-3xl font-bold text-green-400">
                {overview?.scans?.completed ?? "—"}
              </h3>
            </div>

            <div className="rounded-lg bg-yellow-500/10 p-5">
              <p className="text-sm text-slate-400">
                Pending
              </p>

              <h3 className="mt-2 text-3xl font-bold text-yellow-400">
                {overview?.scans?.pending ?? "—"}
              </h3>
            </div>

          </div>
        </div>

        {/* Vulnerability severity */}
        <div className="rounded-xl border border-slate-800 bg-[#111c30] p-6">

          <h2 className="font-semibold text-white">
            Vulnerability Severity
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Findings grouped by severity
          </p>

          <div className="mt-6 space-y-5">
            {severityLevels.map((level) => {
              const count =
                overview?.findings?.[level.key] ?? 0;

              const total =
                overview?.findings?.total ?? 0;

              const percentage =
                total > 0 ? (count / total) * 100 : 0;

              return (
                <div key={level.key}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-slate-300">
                      {level.name}
                    </span>

                    <span className="font-medium text-white">
                      {overview ? count : "—"}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${level.color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </section>

      {/* Recent scans table */}
      <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#111c30]">

        <div className="border-b border-slate-800 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-white">
                Recent Scans
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Latest five vulnerability assessments
              </p>
            </div>

            <Clock size={20} className="text-cyan-400" />
          </div>
        </div>

        {/* Loading */}
        {scansLoading && (
          <p className="p-8 text-center text-sm text-cyan-400">
            Loading recent scans...
          </p>
        )}

        {/* Error */}
        {!scansLoading && scansError && (
          <p className="p-8 text-center text-sm text-red-400">
            {scansError}
          </p>
        )}

        {/* Empty state */}
        {!scansLoading &&
          !scansError &&
          recentScans.length === 0 && (
            <p className="p-8 text-center text-sm text-slate-400">
              No scans available.
            </p>
          )}

        {/* Scan records */}
        {!scansLoading &&
          !scansError &&
          recentScans.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">

                <thead className="bg-slate-900/60 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Scan ID</th>
                    <th className="px-6 py-4">Target ID</th>
                    <th className="px-6 py-4">Type</th>
                    <th className="px-6 py-4">Findings</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Created</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {recentScans.map((scan) => {
                    const status = (
                      scan.overall_status ||
                      scan.status ||
                      "pending"
                    ).toLowerCase();

                    const statusStyles = {
                      completed: "bg-green-500/10 text-green-400",
                      running: "bg-blue-500/10 text-blue-400",
                      pending: "bg-yellow-500/10 text-yellow-400",
                      failed: "bg-red-500/10 text-red-400",
                    };

                    return (
                      <tr
                        key={scan._id}
                        className="transition hover:bg-slate-800/40"
                      >

                        <td className="px-6 py-4 font-mono text-xs text-cyan-400">
                          {scan._id?.slice(-8) || "—"}
                        </td>

                        <td className="px-6 py-4 font-mono text-xs text-slate-400">
                          {scan.target_id || "—"}
                        </td>

                        <td className="px-6 py-4 capitalize text-slate-300">
                          {scan.scan_type || "—"}
                        </td>

                        <td className="px-6 py-4 text-white">
                          {scan.total_findings ?? 0}
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                              statusStyles[status] ||
                              "bg-slate-700 text-slate-300"
                            }`}
                          >
                            {status}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-400">
                          {scan.created_at
                            ? new Date(scan.created_at).toLocaleString()
                            : "—"}
                        </td>

                      </tr>
                    );
                  })}
                </tbody>

              </table>
            </div>
          )}

      </section>

    </div>
  );
}