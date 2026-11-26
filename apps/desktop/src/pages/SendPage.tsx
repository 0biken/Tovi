import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { open } from "@tauri-apps/plugin-dialog";
import { ArrowLeft, Check, CircleCheck, CircleX, FileUp, RotateCcw } from "lucide-react";
import { api, Device, subscribe } from "../api";
import TransferProgress from "../components/TransferProgress";
import PlatformIcon, { platformName } from "../components/PlatformIcon";
import { Button, ErrorNote, IconTile } from "../components/ui";

type State = "idle" | "drag-over" | "transferring" | "done" | "error";

const RING = 2 * Math.PI * 70;

export default function SendPage() {
  const { deviceId } = useParams<{ deviceId: string }>();
  const navigate = useNavigate();
  const [device, setDevice] = useState<Device | null>(null);
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState<string | null>(null);

  // Progress of the file being sent now
  const [fileName, setFileName] = useState("");
  const [queue, setQueue] = useState({ index: 0, count: 0 });
  const [progress, setProgress] = useState({ done: 0, total: 0, speed: 0 });
  const [reconnecting, setReconnecting] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  /** The transfer this page is showing, learned from `transfer:started` */
  const currentTransfer = useRef<string | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    api
      .listDevices()
      .then((all) => setDevice(all.find((d) => d.id === deviceId) ?? null))
      .catch((e) => setError(String(e)));
  }, [deviceId]);

  // Follow this page's transfer through the backend's events
  useEffect(() => {
    const stops = [
      subscribe("transfer:started", (e) => {
        if (busy.current && e.direction === "sent" && e.device_id === deviceId) {
          currentTransfer.current = e.transfer_id;
        }
      }),
      subscribe("transfer:progress", (e) => {
        if (e.transfer_id !== currentTransfer.current) return;
        setReconnecting(false);
        setProgress({ done: e.done, total: e.total, speed: e.bytes_per_sec });
      }),
      subscribe("transfer:reconnecting", (e) => {
        if (e.transfer_id === currentTransfer.current) setReconnecting(true);
      }),
    ];
    return () => stops.forEach((stop) => stop());
  }, [deviceId]);

  const sendFiles = useCallback(
    async (paths: string[]) => {
      if (!deviceId || paths.length === 0 || busy.current) return;
      busy.current = true;
      setState("transferring");
      setError(null);
      setSent([]);
      try {
        for (const [index, path] of paths.entries()) {
          const name = path.split(/[\\/]/).pop() ?? path;
          currentTransfer.current = null;
          setFileName(name);
          setQueue({ index: index + 1, count: paths.length });
          setProgress({ done: 0, total: 0, speed: 0 });
          setReconnecting(false);
          await api.sendFile(deviceId, path);
          setSent((s) => [...s, name]);
        }
        setState("done");
      } catch (e) {
        setError(String(e));
        setState("error");
      } finally {
        busy.current = false;
      }
    },
    [deviceId],
  );

  // Drag and drop: Tauri gives real file paths through the webview event
  useEffect(() => {
    let unlisten: (() => void) | null = null;
    let cancelled = false;
    getCurrentWebview()
      .onDragDropEvent((event) => {
        if (busy.current) return;
        const payload = event.payload;
        if (payload.type === "enter" || payload.type === "over") setState("drag-over");
        else if (payload.type === "leave") setState((s) => (s === "drag-over" ? "idle" : s));
        else if (payload.type === "drop") sendFiles(payload.paths);
      })
      .then((fn) => {
        if (cancelled) fn();
        else unlisten = fn;
      });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [sendFiles]);

  const browse = async () => {
    const selected = await open({ multiple: true, directory: false });
    if (selected) sendFiles(Array.isArray(selected) ? selected : [selected]);
  };

  const percent = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  const dragging = state === "drag-over";

  if (!device && !error) return null;
  if (!device) {
    return (
      <div className="enter flex flex-col items-start gap-4">
        <ErrorNote>This device is no longer paired.</ErrorNote>
        <Button icon={ArrowLeft} onClick={() => navigate("/")}>
          Back to devices
        </Button>
      </div>
    );
  }

  return (
    // Fills the window below main's padding (pt-10 + pb-12), so the drop zone takes the rest
    <div className="flex min-h-[calc(100vh-5.5rem)] flex-col">
      <div className="enter mb-8 flex items-center gap-4">
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate("/")} className="-ml-3">
          Devices
        </Button>
      </div>

      <div className="enter mb-8 flex items-center gap-4">
        <PlatformIcon platform={device.platform} size={52} />
        <div className="min-w-0">
          <p className="text-[13px] text-slate-500">Send to · {platformName(device.platform)}</p>
          <h1 className="truncate text-[28px] font-semibold leading-tight tracking-[-0.02em] text-white">
            {device.name}
          </h1>
        </div>
      </div>

      {/* Each state remounts with a short blur-in, so swaps read as one change */}
      <div key={state === "drag-over" ? "idle" : state} className="swap-in flex flex-1 flex-col">
        {(state === "idle" || dragging) && (
          <button
            onClick={browse}
            className={`group relative flex min-h-[300px] flex-1 flex-col items-center justify-center gap-5 rounded-[24px] text-center transition-[transform,background-color] duration-200 ease-out-strong active:scale-[0.995] motion-reduce:transition-colors ${
              dragging ? "scale-[1.01] bg-blue-500/[0.07]" : "bg-white/[0.02] hover:bg-white/[0.035]"
            }`}
          >
            {/* Dashed outline drawn in SVG so it can march while files hover */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
              <rect
                x="0.75"
                y="0.75"
                style={{ width: "calc(100% - 1.5px)", height: "calc(100% - 1.5px)" }}
                rx="23.25"
                fill="none"
                strokeWidth="1.5"
                strokeDasharray="8 6"
                className={`transition-[stroke] duration-200 ${
                  dragging ? "marching stroke-blue-400" : "stroke-white/[0.14] group-hover:stroke-white/[0.24]"
                }`}
              />
            </svg>
            <span className="absolute inset-x-16 top-0 h-40 bg-[radial-gradient(closest-side,rgba(59,130,246,0.14),transparent)]" />
            <span
              className={`transition-transform duration-300 ease-out-strong ${dragging ? "-translate-y-1 scale-110" : ""}`}
            >
              <IconTile icon={FileUp} size={60} tone="blue" />
            </span>
            <span>
              <span className="block text-[18px] font-medium text-white">
                {dragging ? "Release to send" : "Drop files here"}
              </span>
              <span className="mt-1 block text-[14px] text-slate-500">
                {dragging ? `They go straight to ${device.name}` : "or click to choose from your computer"}
              </span>
            </span>
          </button>
        )}

        {state === "transferring" && (
          <div className="panel flex flex-1 flex-col items-center justify-center gap-7 px-10 py-12">
            <div className="relative h-40 w-40">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
                <defs>
                  <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#60A5FA" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
                <circle cx="80" cy="80" r="70" stroke="rgba(255,255,255,0.06)" strokeWidth="8" fill="none" />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke={reconnecting ? "#FBBF24" : "url(#ring)"}
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={RING}
                  strokeDashoffset={RING * (1 - percent / 100)}
                  strokeLinecap="round"
                  className="transition-[stroke-dashoffset] duration-200 ease-linear motion-reduce:transition-none"
                />
              </svg>
              <p
                className="absolute inset-0 flex items-center justify-center text-[34px] font-semibold tabular-nums tracking-[-0.02em] text-white"
                aria-live="polite"
              >
                {percent}
                <span className="ml-0.5 text-[18px] font-medium text-slate-500">%</span>
              </p>
            </div>
            <div className="w-full max-w-md text-center">
              <p className="selectable truncate text-[15px] font-medium text-white">{fileName}</p>
              <p className="mt-1 text-[13px] text-slate-500">
                {queue.count > 1 ? `File ${queue.index} of ${queue.count}` : "Sending"}
              </p>
              <div className="mt-5 text-left">
                <TransferProgress
                  done={progress.done}
                  total={progress.total}
                  speed={progress.speed}
                  reconnecting={reconnecting}
                />
              </div>
            </div>
          </div>
        )}

        {state === "done" && (
          <div className="panel flex flex-1 flex-col items-center justify-center gap-2 px-10 py-12 text-center">
            <div className="mb-4">
              <IconTile icon={CircleCheck} size={64} tone="green" />
            </div>
            <p className="text-[22px] font-semibold tracking-[-0.01em] text-white">
              {sent.length === 1 ? "File delivered" : `${sent.length} files delivered`}
            </p>
            <p className="flex items-center gap-1.5 text-[14px] text-slate-400">
              <Check size={15} strokeWidth={2.25} className="text-emerald-400" aria-hidden="true" />
              Verified by {device.name}
            </p>
            <div className="mt-6 flex gap-2.5">
              <Button onClick={() => navigate("/")}>Done</Button>
              <Button variant="primary" icon={FileUp} onClick={() => setState("idle")}>
                Send more
              </Button>
            </div>
          </div>
        )}

        {state === "error" && (
          <div className="panel flex flex-1 flex-col items-center justify-center gap-2 px-10 py-12 text-center">
            <div className="mb-4">
              <IconTile icon={CircleX} size={64} tone="red" />
            </div>
            <p className="text-[22px] font-semibold tracking-[-0.01em] text-white">Transfer failed</p>
            <p className="selectable max-w-md text-[14px] text-slate-400">{error}</p>
            {sent.length > 0 && (
              <p className="selectable max-w-md text-[13px] text-slate-500">
                Delivered before the failure: {sent.join(", ")}
              </p>
            )}
            <div className="mt-6">
              <Button variant="primary" icon={RotateCcw} onClick={() => setState("idle")}>
                Try again
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
