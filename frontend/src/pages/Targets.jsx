
import { useEffect, useMemo, useState } from "react";

import {
  Target,
  Search,
  RefreshCw,
  Plus,
  Globe,
  Monitor,
  ShieldCheck,
  ShieldAlert,
  X,
  Loader2,
  CheckCircle,
  Pencil,
  Trash2,
  Power,
} from "lucide-react";

import api from "../services/api";

const initialForm = {
  name: "",
  target: "",
  target_type: "domain",
  description: "",
  authorized: false,
};

const getErrorMessage = (err) => {
  const detail = err.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return err.message || "Something went wrong.";
};

export default function Targets() {
  const [targets, setTargets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingTarget, setEditingTarget] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const fetchTargets = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/targets/");

      if (!Array.isArray(response.data)) {
        throw new Error("Unexpected response from Targets API.");
      }

      setTargets(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTargets();
  }, []);

  const filteredTargets = useMemo(() => {
    return targets.filter((target) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        target.name?.toLowerCase().includes(searchValue) ||
        target.target?.toLowerCase().includes(searchValue) ||
        target.description?.toLowerCase().includes(searchValue);

      const matchesType =
        typeFilter === "all" || target.target_type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [targets, search, typeFilter]);

  const activeCount = targets.filter(
    (target) => target.is_active
  ).length;

  const authorizedCount = targets.filter(
    (target) => target.authorized === true
  ).length;

  const getTargetIcon = (type) => {
    if (type === "ip") return Monitor;
    if (type === "domain") return Globe;
    return Target;
  };

  const handleInputChange = (e) => {
    const { name, value, checked, type } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const openAddModal = () => {
    setEditingTarget(null);
    setFormData(initialForm);
    setFormError("");
    setShowModal(true);
  };

  const openEditModal = (target) => {
    setEditingTarget(target);

    setFormData({
      name: target.name || "",
      target: target.target || "",
      target_type: target.target_type || "domain",
      description: target.description || "",
      authorized: target.authorized === true,
    });

    setFormError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (submitting) return;

    setShowModal(false);
    setEditingTarget(null);
    setFormData(initialForm);
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formData.name.trim()) {
      setFormError("Please enter a target name.");
      return;
    }

    if (!formData.target.trim()) {
      setFormError("Please enter a target address.");
      return;
    }

    if (!editingTarget && !formData.authorized) {
      setFormError(
        "Please confirm that you own this target or have explicit permission to assess it."
      );
      return;
    }

    const payload = {
      name: formData.name.trim(),
      target: formData.target.trim(),
      target_type: formData.target_type,
      description: formData.description.trim(),
      authorized: formData.authorized,
    };

    try {
      setSubmitting(true);

      if (editingTarget) {
        await api.put(`/targets/${editingTarget._id}`, payload);
        setSuccessMessage("Target updated successfully!");
      } else {
        await api.post("/targets/", {
          ...payload,
          is_active: true,
        });
        setSuccessMessage("Target added successfully!");
      }

      setShowModal(false);
      setEditingTarget(null);
      setFormData(initialForm);

      await fetchTargets();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (target) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${target.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setActionLoading(target._id);
      setSuccessMessage("");

      await api.delete(`/targets/${target._id}`);

      setSuccessMessage("Target deleted successfully!");
      await fetchTargets();
    } catch (err) {
      setSuccessMessage("");
      window.alert(getErrorMessage(err));
    } finally {
      setActionLoading("");
    }
  };

  const handleToggleStatus = async (target) => {
    const newStatus = !target.is_active;

    try {
      setActionLoading(target._id);
      setSuccessMessage("");

      await api.patch(
        `/targets/${target._id}/status`,
        null,
        {
          params: { is_active: newStatus },
        }
      );

      setSuccessMessage(
        `Target ${newStatus ? "activated" : "deactivated"} successfully!`
      );

      await fetchTargets();
    } catch (err) {
      window.alert(getErrorMessage(err));
    } finally {
      setActionLoading("");
    }
  };

  return (
    <div className="space-y-8">

      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Target Management
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage authorized assets for vulnerability assessments.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500"
        >
          <Plus size={17} />
          Add Target
        </button>
      </section>

      {/* Success message */}
      {successMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
          <CheckCircle size={18} />
          {successMessage}
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            className="ml-auto"
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#111c30] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Total Targets</p>
            <Target size={20} className="text-cyan-400" />
          </div>
          <h2 className="mt-4 text-3xl font-bold text-white">
            {targets.length}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111c30] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Active Targets</p>
            <ShieldCheck size={20} className="text-green-400" />
          </div>
          <h2 className="mt-4 text-3xl font-bold text-green-400">
            {activeCount}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111c30] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Authorized Targets</p>
            <ShieldAlert size={20} className="text-blue-400" />
          </div>
          <h2 className="mt-4 text-3xl font-bold text-blue-400">
            {authorizedCount}
          </h2>
        </div>
      </section>

      {/* Registered Targets */}
      <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#111c30]">

        {/* Search and filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">
          <div>
            <h2 className="font-semibold text-white">
              Registered Targets
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredTargets.length} of {targets.length} targets
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2">
              <Search size={16} className="text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search targets..."
                className="w-44 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-300 outline-none"
            >
              <option value="all">All Types</option>
              <option value="ip">IP Address</option>
              <option value="domain">Domain</option>
              <option value="url">URL</option>
            </select>

            <button
              type="button"
              onClick={fetchTargets}
              disabled={loading}
              aria-label="Refresh targets"
              className="rounded-lg border border-slate-700 p-2.5 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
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
            Loading targets...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="p-8 text-center">
            <p className="text-sm text-red-400">{error}</p>
            <button
              type="button"
              onClick={fetchTargets}
              className="mt-4 rounded-lg bg-slate-800 px-4 py-2 text-sm text-white hover:bg-slate-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && filteredTargets.length === 0 && (
          <div className="p-12 text-center text-sm text-slate-400">
            No matching targets found.
          </div>
        )}

        {/* Target table */}
        {!loading && !error && filteredTargets.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4">Target</th>
                  <th className="px-6 py-4">Address</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Authorization</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Created</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredTargets.map((target) => {
                  const Icon = getTargetIcon(target.target_type);
                  const busy = actionLoading === target._id;

                  return (
                    <tr
                      key={target._id}
                      className="transition hover:bg-slate-800/40"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-lg bg-cyan-500/10 p-2">
                            <Icon size={18} className="text-cyan-400" />
                          </div>
                          <div>
                            <p className="font-medium text-white">
                              {target.name || "Unnamed Target"}
                            </p>
                            <p className="mt-1 font-mono text-[10px] text-slate-500">
                              {target._id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 font-mono text-xs text-slate-300">
                        {target.target}
                      </td>

                      <td className="px-6 py-4">
                        <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs capitalize text-slate-300">
                          {target.target_type}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        {target.authorized === true ? (
                          <span className="text-xs text-green-400">
                            Authorized
                          </span>
                        ) : (
                          <span className="text-xs text-red-400">
                            Not authorized
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        {target.is_active ? (
                          <span className="rounded-md bg-green-500/10 px-2.5 py-1 text-xs text-green-400">
                            Active
                          </span>
                        ) : (
                          <span className="rounded-md bg-red-500/10 px-2.5 py-1 text-xs text-red-400">
                            Inactive
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-400">
                        {target.created_at
                          ? new Date(target.created_at).toLocaleDateString()
                          : "—"}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            title="Edit target"
                            disabled={busy}
                            onClick={() => openEditModal(target)}
                            className="rounded-lg border border-blue-500/30 p-2 text-blue-400 transition hover:bg-blue-500/10 disabled:opacity-40"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            title={target.is_active ? "Deactivate target" : "Activate target"}
                            disabled={busy}
                            onClick={() => handleToggleStatus(target)}
                            className="rounded-lg border border-amber-500/30 p-2 text-amber-400 transition hover:bg-amber-500/10 disabled:opacity-40"
                          >
                            {busy ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Power size={16} />
                            )}
                          </button>

                          <button
                            type="button"
                            title="Delete target"
                            disabled={busy}
                            onClick={() => handleDelete(target)}
                            className="rounded-lg border border-red-500/30 p-2 text-red-400 transition hover:bg-red-500/10 disabled:opacity-40"
                          >
                            <Trash2 size={16} />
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

      {/* Add / Edit Target Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="target-modal-title"
            className="my-auto w-full max-w-xl rounded-2xl border border-slate-700 bg-[#111c30] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 p-6">
              <div>
                <h2
                  id="target-modal-title"
                  className="text-xl font-bold text-white"
                >
                  {editingTarget ? "Edit Target" : "Add New Target"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {editingTarget
                    ? "Update the registered target details."
                    : "Register an asset for vulnerability assessment."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                aria-label="Close form"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label htmlFor="name" className="mb-2 block text-sm font-medium text-slate-300">
                  Target Name *
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  maxLength={100}
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. My Local Test Server"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500"
                />
              </div>

              <div>
                <label htmlFor="target" className="mb-2 block text-sm font-medium text-slate-300">
                  Target Address *
                </label>
                <input
                  id="target"
                  name="target"
                  type="text"
                  required
                  value={formData.target}
                  onChange={handleInputChange}
                  placeholder="e.g. 127.0.0.1 or example.com"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500"
                />
              </div>

              <div>
                <label htmlFor="target_type" className="mb-2 block text-sm font-medium text-slate-300">
                  Target Type *
                </label>
                <select
                  id="target_type"
                  name="target_type"
                  value={formData.target_type}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
                >
                  <option value="ip">IP Address</option>
                  <option value="domain">Domain</option>
                  <option value="url">URL</option>
                </select>
              </div>

              <div>
                <label htmlFor="description" className="mb-2 block text-sm font-medium text-slate-300">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  maxLength={1000}
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Describe the target and assessment scope..."
                  className="w-full resize-none rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-500"
                />
              </div>

              <div className="rounded-lg border border-slate-700 bg-slate-900/70 p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    name="authorized"
                    checked={formData.authorized}
                    onChange={handleInputChange}
                    className="mt-1 h-4 w-4 accent-cyan-500"
                  />
                  <span>
                    <span className="block text-sm font-medium text-white">
                      I confirm that I am authorized to assess this target.
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-400">
                      I own this system or have explicit permission from its owner to perform security testing.
                    </span>
                  </span>
                </label>
              </div>

              {!editingTarget && (
                <div className="flex items-center justify-between rounded-lg border border-slate-700 p-4">
                  <div>
                    <p className="text-sm font-medium text-white">Target Status</p>
                    <p className="mt-1 text-xs text-slate-400">
                      New targets will be active.
                    </p>
                  </div>
                  <span className="rounded-md bg-green-500/10 px-3 py-1.5 text-xs font-medium text-green-400">
                    Active
                  </span>
                </div>
              )}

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
                  className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      {editingTarget ? <Pencil size={16} /> : <Plus size={16} />}
                      {editingTarget ? "Save Changes" : "Create Target"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
