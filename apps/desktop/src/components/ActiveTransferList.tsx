import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import TransferProgress from "./TransferProgress";
import { IconTile, GroupLabel, stagger } from "./ui";
import { useActiveTransfers } from "../useActiveTransfers";

/**
 * Live rows for every transfer in flight. Its own component so only it
 * re-renders on each progress event, not the page around it.
 */
export default function ActiveTransferList({ variant }: { variant: "card" | "compact" }) {
  const active = useActiveTransfers();
  if (active.length === 0) return null;

  if (variant === "compact") {
    return (
      <div className="space-y-3">
        {active.map((t) => (
          <div key={t.id} className="flex items-center gap-3">
            <IconTile icon={t.direction === "sent" ? ArrowUpRight : ArrowDownLeft} size={28} tone="blue" />
            <div className="min-w-0 flex-1">
              <p className="mb-1 truncate text-[13px] text-slate-200">
                <span className="font-medium text-white">{t.fileName}</span>
                <span className="text-slate-500"> · {t.direction === "sent" ? "to" : "from"} {t.deviceName}</span>
              </p>
              <TransferProgress done={t.done} total={t.total} speed={t.speed} reconnecting={t.reconnecting} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <section className="mb-8">
      <GroupLabel>In progress</GroupLabel>
      <ul className="panel divide-y divide-white/[0.05] overflow-hidden">
        {active.map((t, i) => (
          <li key={t.id} className="enter flex items-center gap-4 px-5 py-4" style={stagger(i)}>
            <IconTile icon={t.direction === "sent" ? ArrowUpRight : ArrowDownLeft} size={36} tone="blue" />
            <div className="min-w-0 flex-1">
              <p className="selectable truncate font-medium text-white">{t.fileName}</p>
              <p className="mb-2.5 text-[13px] text-slate-500">
                {t.direction === "sent" ? "To" : "From"} {t.deviceName}
              </p>
              <TransferProgress done={t.done} total={t.total} speed={t.speed} reconnecting={t.reconnecting} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
