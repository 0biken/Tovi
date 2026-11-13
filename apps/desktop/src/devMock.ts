/**
 * Dev-only stand-in for the Tauri backend, so the UI can be designed and reviewed in a
 * plain browser (`pnpm dev`). Never bundled: main.tsx imports it only when
 * `import.meta.env.DEV` is true and the page is not running inside Tauri.
 *
 * URL switches:
 *   ?empty           no devices and no history, to see the empty states
 *   ?prompt=pairing  show a pairing request shortly after load
 *   ?prompt=file     show an incoming-file request
 *   ?toast           show a success and an error toast
 */
import { mockIPC, mockWindows } from "@tauri-apps/api/mocks";
import { emit } from "@tauri-apps/api/event";

const params = new URLSearchParams(location.search);
const empty = params.has("empty");
const now = Math.floor(Date.now() / 1000);
const hour = 3600;

const devices = empty
  ? []
  : [
      { id: "a1b2c3d4".repeat(8), name: "Studio MacBook Pro", platform: "macos", paired_at: now - 40 * 86400, last_seen: now - 120, address: "192.168.1.24:48210" },
      { id: "e5f6a7b8".repeat(8), name: "Pixel 9", platform: "android", paired_at: now - 9 * 86400, last_seen: now - 3 * hour, address: "192.168.1.31:48210" },
      { id: "c9d0e1f2".repeat(8), name: "Office Workstation", platform: "windows", paired_at: now - 2 * 86400, last_seen: now - 26 * hour, address: null },
    ];

const transfers = empty
  ? []
  : [
      { id: "t1", file_name: "Brand guidelines v4.pdf", file_size: 18_400_000, direction: "received", device_id: devices[0]?.id, device_name: "Studio MacBook Pro", status: "completed", created_at: now - 900, finished_at: now - 890, path: "C:/Users/me/Downloads/TOVI/Brand guidelines v4.pdf", error: null },
      { id: "t2", file_name: "IMG_4021.HEIC", file_size: 3_100_000, direction: "received", device_id: devices[1]?.id, device_name: "Pixel 9", status: "completed", created_at: now - 2 * hour, finished_at: now - 2 * hour, path: "C:/Users/me/Downloads/TOVI/IMG_4021.HEIC", error: null },
      { id: "t3", file_name: "launch-film-final.mp4", file_size: 2_400_000_000, direction: "sent", device_id: devices[2]?.id, device_name: "Office Workstation", status: "failed", created_at: now - 3 * hour, finished_at: null, path: "C:/Users/me/Videos/launch-film-final.mp4", error: "The other device declined the file" },
      { id: "t4", file_name: "Q3 numbers.xlsx", file_size: 640_000, direction: "sent", device_id: devices[0]?.id, device_name: "Studio MacBook Pro", status: "completed", created_at: now - 27 * hour, finished_at: now - 27 * hour, path: "C:/Users/me/Documents/Q3 numbers.xlsx", error: null },
      { id: "t5", file_name: "project-archive.zip", file_size: 912_000_000, direction: "sent", device_id: devices[1]?.id, device_name: "Pixel 9", status: "in_progress", created_at: now - 30 * hour, finished_at: null, path: "C:/Users/me/project-archive.zip", error: null },
      { id: "t6", file_name: "contract-signed.pdf", file_size: 220_000, direction: "received", device_id: devices[2]?.id, device_name: "Office Workstation", status: "completed", created_at: now - 4 * 86400, finished_at: now - 4 * 86400, path: "C:/Users/me/Downloads/TOVI/contract-signed.pdf", error: null },
    ];

let autoAccept = true;

/** Plays a transfer through the same events the backend sends, over about four seconds */
async function fakeSend({ deviceId, path }: { deviceId: string; path: string }) {
  const id = crypto.randomUUID();
  const total = 1_840_000_000;
  const file_name = path.split(/[\\/]/).pop();
  await emit("transfer:started", { transfer_id: id, direction: "sent", device_id: deviceId, device_name: "Studio MacBook Pro", file_name, file_size: total });
  for (let step = 1; step <= 20; step++) {
    await new Promise((r) => setTimeout(r, 200));
    await emit("transfer:progress", { transfer_id: id, direction: "sent", done: (total * step) / 20, total, bytes_per_sec: 412_000_000 + step * 3_000_000 });
  }
  await emit("transfer:finished", { transfer_id: id, direction: "sent", status: "completed", file_name, device_name: "Studio MacBook Pro", error: null });
  return { transfer_id: id, size: total };
}

mockWindows("main");
mockIPC(
  async (cmd, args) => {
    switch (cmd) {
      case "get_local_id":
        return { device_id: "f00dfeed".repeat(8), device_name: "Design Desktop" };
      case "list_devices":
        return devices;
      case "list_transfers":
        return transfers;
      case "generate_qr":
        return { payload: `tovi://pair/${crypto.randomUUID().replace(/-/g, "")}`, expires_at: Math.floor(Date.now() / 1000) + 60 };
      case "get_receive_folder":
        return { path: "C:\\Users\\me\\Downloads\\TOVI" };
      case "get_auto_accept":
        return autoAccept;
      case "set_auto_accept":
        autoAccept = !autoAccept;
        return null;
      case "plugin:dialog|open":
        return ["C:\\Users\\me\\Videos\\launch-film-final.mp4"];
      case "send_file":
        return fakeSend(args as { deviceId: string; path: string });
      case "respond":
        return true;
      case "forget_device":
        return true;
      default:
        return null;
    }
  },
  { shouldMockEvents: true },
);

const prompt = params.get("prompt");
setTimeout(() => {
  if (prompt === "pairing") {
    emit("pairing:request", { request_id: 1, device_id: "9a8b7c6d".repeat(8), device_name: "Alex's iPhone", platform: "ios" });
  } else if (prompt === "file") {
    emit("transfer:incoming", { request_id: 2, device_name: "Pixel 9", file_name: "holiday-2026.mp4", file_size: 1_340_000_000 });
  }
  if (params.has("toast")) {
    emit("pairing:done", { device_name: "Pixel 9" });
    emit("transfer:finished", { direction: "received", status: "failed", file_name: "raw-footage.mov", device_name: "Studio MacBook Pro", error: "Not enough space on the disk" });
  }
}, 600);
