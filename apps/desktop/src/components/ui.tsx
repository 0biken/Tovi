import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-tovi-blue text-white shadow-primary hover:bg-tovi-blue-hover",
  secondary:
    "bg-white/[0.05] text-slate-100 ring-1 ring-inset ring-white/[0.09] hover:bg-white/[0.09] hover:ring-white/[0.14]",
  ghost: "text-slate-400 hover:bg-white/[0.06] hover:text-slate-100",
  danger: "bg-red-500 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-red-400",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 rounded-lg px-3 text-[13px]",
  md: "h-9 gap-2 rounded-[10px] px-4 text-[13.5px]",
  lg: "h-11 gap-2 rounded-xl px-5 text-[15px]",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
}

export function Button({ variant = "secondary", size = "md", icon: Icon, className = "", children, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      className={`pressable inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium disabled:pointer-events-none disabled:opacity-45 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {Icon && <Icon size={size === "lg" ? 18 : 16} strokeWidth={2} aria-hidden="true" />}
      {children}
    </button>
  );
}

/** Square icon-only button; `label` is its accessible name and tooltip */
export function IconButton({
  icon: Icon,
  label,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }) {
  return (
    <button
      {...rest}
      title={label}
      aria-label={label}
      className={`pressable inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 ${className}`}
    >
      <Icon size={16} strokeWidth={2} aria-hidden="true" />
    </button>
  );
}

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="enter mb-8 flex items-end justify-between gap-6">
      <div className="min-w-0">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-white">{title}</h1>
        {description && <p className="mt-1.5 text-[14px] text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Small heading above a group of panels or rows */
export function GroupLabel({ children }: { children: ReactNode }) {
  return <h2 className="mb-2.5 px-1 text-[12.5px] font-medium text-slate-500">{children}</h2>;
}

/** Icon on a softly lit tile; `tone` tints it for status */
export function IconTile({
  icon: Icon,
  size = 40,
  tone = "neutral",
}: {
  icon: LucideIcon;
  size?: number;
  tone?: "neutral" | "blue" | "green" | "red" | "amber";
}) {
  const tones = {
    neutral: "from-white/[0.09] to-white/[0.02] text-slate-200 ring-white/[0.08]",
    blue: "from-blue-400/25 to-blue-500/5 text-blue-300 ring-blue-400/20",
    green: "from-emerald-400/25 to-emerald-500/5 text-emerald-300 ring-emerald-400/20",
    red: "from-red-400/25 to-red-500/5 text-red-300 ring-red-400/20",
    amber: "from-amber-400/25 to-amber-500/5 text-amber-300 ring-amber-400/20",
  };
  return (
    <span
      className={`flex shrink-0 items-center justify-center bg-gradient-to-b ring-1 ring-inset ${tones[tone]}`}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.3) }}
      aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.45)} strokeWidth={1.75} />
    </span>
  );
}

/** Centred empty state: icon inside soft concentric rings, a line of copy and an action */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="enter flex flex-col items-center px-6 pb-10 pt-14 text-center">
      <div className="relative mb-7 flex h-40 w-40 items-center justify-center" aria-hidden="true">
        <span className="absolute inset-0 rounded-full bg-[radial-gradient(closest-side,rgba(59,130,246,0.16),transparent)]" />
        <span className="absolute inset-0 rounded-full ring-1 ring-white/[0.04]" />
        <span className="absolute inset-[22px] rounded-full ring-1 ring-white/[0.06]" />
        <span className="absolute inset-[44px] rounded-full ring-1 ring-white/[0.08]" />
        <IconTile icon={icon} size={52} tone="blue" />
      </div>
      <p className="text-[17px] font-medium text-white">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-[14px] text-slate-400">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** Inline error line with room to copy the text */
export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p className="selectable enter mb-6 rounded-xl bg-red-500/[0.08] px-4 py-3 text-[13.5px] text-red-200 ring-1 ring-inset ring-red-400/20">
      {children}
    </p>
  );
}

export function Switch({
  checked,
  onChange,
  labelledBy,
}: {
  checked: boolean;
  onChange: () => void;
  labelledBy: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full ring-1 ring-inset transition-colors duration-200 ${
        checked ? "bg-tovi-blue ring-blue-300/30" : "bg-white/[0.08] ring-white/[0.08]"
      }`}
    >
      {/* Moved with transform, not `left`, so the slide skips layout */}
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.4)] transition-transform duration-200 ease-out-strong motion-reduce:transition-none ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

/** Stagger index for `.enter` */
export const stagger = (i: number) => ({ "--i": i }) as CSSProperties;
