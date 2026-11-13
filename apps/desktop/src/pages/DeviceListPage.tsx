import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Plus, QrCode, Radar, Trash2 } from "lucide-react";
import { api, Device, subscribe } from "../api";
import { timeAgo } from "../format";
import PlatformIcon, { platformName } from "../components/PlatformIcon";
import { Button, EmptyState, ErrorNote, PageHeader, stagger } from "../components/ui";

export default function DeviceListPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Device whose Forget button was clicked once and awaits confirmation */
  const [confirming, setConfirming] = useState<string | null>(null);
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    try {
      setDevices(await api.listDevices());
      setError(null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    return subscribe("devices:changed", refresh);
  }, [refresh]);

  const forget = async (device: Device) => {
    if (confirming !== device.id) {
      setConfirming(device.id);
      return;
    }
    setConfirming(null);
    try {
      await api.forgetDevice(device.id);
    } catch (e) {
      setError(String(e));
    }
  };

  return (
    <div>
      <PageHeader
        title="Devices"
        description="Paired devices on your network. Send to any of them in one click."
        actions={
          devices.length > 0 && (
            <Button icon={Plus} onClick={() => navigate("/pair")}>
              Pair a device
            </Button>
          )
        }
      />

      {error && <ErrorNote>{error}</ErrorNote>}

      {/* Nothing until the list arrives: local IPC answers faster than a loading line could be read */}
      {loading ? null : devices.length === 0 ? (
        <EmptyState
          icon={Radar}
          title="No paired devices yet"
          description="Pair once with a QR code. After that, sending is a single click."
          action={
            <Button variant="primary" size="lg" icon={QrCode} onClick={() => navigate("/pair")}>
              Pair a device
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {devices.map((device, i) => {
            const armed = confirming === device.id;
            return (
              <li
                key={device.id}
                style={stagger(i)}
                className="panel enter group flex flex-col gap-5 p-5 transition-[box-shadow,background-color] duration-200 hover:bg-white/[0.04] hover:ring-white/[0.11]"
              >
                <div className="flex items-start gap-4">
                  <PlatformIcon platform={device.platform} size={44} />
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="truncate text-[15.5px] font-medium text-white">{device.name}</p>
                    <p className="mt-0.5 truncate text-[13px] text-slate-500">
                      {platformName(device.platform)}
                      {device.last_seen ? ` · seen ${timeAgo(device.last_seen)}` : " · not seen yet"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {device.address ? (
                    <span className="selectable min-w-0 flex-1 truncate font-mono text-[12px] text-slate-500">
                      {device.address}
                    </span>
                  ) : (
                    <span className="flex-1" />
                  )}
                  {/* Two-step forget with a fixed width, so arming it doesn't shift the row */}
                  <Button
                    size="sm"
                    variant={armed ? "danger" : "ghost"}
                    icon={Trash2}
                    onClick={() => forget(device)}
                    onBlur={() => setConfirming(null)}
                    className="w-[96px]"
                    aria-label={armed ? `Confirm forgetting ${device.name}` : `Forget ${device.name}`}
                  >
                    {armed ? "Confirm" : "Forget"}
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    icon={ArrowUpRight}
                    onClick={() => navigate(`/send/${device.id}`)}
                  >
                    Send
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
