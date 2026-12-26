
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Radar,
  Plus,
  RefreshCw,
  Search,
  Eye,
  Trash2,
  Play,
  Loader2,
  X,
  CheckCircle,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Server,
  Zap,
} from "lucide-react";

import api from "../services/api";

const initialForm = {
  target_id: "",
  scan_type: "full",
};

function getError(err) {
  const detail = err.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return err.message || "Something went wrong.";
}

function getStatus(scan) {
  return (
    scan.overall_status ||
    scan.status ||
    "pending"
  ).toLowerCase();
}

function StatusBadge({ status }) {
  const styles = {
    completed: "bg-green-500/10 text-green-400",
    running: "bg-blue-500/10 text-blue-400",
    pending: "bg-yellow-500/10 text-yellow-400",
    failed: "bg-red-500/10 text-red-400",
  };

  return (
    <span
      className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
        styles[status] || "bg-slate-700 text-slate-300"
      }`}
    >
      {status}
    </span>
  );
}

export default function Scans() {
  const [scans, setScans] = useState([]);
  const [targets, setTargets] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [selectedScan, setSelectedScan] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [runningActions, setRunningActions] = useState({});
  const [deletingId, setDeletingId] = useState("");

  const fetchScans = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      setError("");

      const response = await api.get("/scans/?skip=0&limit=100");

      setScans(response.data.scans || []);
    } catch (err) {
      setError(getError(err));
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  const fetchTargets = useCallback(async () => {
    try {
      const response = await api.get("/targets/");
      setTargets(response.data || []);
    } catch (err) {
      setError(getError(err));
    }
  }, []);

  useEffect(() => {
    fetchScans();
    fetchTargets();
  }, [fetchScans, fetchTargets]);

  // Refresh automatically while scans are running.
  useEffect(() => {
    const hasRunningScan = scans.some(
      (scan) => getStatus(scan) === "running"
    );

    if (!hasRunningScan) return;

    const timer = setInterval(() => {
      fetchScans(false);
    }, 4000);

    return () => clearInterval(timer);
  }, [scans, fetchScans]);

  const eligibleTargets = useMemo(
    () =>
      targets.filter(
        (target) =>
          target.is_active === true &&
          target.authorized === true
      ),
    [targets]
  );

  const targetMap = useMemo(() => {
    return Object.fromEntries(
      targets.map((target) => [
        target._id,
        target,
      ])
    );
  }, [targets]);

  const filteredScans = useMemo(() => {
    return scans.filter((scan) => {
      const target = targetMap[scan.target_id];

      const searchValue = search.toLowerCase();

      const matchesSearch =
        scan._id?.toLowerCase().includes(searchValue) ||
        scan.target_id?.toLowerCase().includes(searchValue) ||
        target?.name?.toLowerCase().includes(searchValue) ||
        target?.target?.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "all" ||
        getStatus(scan) === statusFilter;

      const matchesType =
        typeFilter === "all" ||
        scan.scan_type === typeFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesType
      );
    });
  }, [scans, search, statusFilter, typeFilter, targetMap]);

  const statistics = {
    total: scans.length,
    completed: scans.filter(
      (s) => getStatus(s) === "completed"
    ).length,
    running: scans.filter(
      (s) => getStatus(s) === "running"
    ).length,
    pending: scans.filter(
      (s) => getStatus(s) === "pending"
    ).length,
    failed: scans.filter(
      (s) => getStatus(s) === "failed"
    ).length,
  };

  const notify = (message) => {
    setSuccess(message);
    setError("");

    setTimeout(() => {
      setSuccess("");
    }, 5000);
  };

  const openCreateModal = () => {
    setFormData({
      ...initialForm,
      target_id: eligibleTargets[0]?._id || "",
    });

    setFormError("");
    setShowCreateModal(true);
  };

  const handleCreateScan = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formData.target_id) {
      setFormError("Please select an authorized target.");
      return;
    }

    try {
      setSubmitting(true);

      await api.post("/scans/", {
        target_id: formData.target_id,
        scan_type: formData.scan_type,
      });

      setShowCreateModal(false);
      setFormData(initialForm);

      notify("Scan created successfully!");

      await fetchScans(false);
    } catch (err) {
      setFormError(getError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Run Nmap or Nuclei.
  const handleRunScan = async (scan, engine) => {
    const actionKey = `${scan._id}-${engine}`;

    if (runningActions[actionKey]) return;

    const endpoint =
      engine === "nmap"
        ? `/scans/${scan._id}/run`
        : `/scans/${scan._id}/run-nuclei`;

    try {
      setRunningActions((prev) => ({
        ...prev,
        [actionKey]: true,
      }));

      setError("");
      setSuccess("");

      setScans((prev) =>
        prev.map((item) =>
          item._id === scan._id
            ? {
                ...item,
                overall_status: "running",
                status: "running",
                [engine === "nmap"
                  ? "nmap_status"
                  : "nuclei_status"]: "running",
              }
            : item
        )
      );

      const response = await api.post(
        endpoint,
        {},
        { timeout: 0 }
      );

      notify(
        response.data?.message ||
          `${engine.toUpperCase()} execution finished.`
      );

      await fetchScans(false);
    } catch (err) {
      setError(getError(err));
      await fetchScans(false);
    } finally {
      setRunningActions((prev) => ({
        ...prev,
        [actionKey]: false,
      }));
    }
  };

  const handleDeleteScan = async (scan) => {
    const confirmed = window.confirm(
      `Delete scan ${scan._id} and its associated findings and services?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(scan._id);

      await api.delete(`/scans/${scan._id}`);

      if (selectedScan?._id === scan._id) {
        setSelectedScan(null);
      }

      notify("Scan and associated records deleted.");

      await fetchScans(false);
    } catch (err) {
      setError(getError(err));
    } finally {
      setDeletingId("");
    }
  };

  const handleViewDetails = async (scanId) => {
    try {
      setDetailsLoading(true);
      setSelectedScan(null);

      const response = await api.get(`/scans/${scanId}`);

      setSelectedScan(response.data);
    } catch (err) {
      setError(getError(err));
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeModal = () => {
    if (submitting) return;
    setShowCreateModal(false);
    setFormError("");
  };

  return (
    <div className="space-y-8">

      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Scan Management
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Execute and manage vulnerability assessments.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          disabled={eligibleTargets.length === 0}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={17} />
          New Scan
        </button>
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
          {
            label: "Total Scans",
            value: statistics.total,
            icon: Radar,
            color: "text-cyan-400",
          },
          {
            label: "Completed",
            value: statistics.completed,
            icon: CheckCircle,
            color: "text-green-400",
          },
          {
            label: "Running",
            value: statistics.running,
            icon: Play,
            color: "text-blue-400",
          },
          {
            label: "Pending",
            value: statistics.pending,
            icon: Clock,
            color: "text-yellow-400",
          },
          {
            label: "Failed",
            value: statistics.failed,
            icon: AlertTriangle,
            color: "text-red-400",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-slate-800 bg-[#111c30] p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  {item.label}
                </p>

                <Icon size={19} className={item.color} />
              </div>

              <h2 className={`mt-4 text-3xl font-bold ${item.color}`}>
                {item.value}
              </h2>
            </div>
          );
        })}
      </section>

      {/* Scanner information */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">

        <div className="rounded-xl border border-slate-800 bg-[#111c30] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-cyan-500/10 p-3">
              <Server className="text-cyan-400" size={22} />
            </div>

            <div>
              <h3 className="font-semibold text-white">
                Nmap Scanner
              </h3>

              <p className="text-xs text-slate-400">
                Network discovery and service detection
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111c30] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-500/10 p-3">
              <ShieldCheck className="text-purple-400" size={22} />
            </div>

            <div>
              <h3 className="font-semibold text-white">
                Nuclei Scanner
              </h3>

              <p className="text-xs text-slate-400">
                Template-based vulnerability detection
              </p>
            </div>
          </div>
        </div>

      </section>

      {/* Scan history */}
      <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#111c30]">

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">

          <div>
            <h2 className="font-semibold text-white">
              Scan History
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filteredScans.length} of {scans.length} scans
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">

            <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2">
              <Search size={16} className="text-slate-500" />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search scans..."
                className="w-40 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-300 outline-none"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="running">Running</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-300 outline-none"
            >
              <option value="all">All Types</option>
              <option value="quick">Quick</option>
              <option value="full">Full</option>
              <option value="custom">Custom</option>
            </select>

            <button
              onClick={() => fetchScans()}
              disabled={loading}
              aria-label="Refresh scans"
              className="rounded-lg border border-slate-700 p-2.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <RefreshCw
                size={17}
                className={loading ? "animate-spin" : ""}
              />
            </button>

          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="p-12 text-center text-sm text-cyan-400">
            Loading scans...
          </div>
        )}

        {/* Empty */}
        {!loading && filteredScans.length === 0 && (
          <div className="p-12 text-center">
            <Radar size={36} className="mx-auto text-slate-600" />

            <p className="mt-4 text-sm text-slate-400">
              No scans found.
            </p>
          </div>
        )}

        {/* Table */}
        {!loading && filteredScans.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">

              <thead className="bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Scan</th>
                  <th className="px-5 py-4">Target</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4">Nmap</th>
                  <th className="px-5 py-4">Nuclei</th>
                  <th className="px-5 py-4">Findings</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredScans.map((scan) => {
                  const target = targetMap[scan.target_id];

                  const nmapKey = `${scan._id}-nmap`;
                  const nucleiKey = `${scan._id}-nuclei`;

                  const nmapRunning =
                    runningActions[nmapKey] ||
                    scan.nmap_status === "running";

                  const nucleiRunning =
                    runningActions[nucleiKey] ||
                    scan.nuclei_status === "running";

                  const authorized =
                    target?.is_active === true &&
                    target?.authorized === true;

                  return (
                    <tr
                      key={scan._id}
                      className="transition hover:bg-slate-800/40"
                    >

                      <td className="px-5 py-4">
                        <p className="font-medium text-cyan-400">
                          #{scan._id?.slice(-8)}
                        </p>

                        <p className="mt-1 text-[10px] text-slate-500">
                          {scan.created_at
                            ? new Date(scan.created_at).toLocaleDateString()
                            : "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="max-w-40 truncate font-medium text-white">
                          {target?.name || "Unknown target"}
                        </p>

                        <p className="mt-1 max-w-40 truncate font-mono text-[10px] text-slate-500">
                          {target?.target || scan.target_id}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs capitalize text-slate-300">
                          {scan.scan_type}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={scan.nmap_status || "pending"} />
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={scan.nuclei_status || "pending"} />
                      </td>

                      <td className="px-5 py-4 font-semibold text-white">
                        {scan.total_findings ?? 0}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={getStatus(scan)} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">

                          <button
                            onClick={() => handleViewDetails(scan._id)}
                            title="View details"
                            className="rounded-lg border border-cyan-500/30 p-2 text-cyan-400 hover:bg-cyan-500/10"
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            onClick={() => handleRunScan(scan, "nmap")}
                            disabled={
                              !authorized ||
                              nmapRunning ||
                              scan.nmap_status === "completed"
                            }
                            title={
                              !authorized
                                ? "Target must be active and authorized"
                                : "Run Nmap"
                            }
                            className="rounded-lg border border-blue-500/30 p-2 text-blue-400 hover:bg-blue-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            {nmapRunning ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Play size={16} />
                            )}
                          </button>

                          <button
                            onClick={() => handleRunScan(scan, "nuclei")}
                            disabled={!authorized || nucleiRunning}
                            title={
                              !authorized
                                ? "Target must be active and authorized"
                                : "Run Nuclei"
                            }
                            className="rounded-lg border border-purple-500/30 p-2 text-purple-400 hover:bg-purple-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            {nucleiRunning ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Zap size={16} />
                            )}
                          </button>

                          <button
                            onClick={() => handleDeleteScan(scan)}
                            disabled={deletingId === scan._id}
                            title="Delete scan"
                            className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/10 disabled:opacity-30"
                          >
                            {deletingId === scan._id ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>

            </table>
          </div>
        )}

      </section>

      {/* Create Scan Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">

          <div className="my-auto w-full max-w-lg rounded-2xl border border-slate-700 bg-[#111c30] shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-800 p-6">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Create New Scan
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Select an authorized target.
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={submitting}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateScan} className="space-y-5 p-6">

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Select Target *
                </label>

                <select
                  required
                  value={formData.target_id}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      target_id: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
                >
                  <option value="">Choose a target</option>

                  {eligibleTargets.map((target) => (
                    <option key={target._id} value={target._id}>
                      {target.name} — {target.target}
                    </option>
                  ))}
                </select>

                {eligibleTargets.length === 0 && (
                  <p className="mt-2 text-xs text-red-400">
                    No active authorized targets available. Add or authorize a target first.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Scan Type *
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                  {[
                    {
                      value: "quick",
                      label: "Quick",
                      description: "Quick assessment",
                    },
                    {
                      value: "full",
                      label: "Full",
                      description: "Full assessment",
                    },
                    {
                      value: "custom",
                      label: "Custom",
                      description: "Custom profile",
                    },
                  ].map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          scan_type: type.value,
                        }))
                      }
                      className={`rounded-lg border p-3 text-left transition ${
                        formData.scan_type === type.value
                          ? "border-cyan-500 bg-cyan-500/10"
                          : "border-slate-700 bg-slate-900 hover:border-slate-500"
                      }`}
                    >
                      <p className="text-sm font-semibold text-white">
                        {type.label}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {type.description}
                      </p>
                    </button>
                  ))}

                </div>

                <p className="mt-2 text-xs text-slate-500">
                  Scan type is stored with the scan. The current backend scanner does not yet apply different Nmap profiles for these selections.
                </p>
              </div>

              <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    size={19}
                    className="mt-0.5 text-yellow-400"
                  />

                  <p className="text-xs leading-5 text-slate-300">
                    Only active targets explicitly authorized for security testing can be scanned. Nmap and Nuclei are executed separately.
                  </p>
                </div>
              </div>

              {formError && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-800 pt-5">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting || eligibleTargets.length === 0}
                  className="flex items-center gap-2 rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      Create Scan
                    </>
                  )}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}

      {/* Scan Details Modal */}
      {(selectedScan || detailsLoading) && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">

          <div className="my-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-700 bg-[#111c30] shadow-2xl">

            <div className="sticky top-0 flex items-center justify-between border-b border-slate-800 bg-[#111c30] p-6">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Scan Details
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Execution information and results
                </p>
              </div>

              <button
                onClick={() => setSelectedScan(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="p-12 text-center text-cyan-400">
                <Loader2 size={28} className="mx-auto animate-spin" />
                <p className="mt-3 text-sm">Loading details...</p>
              </div>
            ) : selectedScan && (
              <div className="space-y-6 p-6">

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  <div className="rounded-lg bg-slate-900 p-4">
                    <p className="text-xs text-slate-500">Scan ID</p>
                    <p className="mt-2 break-all font-mono text-xs text-cyan-400">
                      {selectedScan._id}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-900 p-4">
                    <p className="text-xs text-slate-500">Target</p>
                    <p className="mt-2 break-all text-sm text-white">
                      {targetMap[selectedScan.target_id]?.target ||
                        selectedScan.target_id}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-900 p-4">
                    <p className="text-xs text-slate-500">Scan Type</p>
                    <p className="mt-2 text-sm capitalize text-white">
                      {selectedScan.scan_type}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-900 p-4">
                    <p className="text-xs text-slate-500">Overall Status</p>
                    <div className="mt-2">
                      <StatusBadge status={getStatus(selectedScan)} />
                    </div>
                  </div>

                </div>

                <div>
                  <h3 className="mb-3 font-semibold text-white">
                    Scanner Status
                  </h3>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border border-slate-700 p-4">
                      <p className="mb-2 text-sm text-slate-400">Nmap</p>
                      <StatusBadge status={selectedScan.nmap_status || "pending"} />
                    </div>

                    <div className="rounded-lg border border-slate-700 p-4">
                      <p className="mb-2 text-sm text-slate-400">Nuclei</p>
                      <StatusBadge status={selectedScan.nuclei_status || "pending"} />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 font-semibold text-white">
                    Nmap Results
                  </h3>

                  <pre className="max-h-64 overflow-auto rounded-lg bg-slate-950 p-4 text-xs leading-5 text-green-300">
                    {selectedScan.nmap_results
                      ? JSON.stringify(selectedScan.nmap_results, null, 2)
                      : "No Nmap results available."}
                  </pre>
                </div>

                <div>
                  <h3 className="mb-3 font-semibold text-white">
                    Nuclei Results
                  </h3>

                  <pre className="max-h-64 overflow-auto rounded-lg bg-slate-950 p-4 text-xs leading-5 text-purple-300">
                    {selectedScan.nuclei_results
                      ? JSON.stringify(selectedScan.nuclei_results, null, 2)
                      : "No Nuclei results available."}
                  </pre>
                </div>

                {selectedScan.error_message && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-sm font-semibold text-red-400">
                      Nmap Error
                    </p>
                    <p className="mt-2 break-words text-xs text-slate-300">
                      {selectedScan.error_message}
                    </p>
                  </div>
                )}

                {selectedScan.nuclei_error && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-sm font-semibold text-red-400">
                      Nuclei Error
                    </p>
                    <p className="mt-2 break-words text-xs text-slate-300">
                      {selectedScan.nuclei_error}
                    </p>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    onClick={() => setSelectedScan(null)}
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
