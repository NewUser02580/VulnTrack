
import { useEffect, useState } from "react";
import {
  FileText,
  Shield,
  Target,
  Activity,
  RefreshCw,
  Download,
  Search,
  AlertTriangle,
  CheckCircle,
  Server,
  X,
} from "lucide-react";
import api from "../services/api";

const severityColors = {
  critical: "text-red-400 bg-red-500/10",
  high: "text-orange-400 bg-orange-500/10",
  medium: "text-yellow-400 bg-yellow-500/10",
  low: "text-blue-400 bg-blue-500/10",
  info: "text-cyan-400 bg-cyan-500/10",
};

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [scanId, setScanId] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadSummary = async () => {
    try {
      setLoading(true);
      const response = await api.get("/reports/summary");
      setSummary(response.data);
      setError("");
    } catch (err) {
      setError("Unable to load report summary.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const loadScanReport = async (e) => {
    e.preventDefault();

    if (!scanId.trim()) return;

    try {
      setLoading(true);
      setError("");
      setReport(null);

      const response = await api.get(
        `/reports/scan/${scanId.trim()}`
      );

      if (response.data.error) {
        setError(response.data.error);
      } else {
        setReport(response.data);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load scan report."
      );
    } finally {
      setLoading(false);
    }
  };

  const printReport = () => {
    window.print();
  };

  const StatCard = ({ title, value, icon: Icon }) => (
    <div className="rounded-xl border border-slate-800 bg-[#111c30] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <Icon size={20} className="text-cyan-400" />
      </div>
      <h2 className="mt-3 text-3xl font-bold text-white">
        {value ?? 0}
      </h2>
    </div>
  );

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Security Reports
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Vulnerability assessment reports and security statistics
          </p>
        </div>

        <button
          onClick={loadSummary}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-800"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {loading && (
        <p className="text-sm text-cyan-400">Loading report data...</p>
      )}

      {summary && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Scans" value={summary.total_scans} icon={Activity} />
            <StatCard title="Total Targets" value={summary.total_targets} icon={Target} />
            <StatCard title="Total Findings" value={summary.total_findings} icon={Shield} />
            <StatCard title="Detected Services" value={summary.total_services} icon={Server} />
          </div>

          <section className="rounded-xl border border-slate-800 bg-[#111c30] p-6">
            <h2 className="mb-5 text-lg font-semibold text-white">
              Findings by Severity
            </h2>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
              {Object.entries(summary.severity_counts || {}).map(
                ([severity, count]) => (
                  <div
                    key={severity}
                    className={`rounded-lg p-4 ${severityColors[severity] || "bg-slate-800 text-white"}`}
                  >
                    <p className="text-sm capitalize">{severity}</p>
                    <p className="mt-2 text-2xl font-bold">{count}</p>
                  </div>
                )
              )}
            </div>
          </section>
        </>
      )}

      <section className="rounded-xl border border-slate-800 bg-[#111c30] p-6">
        <h2 className="mb-2 text-lg font-semibold text-white">
          Generate Individual Scan Report
        </h2>

        <p className="mb-4 text-sm text-slate-400">
          Enter an existing scan ID to retrieve its security assessment.
        </p>

        <form
          onSubmit={loadScanReport}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            value={scanId}
            onChange={(e) => setScanId(e.target.value)}
            placeholder="Enter Scan ID"
            className="flex-1 rounded-lg border border-slate-700 bg-[#0b1120] px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
          />

          <button
            type="submit"
            disabled={loading || !scanId.trim()}
            className="rounded-lg bg-cyan-600 px-5 py-3 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
          >
            <Search size={16} className="mr-2 inline" />
            Generate Report
          </button>
        </form>
      </section>

      {report && (
        <div id="print-report" className="space-y-5">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white">
              Scan Assessment Report
            </h2>

            <button
              onClick={printReport}
              className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm text-white hover:bg-cyan-500 print:hidden"
            >
              <Download size={16} />
              Print / Save PDF
            </button>
          </div>

          <section className="rounded-xl border border-slate-800 bg-[#111c30] p-6">
            <h3 className="mb-4 font-semibold text-white">Scan Information</h3>

            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <p className="text-slate-400">
                Scan ID:
                <span className="ml-2 break-all text-white">{report.scan._id}</span>
              </p>

              <p className="text-slate-400">
                Scan Type:
                <span className="ml-2 text-white">{report.scan.scan_type}</span>
              </p>

              <p className="text-slate-400">
                Status:
                <span className="ml-2 text-green-400">{report.scan.status}</span>
              </p>

              <p className="text-slate-400">
                Started:
                <span className="ml-2 text-white">
                  {report.scan.started_at
                    ? new Date(report.scan.started_at).toLocaleString()
                    : "N/A"}
                </span>
              </p>

              <p className="text-slate-400">
                Completed:
                <span className="ml-2 text-white">
                  {report.scan.completed_at
                    ? new Date(report.scan.completed_at).toLocaleString()
                    : "N/A"}
                </span>
              </p>
            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard title="Scan Findings" value={report.total_findings} icon={AlertTriangle} />
            <StatCard title="Detected Services" value={report.total_services} icon={Server} />
          </div>

          <section className="rounded-xl border border-slate-800 bg-[#111c30] p-6">
            <h3 className="mb-4 font-semibold text-white">
              Vulnerability Findings
            </h3>

            {report.findings.length === 0 ? (
              <p className="text-sm text-slate-400">No findings detected.</p>
            ) : (
              <div className="space-y-3">
                {report.findings.map((finding) => (
                  <div
                    key={finding._id}
                    className="rounded-lg border border-slate-700 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-medium text-white">{finding.title}</h4>
                      <span className={`rounded-md px-3 py-1 text-xs font-semibold uppercase ${severityColors[finding.severity] || "bg-slate-700 text-white"}`}>
                        {finding.severity}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-slate-400">
                      {finding.description || "No description available."}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
                      <span>Service: {finding.affected_service || "N/A"}</span>
                      <span>Port: {finding.port ?? "N/A"}</span>
                      <span>CVE: {finding.cve_id || "N/A"}</span>
                    </div>

                    {finding.remediation && (
                      <div className="mt-3 rounded-md bg-emerald-500/10 p-3 text-sm text-emerald-300">
                        Remediation: {finding.remediation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#111c30] p-6">
            <h3 className="mb-4 font-semibold text-white">
              Discovered Services
            </h3>

            {report.services.length === 0 ? (
              <p className="text-sm text-slate-400">No services discovered.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-slate-400">
                    <tr>
                      <th className="p-3">Service</th>
                      <th className="p-3">Port</th>
                      <th className="p-3">Protocol</th>
                      <th className="p-3">State</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.services.map((service) => (
                      <tr key={service._id} className="border-t border-slate-800 text-white">
                        <td className="p-3">{service.service_name || service.name || "Unknown"}</td>
                        <td className="p-3">{service.port ?? "N/A"}</td>
                        <td className="p-3">{service.protocol || "N/A"}</td>
                        <td className="p-3">{service.state || service.status || "N/A"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      <style>{`
        @media print {
          body { background: white !important; }
          body * { visibility: hidden; }
          #print-report, #print-report * { visibility: visible; }
          #print-report {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            color: black !important;
          }
          #print-report section,
          #print-report div {
            break-inside: avoid;
          }
          #print-report .text-white,
          #print-report .text-slate-400 {
            color: black !important;
          }
          #print-report {
            background: white !important;
          }
        }
      `}</style>
    </div>
  );
}
