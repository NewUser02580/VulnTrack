
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Bug,
  Search,
  RefreshCw,
  Eye,
  Trash2,
  X,
  AlertTriangle,
  CheckCircle,
  ShieldAlert,
  Loader2,
  ExternalLink,
} from "lucide-react";

import api from "../services/api";

function getError(err) {
  const detail = err.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return err.message || "Something went wrong.";
}

function SeverityBadge({ severity }) {
  const styles = {
    critical: "bg-red-500/10 text-red-400 border-red-500/20",
    high: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    medium: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    low: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    info: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  };

  const value = (severity || "info").toLowerCase();

  return (
    <span className={`rounded-md border px-2.5 py-1 text-xs font-medium uppercase ${styles[value] || styles.info}`}>
      {value}
    </span>
  );
}

export default function Findings() {
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");

  const [selectedFinding, setSelectedFinding] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const fetchFindings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/findings/");

      setFindings(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFindings();
  }, [fetchFindings]);

  const notify = (message) => {
    setSuccess(message);
    setError("");

    setTimeout(() => setSuccess(""), 4000);
  };

  const statistics = useMemo(() => ({
    total: findings.length,
    critical: findings.filter(f => f.severity === "critical").length,
    high: findings.filter(f => f.severity === "high").length,
    medium: findings.filter(f => f.severity === "medium").length,
    low: findings.filter(f => f.severity === "low").length,
  }), [findings]);

  const filteredFindings = useMemo(() => {
    return findings.filter((finding) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        (finding.title || "").toLowerCase().includes(keyword) ||
        (finding.cve_id || "").toLowerCase().includes(keyword) ||
        (finding.affected_service || "").toLowerCase().includes(keyword);

      const matchesSeverity =
        severityFilter === "all" ||
        finding.severity === severityFilter;

      return matchesSearch && matchesSeverity;
    });
  }, [findings, search, severityFilter]);

  const handleViewDetails = async (id) => {
    try {
      setDetailsLoading(true);
      setSelectedFinding(null);

      const response = await api.get(`/findings/${id}`);

      setSelectedFinding(response.data);
    } catch (err) {
      setError(getError(err));
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleDelete = async (finding) => {
    if (!window.confirm(`Delete finding "${finding.title}"?`)) return;

    try {
      setDeletingId(finding._id);

      await api.delete(`/findings/${finding._id}`);

      if (selectedFinding?._id === finding._id) {
        setSelectedFinding(null);
      }

      notify("Finding deleted successfully.");

      await fetchFindings();
    } catch (err) {
      setError(getError(err));
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div className="space-y-8">

      {/* Header */}
      <section>
        <h1 className="text-2xl font-bold text-white">
          Security Findings
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Review and manage vulnerabilities discovered during security scans.
        </p>
      </section>

      {/* Messages */}
      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertTriangle size={18} />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Total Findings", value: statistics.total, color: "text-cyan-400", icon: Bug },
          { label: "Critical", value: statistics.critical, color: "text-red-400", icon: ShieldAlert },
          { label: "High", value: statistics.high, color: "text-orange-400", icon: AlertTriangle },
          { label: "Medium", value: statistics.medium, color: "text-yellow-400", icon: AlertTriangle },
          { label: "Low", value: statistics.low, color: "text-blue-400", icon: CheckCircle },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div key={item.label} className="rounded-xl border border-slate-800 bg-[#111c30] p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{item.label}</p>
                <Icon size={19} className={item.color} />
              </div>

              <h2 className={`mt-4 text-3xl font-bold ${item.color}`}>
                {item.value}
              </h2>
            </div>
          );
        })}
      </section>

      {/* Findings Table */}
      <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#111c30]">

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">
          <div>
            <h2 className="font-semibold text-white">Detected Vulnerabilities</h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredFindings.length} of {findings.length} findings
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2">
              <Search size={16} className="text-slate-500" />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search findings..."
                className="w-40 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-300 outline-none"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
              <option value="info">Info</option>
            </select>

            <button
              onClick={fetchFindings}
              disabled={loading}
              className="rounded-lg border border-slate-700 p-2.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              title="Refresh"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {loading && (
          <div className="p-12 text-center text-sm text-cyan-400">
            Loading findings...
          </div>
        )}

        {!loading && filteredFindings.length === 0 && (
          <div className="p-12 text-center">
            <Bug size={36} className="mx-auto text-slate-600" />
            <p className="mt-4 text-sm text-slate-400">
              No findings found.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Run a vulnerability scan to discover security issues.
            </p>
          </div>
        )}

        {!loading && filteredFindings.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">

              <thead className="bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Vulnerability</th>
                  <th className="px-5 py-4">CVE ID</th>
                  <th className="px-5 py-4">Severity</th>
                  <th className="px-5 py-4">Affected Service</th>
                  <th className="px-5 py-4">Port</th>
                  <th className="px-5 py-4">Scan ID</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredFindings.map((finding) => (
                  <tr key={finding._id} className="transition hover:bg-slate-800/40">

                    <td className="max-w-64 px-5 py-4">
                      <p className="font-medium text-white">
                        {finding.title || "Untitled finding"}
                      </p>
                      <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                        {finding.description || "No description"}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-mono text-xs text-cyan-400">
                      {finding.cve_id || "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      <SeverityBadge severity={finding.severity} />
                    </td>

                    <td className="px-5 py-4 text-slate-300">
                      {finding.affected_service || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-300">
                      {finding.port || "N/A"}
                    </td>

                    <td className="px-5 py-4 font-mono text-xs text-slate-400">
                      #{finding.scan_id?.slice(-8) || "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">

                        <button
                          onClick={() => handleViewDetails(finding._id)}
                          title="View details"
                          className="rounded-lg border border-cyan-500/30 p-2 text-cyan-400 hover:bg-cyan-500/10"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(finding)}
                          disabled={deletingId === finding._id}
                          title="Delete finding"
                          className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/10 disabled:opacity-30"
                        >
                          {deletingId === finding._id ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>

                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}
      </section>

      {/* Finding Details */}
      {(selectedFinding || detailsLoading) && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">

          <div className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-[#111c30] shadow-2xl">

            <div className="sticky top-0 flex items-center justify-between border-b border-slate-800 bg-[#111c30] p-6">
              <div>
                <h2 className="text-xl font-bold text-white">Finding Details</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Vulnerability information and remediation
                </p>
              </div>

              <button
                onClick={() => setSelectedFinding(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="p-12 text-center text-cyan-400">
                <Loader2 size={28} className="mx-auto animate-spin" />
                <p className="mt-3 text-sm">Loading details...</p>
              </div>
            ) : selectedFinding && (
              <div className="space-y-5 p-6">

                <div>
                  <SeverityBadge severity={selectedFinding.severity} />
                  <h3 className="mt-3 text-xl font-bold text-white">
                    {selectedFinding.title}
                  </h3>
                </div>

                {[
                  ["Finding ID", selectedFinding._id],
                  ["CVE ID", selectedFinding.cve_id || "N/A"],
                  ["Affected Service", selectedFinding.affected_service || "N/A"],
                  ["Port", selectedFinding.port || "N/A"],
                  ["Scan ID", selectedFinding.scan_id],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-slate-900 p-4">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-2 break-all text-sm text-white">{String(value ?? "N/A")}</p>
                  </div>
                ))}

                <div className="rounded-lg bg-slate-900 p-4">
                  <p className="text-xs text-slate-500">Description</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">
                    {selectedFinding.description || "No description available."}
                  </p>
                </div>

                <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-4">
                  <p className="font-semibold text-green-400">Remediation</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">
                    {selectedFinding.remediation || "No remediation information available."}
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={() => setSelectedFinding(null)}
                    className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
                  >
                    Close
                  </button>
                </div>

              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
