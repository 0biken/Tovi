import { formatBytes, formatDuration, formatSpeed } from "../format";

interface Props {
  done: number;
  total: number;
  speed: number;
  reconnecting?: boolean;
}

/** Progress bar with percent, bytes, live speed and time remaining */
export default function TransferProgress({ done, total, speed, reconnecting }: Props) {
  const percent = total > 0 ? Math.min(100, (done / total) * 100) : 0;
  const eta = speed > 0 && total > done ? (total - done) / speed : null;

  return (
    <div className="w-full">
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
      >
        {/* Full width, slid in from the left and clipped by the track: progress moves on the
            compositor, not through layout, and the rounded end keeps its shape.
            Linear, because progress is constant motion */}
        <div
          className={`h-full w-full rounded-full bg-gradient-to-r transition-transform duration-200 ease-linear motion-reduce:transition-none ${
            reconnecting ? "from-amber-500 to-amber-300" : "from-blue-500 to-sky-400"
          }`}
          style={{ transform: `translateX(${percent - 100}%)` }}
        />
      </div>
      <p className="mt-2 flex justify-between gap-4 text-[12.5px] tabular-nums text-slate-400">
        <span className={reconnecting ? "text-amber-300" : ""}>
          {reconnecting
            ? "Connection lost. Reconnecting…"
            : total > 0
              ? `${Math.round(percent)}% · ${formatBytes(done)} of ${formatBytes(total)}`
              : "Connecting…"}
        </span>
        {!reconnecting && speed > 0 && (
          <span className="text-slate-500">
            {formatSpeed(speed)}
            {eta !== null ? ` · ${formatDuration(eta)} left` : ""}
          </span>
        )}
      </p>
    </div>
  );
}
