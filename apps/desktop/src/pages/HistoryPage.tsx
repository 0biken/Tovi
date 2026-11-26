import { useCallback, useEffect, useState } from "react";
import { ask } from "@tauri-apps/plugin-dialog";
import { ArrowDownLeft, ArrowUpRight, FolderOpen, History, RotateCcw, Search } from "lucide-react";
import { api, subscribe, TransferRecord } from "../api";
import { formatBytes, formatClock } from "../format";
import ActiveTransferList from "../components/ActiveTransferList";
import { Button, EmptyState, ErrorNote, GroupLabel, IconButton, IconTile, PageHeader, stagger } from "../components/ui";
import { useActiveTransferIds } from "../useActiveTransfers";

/** File types Windows runs when opened */
const RUNNABLE = /\.(exe|msi|bat|cmd|com|scr|ps1|vbs|vbe|js|jse|wsf|wsh|hta|lnk|reg|cpl|jar)$/i;

/** Group by calendar day: Today, Yesterday, then the date */
function groupByDate(records: TransferRecord[]): [string, TransferRecord[]][] {
  const groups = new Map<string, TransferRecord[]>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = 86_400_000;
  for (const r of records) {
    const date = new Date(r.created_at * 1000);
    const start = new Date(date).setHours(0, 0, 0, 0);
    const label =
      start === today.getTime()
        ? "Today"
        : start === today.getTime() - day
          ? "Yesterday"
          : date.toLocaleDateString(undefined, {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
            });
    groups.set(label, [...(groups.get(label) ?? []), r]);
  }
  return [...groups.entries()];
}

export default function HistoryPage() {
  const [records, setRecords] = useState<TransferRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const activeIds = useActiveTransferIds();

  const openFile = async (r: TransferRecord, reveal: boolean) => {
    try {
      if (reveal) return await api.revealTransferFile(r.id);
      // Opening a program runs it: check first when it came from another device
      if (
        r.direction === "received" &&
        RUNNABLE.test(r.file_name) &&
        !(await ask(`"${r.file_name}" is a program. Opening it will run it on this computer.`, {
          title: "Run this file?",
          kind: "warning",
          okLabel: "Run",
          cancelLabel: "Cancel",
        }))
      ) {
        return;
      }
      await api.openTransferFile(r.id);
    } catch (e) {
      setError(String(e));
    }
  };

  const refresh = useCallback(async () => {
    try {
      setRecords(await api.listTransfers());
      setError(null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const stops = [subscribe("transfer:finished", refresh), subscribe("transfer:started", refresh)];
    return () => stops.forEach((stop) => stop());
  }, [refresh]);

  const retry = async (r: TransferRecord) => {
    if (!r.path) return;
    setRetrying(r.id);
    try {
      await api.sendFile(r.device_id, r.path);
    } catch (e) {
      setError(String(e));
    } finally {
      setRetrying(null);
      refresh();
    }
  };

  const q = query.trim().toLowerCase();
  const visible = records.filter(
    (r) =>
      !activeIds.has(r.id) &&
      (q === "" || r.file_name.toLowerCase().includes(q) || r.device_name.toLowerCase().includes(q)),
  );
  let row = 0;

  return (
    <div>
      <PageHeader
        title="History"
        description="Everything sent and received on this computer."
        actions={
          records.length > 0 && (
            <div className="relative w-64">
              <Search
                size={15}
                strokeWidth={2}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search files or devices"
                aria-label="Search history"
                className="h-9 w-full rounded-[10px] bg-white/[0.04] pl-9 pr-3 text-[13.5px] text-slate-100 ring-1 ring-inset ring-white/[0.08] transition-shadow duration-150 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-tovi-blue/70"
              />
            </div>
          )
        }
      />
      {error && <ErrorNote>{error}</ErrorNote>}

      <ActiveTransferList variant="card" />

      {loading ? null : visible.length === 0 ? (
        <EmptyState
          icon={q !== "" ? Search : History}
          title={q !== "" ? "No matches" : activeIds.size > 0 ? "Nothing finished yet" : "No transfers yet"}
          description={
            q !== ""
              ? `Nothing in your history matches "${query.trim()}".`
              : "Files you send and receive will be listed here."
          }
        />
      ) : (
        groupByDate(visible).map(([label, items]) => (
          <section key={label} className="mb-8">
            <GroupLabel>{label}</GroupLabel>
            <ul className="panel divide-y divide-white/[0.05] overflow-hidden">
              {items.map((r) => {
                const sent = r.direction === "sent";
                return (
                  <li
                    key={r.id}
                    style={stagger(row++)}
                    className="enter flex items-center gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-white/[0.025]"
                  >
                    <IconTile
                      icon={sent ? ArrowUpRight : ArrowDownLeft}
                      size={34}
                      tone={r.status === "failed" ? "red" : r.status === "in_progress" ? "amber" : "neutral"}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="selectable flex items-center gap-2 font-medium text-slate-100">
                        <span className="truncate">{r.file_name}</span>
                        {/* Only the unusual states are marked; completed is the norm */}
                        {r.status === "failed" && (
                          <span className="shrink-0 rounded-md bg-red-500/10 px-1.5 py-px text-[11.5px] font-medium text-red-300 ring-1 ring-inset ring-red-400/20">
                            Failed
                          </span>
                        )}
                        {r.status === "in_progress" && (
                          <span className="shrink-0 rounded-md bg-amber-500/10 px-1.5 py-px text-[11.5px] font-medium text-amber-300 ring-1 ring-inset ring-amber-400/20">
                            Unfinished
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 truncate text-[13px] tabular-nums text-slate-500">
                        {sent ? "To" : "From"} {r.device_name} · {formatBytes(r.file_size)} · {formatClock(r.created_at)}
                      </p>
                      {r.status === "failed" && r.error && (
                        <p className="selectable mt-0.5 truncate text-[12.5px] text-red-300/80" title={r.error}>
                          {r.error}
                        </p>
                      )}
                    </div>
                    {r.status === "completed" && r.path && (
                      <div className="flex shrink-0 items-center gap-1">
                        <IconButton icon={FolderOpen} label="Show in folder" onClick={() => openFile(r, true)} />
                        <Button size="sm" onClick={() => openFile(r, false)}>
                          Open
                        </Button>
                      </div>
                    )}
                    {sent && r.status !== "completed" && r.path && (
                      <Button
                        size="sm"
                        variant="primary"
                        icon={RotateCcw}
                        onClick={() => retry(r)}
                        disabled={retrying !== null}
                      >
                        {retrying === r.id ? "Sending…" : r.status === "failed" ? "Retry" : "Resume"}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
