import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, FileDown, X } from "lucide-react";
import { api, subscribe } from "../api";
import { formatBytes, shortId } from "../format";
import PlatformIcon, { platformName } from "./PlatformIcon";
import { Button, IconTile } from "./ui";

/** How long the core waits for an answer before declining (tovi-core `APPROVAL_TIMEOUT`) */
const REQUEST_TIMEOUT_MS = 60_000;

/** Something waiting for the user's yes / no; `arrivedAt` drives its countdown */
type Request =
  | {
      kind: "pairing";
      requestId: number;
      arrivedAt: number;
      deviceId: string;
      deviceName: string;
      platform: string;
    }
  | {
      kind: "file";
      requestId: number;
      arrivedAt: number;
      deviceName: string;
      fileName: string;
      fileSize: number;
    };

interface ToastData {
  id: number;
  text: string;
  tone: "ok" | "error";
}

let nextToast = 1;

/**
 * App-wide prompts (pairing requests, incoming files when auto-accept is off)
 * and short notifications. Lives in the layout so it shows on every screen.
 */
export default function Prompts() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const dialogRef = useRef<HTMLDivElement>(null);
  /** Where focus was before the first request opened the dialog; restored when it closes */
  const returnFocus = useRef<HTMLElement | null>(null);
  const rememberFocus = () => {
    if (!dialogRef.current) returnFocus.current = document.activeElement as HTMLElement | null;
  };

  const toast = (text: string, tone: ToastData["tone"] = "ok") =>
    setToasts((t) => [...t, { id: nextToast++, text, tone }]);
  const removeToast = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));
  const dismiss = (requestId: number) =>
    setRequests((r) => r.filter((x) => x.requestId !== requestId));

  useEffect(() => {
    const stops = [
      subscribe("pairing:request", (e) => {
        rememberFocus();
        setRequests((r) => [
          ...r,
          {
            kind: "pairing",
            requestId: e.request_id,
            arrivedAt: Date.now(),
            deviceId: e.device_id,
            deviceName: e.device_name,
            platform: e.platform,
          },
        ]);
      }),
      subscribe("transfer:incoming", (e) => {
        rememberFocus();
        setRequests((r) => [
          ...r,
          {
            kind: "file",
            requestId: e.request_id,
            arrivedAt: Date.now(),
            deviceName: e.device_name,
            fileName: e.file_name,
            fileSize: e.file_size,
          },
        ]);
      }),
      subscribe("request:expired", (e) => {
        dismiss(e.request_id);
        toast("No answer in time, so the request was declined.", "error");
      }),
      subscribe("pairing:done", (e) => toast(`Paired with ${e.device_name}`)),
      subscribe("transfer:finished", (e) => {
        if (e.direction !== "received") return;
        if (e.status === "completed") {
          toast(`Saved ${e.file_name} from ${e.device_name}`);
        } else if (e.status === "interrupted") {
          toast(`Receiving ${e.file_name} from ${e.device_name} was interrupted. It will pick up where it left off when sent again.`, "error");
        } else {
          toast(`Couldn't receive ${e.file_name}. ${e.error ?? "Something went wrong. Try again."}`, "error");
        }
      }),
    ];
    return () => stops.forEach((stop) => stop());
  }, []);

  const answer = async (request: Request, allow: boolean) => {
    dismiss(request.requestId);
    const accepted = await api.respond(request.requestId, allow);
    if (!accepted) toast("That request had already expired.", "error");
  };

  const current = requests[0];
  const open = current !== undefined;
  const [now, setNow] = useState(Date.now());

  // Tick the countdown only while a request is showing
  useEffect(() => {
    if (!open) return;
    setNow(Date.now());
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, [open]);

  // Give focus back to wherever it was once the last request is answered
  useEffect(() => {
    if (open) return;
    returnFocus.current?.focus?.();
    returnFocus.current = null;
  }, [open]);

  /** Keep Tab inside the dialog while it is modal */
  const trapFocus = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const items = [...dialogRef.current.querySelectorAll<HTMLElement>("button:not(:disabled), [href], input, [tabindex]:not([tabindex='-1'])")];
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  const secondsLeft = current ? Math.max(0, Math.ceil((current.arrivedAt + REQUEST_TIMEOUT_MS - now) / 1000)) : 0;

  return (
    <>
      {current && (
        <div className="overlay-in fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-6 backdrop-blur-[6px]">
          <div
            // A new request remounts the dialog, so it animates in and autoFocus applies again
            key={current.requestId}
            ref={dialogRef}
            onKeyDown={trapFocus}
            role="dialog"
            aria-modal="true"
            aria-labelledby="prompt-title"
            className="dialog-in w-full max-w-[380px] rounded-[22px] bg-[#0E1420]/95 p-6 shadow-float"
          >
            {current.kind === "pairing" ? (
              <>
                <PlatformIcon platform={current.platform} size={48} />
                <h2 id="prompt-title" className="mt-5 text-[19px] font-semibold tracking-[-0.01em] text-white">
                  {current.deviceName} wants to pair
                </h2>
                <p className="mt-2 text-[14px] leading-relaxed text-slate-400">
                  Only allow devices you recognise. Once paired, it can send you files.
                </p>
                <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-xl bg-white/[0.035] px-4 py-3 text-[13px] ring-1 ring-inset ring-white/[0.06]">
                  <dt className="text-slate-500">Platform</dt>
                  <dd className="text-slate-200">{platformName(current.platform)}</dd>
                  <dt className="text-slate-500">Device ID</dt>
                  <dd className="selectable font-mono text-[12.5px] text-slate-200">{shortId(current.deviceId)}</dd>
                </dl>
              </>
            ) : (
              <>
                <IconTile icon={FileDown} size={48} tone="blue" />
                <h2 id="prompt-title" className="mt-5 text-[19px] font-semibold tracking-[-0.01em] text-white">
                  {current.deviceName} wants to send a file
                </h2>
                <div className="mt-5 rounded-xl bg-white/[0.035] px-4 py-3 ring-1 ring-inset ring-white/[0.06]">
                  <p className="selectable truncate text-[14px] font-medium text-slate-100">{current.fileName}</p>
                  <p className="mt-0.5 text-[13px] tabular-nums text-slate-500">{formatBytes(current.fileSize)}</p>
                </div>
              </>
            )}
            {/* Pairing focuses Cancel, so a stray Enter never pairs an unknown device */}
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <Button size="lg" autoFocus={current.kind === "pairing"} onClick={() => answer(current, false)}>
                {current.kind === "pairing" ? "Cancel" : "Decline"}
              </Button>
              <Button
                size="lg"
                variant="primary"
                autoFocus={current.kind === "file"}
                onClick={() => answer(current, true)}
              >
                {current.kind === "pairing" ? "Allow" : "Accept"}
              </Button>
            </div>
            {/* A calm countdown, so the dialog never vanishes unexplained */}
            <p className="mt-4 text-center text-[12.5px] tabular-nums text-slate-500">
              Declined automatically in {secondsLeft}s
              {requests.length > 1 ? ` · ${requests.length - 1} more waiting` : ""}
            </p>
          </div>
        </div>
      )}

      <div className="fixed bottom-5 right-5 z-50 flex w-[340px] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <Toast key={t.id} toast={t} onGone={() => removeToast(t.id)} />
        ))}
      </div>
    </>
  );
}

