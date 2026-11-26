import { Laptop, Monitor, MonitorSmartphone, Smartphone, Terminal, type LucideIcon } from "lucide-react";
import { IconTile } from "./ui";

const ICONS: Record<string, LucideIcon> = {
  macos: Laptop,
  windows: Monitor,
  linux: Terminal,
  android: Smartphone,
  ios: Smartphone,
};

const NAMES: Record<string, string> = {
  macos: "macOS",
  windows: "Windows",
  linux: "Linux",
  android: "Android",
  ios: "iOS",
};

export function platformName(platform: string) {
  return NAMES[platform] ?? platform;
}

/** A device's platform as an icon on a lit tile; `size` is the tile edge in px */
export default function PlatformIcon({ platform, size = 40 }: { platform: string; size?: number }) {
  return <IconTile icon={ICONS[platform] ?? MonitorSmartphone} size={size} />;
}
