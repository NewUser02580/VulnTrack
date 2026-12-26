
import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  Server,
  Database,
  ShieldCheck,
  RefreshCw,
  Activity,
  Info,
} from "lucide-react";
import api from "../services/api";

export default function Settings() {
  const [apiStatus, setApiStatus] = useState("checking");
  const [dbStatus, setDbStatus] = useState("checking");
  const [loading, setLoading] = useState(false);

  const checkStatus = async () => {
    setLoading(true);

    try {
      const response = await api.get("/health");
      setApiStatus(
        response.data.status === "healthy" ? "online" : "offline"
      );
    } catch {
      setApiStatus("offline");
    }

    try {
      const response = await api.get("/database-health");
      setDbStatus(
        response.data.status === "connected" ? "connected" : "disconnected"
      );
    } catch {
      setDbStatus("disconnected");
    }

    setLoading(false);
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const StatusCard = ({ title, status, icon: Icon }) => {
    const good = ["online", "connected"].includes(status);

    return (
      <div className="rounded-xl border border-slate-800 bg-[#111c30] p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-400">{title}</p>
          <Icon size={21} className="text-cyan-400" />
        </div>

        <div className="mt-4 flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              good ? "bg-green-400" :
              status === "checking" ? "bg-yellow-400" : "bg-red-400"
            }`}
          />

          <span className={`text-lg font-semibold ${
            good ? "text-green-400" :
            status === "checking" ? "text-yellow-400" : "text-red-400"
          }`}>
            {status.toUpperCase()}
          </span>
        </div>
      </div>
    );
  };

  const InfoRow = ({ label, value }) => (
    <div className="flex flex-wrap justify-between gap-2 border-b border-slate-800 py-4 last:border-0">
      <span className="text-sm text-slate-400">{label}</span>
      <span className="text-sm font-medium text-white">{value}</span>
    </div>
  );

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Settings</h1>
          <p className="mt-1 text-sm text-slate-400">
            Application configuration and system health
          </p>
        </div>

        <button
          onClick={checkStatus}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm text-white hover:bg-cyan-500 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          {loading ? "Checking..." : "Refresh Status"}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <StatusCard
          title="Backend API"
          status={apiStatus}
          icon={Server}
        />

        <StatusCard
          title="MongoDB Database"
          status={dbStatus}
          icon={Database}
        />
      </div>

      <section className="rounded-xl border border-slate-800 bg-[#111c30] p-6">
        <div className="mb-4 flex items-center gap-3">
          <SettingsIcon className="text-cyan-400" size={21} />
          <h2 className="font-semibold text-white">
            Application Information
          </h2>
        </div>

        <InfoRow label="Application" value="VulnTrack" />
        <InfoRow label="Version" value="1.0.0" />
        <InfoRow label="Backend Framework" value="FastAPI" />
        <InfoRow label="Frontend Framework" value="React" />
        <InfoRow label="Database" value="MongoDB" />
        <InfoRow label="API Documentation" value="/docs" />
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#111c30] p-6">
        <div className="mb-4 flex items-center gap-3">
          <ShieldCheck className="text-cyan-400" size={21} />
          <h2 className="font-semibold text-white">
            Security Scanner Configuration
          </h2>
        </div>

        <InfoRow label="Network Scanner" value="Nmap" />
        <InfoRow label="Vulnerability Scanner" value="Nuclei" />
        <InfoRow label="Scan Types" value="Quick / Full / Custom" />
        <InfoRow label="Finding Storage" value="MongoDB" />
      </section>

      <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5">
        <div className="flex items-start gap-3">
          <Info className="mt-1 text-cyan-400" size={20} />
          <div>
            <h3 className="font-semibold text-white">
              System Health
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Use Refresh Status to check the availability of the
              VulnTrack backend and database.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
