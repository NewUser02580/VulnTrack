import {
  Search,
  Bell,
  ShieldCheck,
  ChevronDown,
  Menu,
} from "lucide-react";

export default function Topbar() {
  return (
    <header className="sticky top-0 z-40 flex h-20 items-center justify-between border-b border-slate-800 bg-[#0b1120]/95 px-8 backdrop-blur">

      {/* Left section */}
      <div className="flex items-center gap-4">
        <button className="text-slate-400 hover:text-white lg:hidden">
          <Menu size={22} />
        </button>

        <div>
          <p className="text-xs text-slate-500">
            Security Management
          </p>
          <h2 className="text-lg font-semibold text-white">
            Overview
          </h2>
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-5">

        {/* Search */}
        <div className="hidden items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 md:flex">
          <Search size={17} className="text-slate-500" />
          <input
            type="text"
            placeholder="Search anything..."
            className="w-44 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
          <span className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-500">
            /
          </span>
        </div>

        {/* Notifications */}
        <button
          aria-label="Notifications"
          className="relative rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
          <Bell size={20} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-cyan-400" />
        </button>

        {/* User profile */}
        <div className="flex items-center gap-3 border-l border-slate-800 pl-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-500/15">
            <ShieldCheck size={19} className="text-cyan-400" />
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-medium text-white">
              Security Admin
            </p>
            <p className="text-xs text-slate-500">
              Administrator
            </p>
          </div>

          <ChevronDown size={16} className="text-slate-500" />
        </div>

      </div>
    </header>
  );
}