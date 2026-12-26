
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

import Dashboard from "./pages/Dashboard";
import Targets from "./pages/Targets";
import Scans from "./pages/Scans";
import Findings from "./pages/Findings";
import Services from "./pages/Services";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";

function PlaceholderPage({ title }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#111c30] p-8">
      <h1 className="text-2xl font-bold text-white">
        {title}
      </h1>

      <p className="mt-2 text-sm text-slate-400">
        This module will be implemented in the next development steps.
      </p>
    </div>
  );
}

function AppLayout() {
  return (
    <div className="min-h-screen bg-[#0b1120]">

      <Sidebar />

      <div className="ml-64 min-h-screen">
        <Topbar />

        <main className="p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />

            <Route path="/targets" element={<Targets />} />

            <Route path="/scans" element={<Scans />} />

            <Route path="/findings" element={<Findings />} />

            <Route path="/services" element={<Services />} />

            <Route path="/reports" element={<Reports />} />

            <Route path="/settings" element={<Settings />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
