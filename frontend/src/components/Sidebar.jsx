import { NavLink } from "react-router-dom";
import {
  ShieldCheck,
  LayoutDashboard,
  Target,
  Radar,
  Bug,
  Network,
  FileText,
  Settings,
  ChevronRight,
} from "lucide-react";

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      { name: "Dashboard", path: "/", icon: LayoutDashboard },
    ],
  },
  {
    title: "SECURITY",
    items: [
      { name: "Targets", path: "/targets", icon: Target },
      { name: "Scans", path: "/scans", icon: Radar },
      { name: "Findings", path: "/findings", icon: Bug },
      { name: "Services", path: "/services", icon: Network },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { name: "Reports", path: "/reports", icon: FileText },
      { name: "Settings", path: "/settings", icon: Settings },
    ],
  },
];

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-slate-800 bg-[#0d1525]">

      {/* Brand */}
      <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15">
          <ShieldCheck size={25} className="text-cyan-400" />
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-wide text-white">
            Vuln<span className="text-cyan-400">Track</span>
          </h1>
          <p className="text-[10px] tracking-[2px] text-slate-500">
            SECURITY PLATFORM
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-8 overflow-y-auto px-4 py-7">
        {navigation.map((section) => (
          <div key={section.title}>
            <p className="mb-3 px-3 text-[10px] font-semibold tracking-[2px] text-slate-500">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/"}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-lg px-3 py-3 text-sm transition-all ${
                        isActive
                          ? "bg-cyan-500/10 text-cyan-400"
                          : "text-slate-400 hover:bg-slate-800/70 hover:text-white"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <div className="flex items-center gap-3">
                          <Icon size={18} />
                          <span>{item.name}</span>
                        </div>

                        {isActive && (
                          <ChevronRight size={15} />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Version */}
      <div className="border-t border-slate-800 p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">
            VulnTrack Platform
          </span>
          <span className="rounded-md bg-slate-800 px-2 py-1 text-[10px] text-cyan-400">
            v1.0
          </span>
        </div>
      </div>

    </aside>
  );
}