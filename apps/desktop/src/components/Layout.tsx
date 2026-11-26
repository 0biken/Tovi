import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { History, MonitorSmartphone, QrCode, Settings } from "lucide-react";
import Prompts from "./Prompts";
import ActiveTransferList from "./ActiveTransferList";
import { useActiveTransferIds } from "../useActiveTransfers";
import { api } from "../api";

const navItems = [
  { to: "/", label: "Devices", Icon: MonitorSmartphone },
  { to: "/pair", label: "Pair", Icon: QrCode },
  { to: "/history", label: "History", Icon: History },
  { to: "/settings", label: "Settings", Icon: Settings },
];

export default function Layout() {
  const activeIds = useActiveTransferIds();
  const [me, setMe] = useState<string | null>(null);
  // Send and History show progress themselves
  const { pathname } = useLocation();
  const showFooter =
    activeIds.size > 0 && !pathname.startsWith("/send") && !pathname.startsWith("/history");

  useEffect(() => {
    api
      .getLocalId()
      .then((id) => setMe(id.device_name))
      .catch(() => setMe(null));
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      <aside className="flex w-[216px] shrink-0 flex-col border-r border-white/[0.06] bg-black/20 px-3 pb-3 pt-5">
        {/* Wordmark */}
        <div className="mb-7 flex items-center gap-2.5 px-2.5">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-gradient-to-b from-blue-400 to-blue-600 text-[15px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_14px_-4px_rgba(59,130,246,0.8)]"
            aria-hidden="true"
          >
            T
          </span>
          <span className="text-[15px] font-semibold tracking-[0.16em] text-white">TOVI</span>
        </div>

        {/* Nav switches instantly: it is used constantly, so it does not animate */}
        <nav className="flex flex-col gap-0.5" aria-label="Main">
          {navItems.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `group flex h-9 items-center gap-3 rounded-[10px] px-2.5 text-[13.5px] font-medium ${
                  isActive
                    ? "bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                    : "text-slate-400 hover:bg-white/[0.035] hover:text-slate-100"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={17}
                    strokeWidth={1.85}
                    aria-hidden="true"
                    className={isActive ? "text-blue-400" : "text-slate-500 group-hover:text-slate-300"}
                  />
                  <span className="flex-1">{label}</span>
                  {to === "/history" && activeIds.size > 0 && (
                    <span
                      className="min-w-5 rounded-full bg-tovi-blue/20 px-1.5 text-center text-[11px] font-semibold tabular-nums leading-5 text-blue-300"
                      aria-label={`${activeIds.size} in progress`}
                    >
                      {activeIds.size}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* This device, always in view */}
        <NavLink
          to="/settings"
          className="pressable mt-auto flex items-center gap-3 rounded-xl px-2.5 py-2.5 hover:bg-white/[0.035]"
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${me ? "pulse-dot bg-emerald-400" : "bg-slate-600"}`} />
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-medium text-slate-200">{me ?? "Starting…"}</span>
            <span className="block text-[12px] text-slate-500">{me ? "Ready to receive" : "Not running"}</span>
          </span>
        </NavLink>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-4xl px-10 pb-12 pt-10">
            <Outlet />
          </div>
        </main>
        {showFooter && (
          <footer className="enter border-t border-white/[0.06] bg-black/30 px-10 py-4 backdrop-blur-md">
            <div className="mx-auto max-w-4xl">
              <ActiveTransferList variant="compact" />
            </div>
          </footer>
        )}
      </div>

      <Prompts />
    </div>
  );
}
