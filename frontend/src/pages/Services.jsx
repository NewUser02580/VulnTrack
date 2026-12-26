
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Server,
  Search,
  RefreshCw,
  Eye,
  Trash2,
  X,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Network,
  Globe,
  Activity,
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

function StateBadge({ state }) {
  const value = (state || "unknown").toLowerCase();

  const styles = {
    open: "bg-green-500/10 text-green-400",
    closed: "bg-red-500/10 text-red-400",
    filtered: "bg-yellow-500/10 text-yellow-400",
  };

  return (
    <span className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${styles[value] || "bg-slate-700 text-slate-300"}`}>
      {value}
    </span>
  );
}

export default function Services() {
  const [services, setServices] = useState([]);
  const [statistics, setStatistics] = useState({
    total_services: 0,
    open_services: 0,
    closed_services: 0,
    protocol_summary: {},
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [protocolFilter, setProtocolFilter] = useState("all");

  const [selectedService, setSelectedService] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const fetchServices = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [servicesResponse, statisticsResponse] =
        await Promise.all([
          api.get("/services/"),
          api.get("/services/statistics"),
        ]);

      setServices(
        Array.isArray(servicesResponse.data)
          ? servicesResponse.data
          : []
      );

      setStatistics(statisticsResponse.data || {});
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const notify = (message) => {
    setSuccess(message);
    setError("");

    setTimeout(() => setSuccess(""), 4000);
  };

  const filteredServices = useMemo(() => {
    return services.filter((item) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        String(item.port ?? "").includes(keyword) ||
        (item.service || "").toLowerCase().includes(keyword) ||
        (item.product || "").toLowerCase().includes(keyword) ||
        (item.version || "").toLowerCase().includes(keyword) ||
        (item.protocol || "").toLowerCase().includes(keyword) ||
        (item.host || "").toLowerCase().includes(keyword) ||
        (item.scan_id || "").toLowerCase().includes(keyword);

      const matchesState =
        stateFilter === "all" ||
        item.state === stateFilter;

      const matchesProtocol =
        protocolFilter === "all" ||
        (item.protocol || "").toLowerCase() === protocolFilter;

      return matchesSearch && matchesState && matchesProtocol;
    });
  }, [services, search, stateFilter, protocolFilter]);

  const protocols = useMemo(
    () => [...new Set(
      services
        .map((item) => (item.protocol || "").toLowerCase())
        .filter(Boolean)
    )],
    [services]
  );

  const handleViewDetails = async (id) => {
    try {
      setDetailsLoading(true);
      setSelectedService(null);

      const response = await api.get(`/services/${id}`);

      setSelectedService(response.data);
    } catch (err) {
      setError(getError(err));
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleDelete = async (service) => {
    if (!window.confirm(
      `Delete service ${service.service || "Unknown"} on port ${service.port}?`
    )) return;

    try {
      setDeletingId(service._id);

      await api.delete(`/services/${service._id}`);

      if (selectedService?._id === service._id) {
        setSelectedService(null);
      }

      notify("Service deleted successfully.");

      await fetchServices();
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
          Discovered Services
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Explore network ports, protocols and services discovered by Nmap.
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
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        {[
          {
            label: "Total Services",
            value: statistics.total_services ?? 0,
            icon: Server,
            color: "text-cyan-400",
          },
          {
            label: "Open Services",
            value: statistics.open_services ?? 0,
            icon: Activity,
            color: "text-green-400",
          },
          {
            label: "Closed Services",
            value: statistics.closed_services ?? 0,
            icon: Network,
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

      {/* Protocol summary */}
      <section className="rounded-xl border border-slate-800 bg-[#111c30] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Globe size={19} className="text-cyan-400" />

          <h2 className="font-semibold text-white">
            Protocol Distribution
          </h2>
        </div>

        {Object.keys(statistics.protocol_summary || {}).length === 0 ? (
          <p className="text-sm text-slate-500">
            No protocol information available.
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {Object.entries(statistics.protocol_summary).map(
              ([protocol, count]) => (
                <div
                  key={protocol}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3"
                >
                  <p className="text-xs uppercase text-slate-500">
                    {protocol || "Unknown"}
                  </p>

                  <p className="mt-1 text-xl font-bold text-cyan-400">
                    {count}
                  </p>
                </div>
              )
            )}
          </div>
        )}
      </section>

      {/* Services table */}
      <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#111c30]">

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">
          <div>
            <h2 className="font-semibold text-white">
              Service Inventory
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filteredServices.length} of {services.length} services
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">

            <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2">
              <Search size={16} className="text-slate-500" />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search services..."
                className="w-40 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>

            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-300 outline-none"
            >
              <option value="all">All States</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
              <option value="filtered">Filtered</option>
            </select>

            <select
              value={protocolFilter}
              onChange={(e) => setProtocolFilter(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-300 outline-none"
            >
              <option value="all">All Protocols</option>

              {protocols.map((protocol) => (
                <option key={protocol} value={protocol}>
                  {protocol.toUpperCase()}
                </option>
              ))}
            </select>

            <button
              onClick={fetchServices}
              disabled={loading}
              title="Refresh services"
              className="rounded-lg border border-slate-700 p-2.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <RefreshCw
                size={17}
                className={loading ? "animate-spin" : ""}
              />
            </button>

          </div>
        </div>

        {loading && (
          <div className="p-12 text-center text-sm text-cyan-400">
            Loading services...
          </div>
        )}

        {!loading && filteredServices.length === 0 && (
          <div className="p-12 text-center">
            <Server size={36} className="mx-auto text-slate-600" />

            <p className="mt-4 text-sm text-slate-400">
              No services found.
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Run an Nmap scan to discover network services.
            </p>
          </div>
        )}

        {!loading && filteredServices.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">

              <thead className="bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Host</th>
                  <th className="px-5 py-4">Port</th>
                  <th className="px-5 py-4">Protocol</th>
                  <th className="px-5 py-4">Service</th>
                  <th className="px-5 py-4">Product / Version</th>
                  <th className="px-5 py-4">State</th>
                  <th className="px-5 py-4">Scan ID</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredServices.map((item) => (
                  <tr
                    key={item._id}
                    className="transition hover:bg-slate-800/40"
                  >

                    <td className="px-5 py-4 font-mono text-xs text-cyan-400">
                      {item.host || "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      <span className="font-semibold text-white">
                        {item.port ?? "N/A"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs uppercase text-slate-300">
                        {item.protocol || "N/A"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-300">
                      {item.service || "Unknown"}
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-slate-300">
                        {item.product || "Unknown"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {item.version || "Version unavailable"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <StateBadge state={item.state} />
                    </td>

                    <td className="px-5 py-4 font-mono text-xs text-slate-400">
                      #{item.scan_id?.slice(-8) || "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">

                        <button
                          onClick={() => handleViewDetails(item._id)}
                          title="View details"
                          className="rounded-lg border border-cyan-500/30 p-2 text-cyan-400 hover:bg-cyan-500/10"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(item)}
                          disabled={deletingId === item._id}
                          title="Delete service"
                          className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/10 disabled:opacity-30"
                        >
                          {deletingId === item._id ? (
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

      {/* Service Details Modal */}
      {(selectedService || detailsLoading) && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">

          <div className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-[#111c30] shadow-2xl">

            <div className="sticky top-0 flex items-center justify-between border-b border-slate-800 bg-[#111c30] p-6">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Service Details
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Network service information
                </p>
              </div>

              <button
                onClick={() => setSelectedService(null)}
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
            ) : selectedService && (
              <div className="space-y-4 p-6">

                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-white">
                    {selectedService.service || "Unknown Service"}
                  </h3>

                  <StateBadge state={selectedService.state} />
                </div>

                {[
                  ["Host", selectedService.host],
                  ["Port", selectedService.port],
                  ["Protocol", selectedService.protocol],
                  ["Service", selectedService.service],
                  ["Product", selectedService.product],
                  ["Version", selectedService.version],
                  ["Scan ID", selectedService.scan_id],
                  ["Service ID", selectedService._id],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-slate-900 p-4">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-2 break-all text-sm text-white">
                      {String(value ?? "N/A")}
                    </p>
                  </div>
                ))}

                <div className="flex justify-end">
                  <button
                    onClick={() => setSelectedService(null)}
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