/** One toast: stays longer for errors, pauses while hovered, click to dismiss, animates out */
function Toast({ toast, onGone }: { toast: ToastData; onGone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const remaining = useRef(toast.tone === "error" ? 8000 : 5000);
  const started = useRef(0);
  const timer = useRef<number>();

  const start = () => {
    started.current = Date.now();
    timer.current = window.setTimeout(() => setLeaving(true), remaining.current);
  };
  const pause = () => {
    window.clearTimeout(timer.current);
    remaining.current -= Date.now() - started.current;
  };

  useEffect(() => {
    start();
    // Hidden window: hold the timer so a toast isn't missed
    const onVisibility = () => (document.hidden ? pause() : start());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    // Runs once per toast
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ok = toast.tone === "ok";
  return (
    <div
      role={ok ? "status" : "alert"}
      onMouseEnter={pause}
      onMouseLeave={start}
      onAnimationEnd={() => leaving && onGone()}
      className={`${leaving ? "toast-out" : "toast-in"} group flex items-start gap-3 rounded-2xl bg-[#0E1420]/95 py-3 pl-4 pr-2 text-[13.5px] shadow-float backdrop-blur-md`}
    >
      {ok ? (
        <CircleCheck size={18} strokeWidth={2} className="mt-px shrink-0 text-emerald-400" aria-hidden="true" />
      ) : (
        <CircleAlert size={18} strokeWidth={2} className="mt-px shrink-0 text-red-400" aria-hidden="true" />
      )}
      <p className="selectable min-w-0 flex-1 leading-snug text-slate-200">{toast.text}</p>
      <button
        onClick={() => setLeaving(true)}
        aria-label="Dismiss"
        className="pressable -my-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-white/[0.06] hover:text-slate-200"
      >
        <X size={14} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
