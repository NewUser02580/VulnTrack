import { ArrowUpRight } from "lucide-react";

export default function StatCard({
  title,
  value,
  icon: Icon,
  color = "cyan",
  description,
}) {
  const colors = {
    cyan: "bg-cyan-500/10 text-cyan-400",
    blue: "bg-blue-500/10 text-blue-400",
    red: "bg-red-500/10 text-red-400",
    orange: "bg-orange-500/10 text-orange-400",
    green: "bg-green-500/10 text-green-400",
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#111c30] p-5 transition hover:border-slate-700">

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>

        <div className={`rounded-lg p-2 ${colors[color] || colors.cyan}`}>
          {Icon && <Icon size={20} />}
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between">
        <h3 className="text-3xl font-bold text-white">
          {value ?? 0}
        </h3>

        <ArrowUpRight size={18} className="text-slate-500" />
      </div>

      {description && (
        <p className="mt-2 text-xs text-slate-500">
          {description}
        </p>
      )}

    </div>
  );
}