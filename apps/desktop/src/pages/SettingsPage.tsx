import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { Check, Copy, FolderOpen } from "lucide-react";
import { api } from "../api";
import { shortId } from "../format";
import { Button, ErrorNote, GroupLabel, PageHeader, Switch, stagger } from "../components/ui";

export default function SettingsPage() {
  const [me, setMe] = useState<{ device_id: string; device_name: string } | null>(null);
  const [folder, setFolder] = useState("");
  const [autoAccept, setAutoAccept] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([api.getLocalId(), api.getReceiveFolder(), api.getAutoAccept()])
      .then(([id, receive, auto]) => {
        setMe(id);
        setFolder(receive.path);
        setAutoAccept(auto);
      })
      .catch((e) => setError(String(e)));
  }, []);

  const chooseFolder = async () => {
    const selected = await open({ directory: true, defaultPath: folder || undefined });
    if (typeof selected !== "string") return;
    try {
      await api.setReceiveFolder(selected);
      setFolder((await api.getReceiveFolder()).path);
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  };

  const toggleAutoAccept = async () => {
    const next = !autoAccept;
    try {
      await api.setAutoAccept(next);
      setAutoAccept(next);
    } catch (e) {
      setError(String(e));
    }
  };

  const copyId = async () => {
    if (!me) return;
    await navigator.clipboard.writeText(me.device_id);
    setCopied(true);
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" description="How this computer receives files and shows up to others." />
      {error && <ErrorNote>{error}</ErrorNote>}

      <section className="enter mb-8" style={stagger(1)}>
        <GroupLabel>Receiving</GroupLabel>
        <div className="panel divide-y divide-white/[0.05]">
          <div className="p-5">
            <h3 className="text-[14.5px] font-medium text-white">Receive folder</h3>
            <p className="mt-1 text-[13.5px] text-slate-500">Files from other devices are saved here.</p>
            <div className="mt-4 flex items-center gap-2.5">
              <code className="selectable min-w-0 flex-1 truncate rounded-[10px] bg-black/30 px-3.5 py-2 font-mono text-[12.5px] leading-5 text-slate-300 ring-1 ring-inset ring-white/[0.06]">
                {folder || "…"}
              </code>
              <Button icon={FolderOpen} onClick={chooseFolder}>
                Change
              </Button>
            </div>
          </div>
          <div className="flex items-start justify-between gap-8 p-5">
            <div>
              <h3 id="auto-accept-label" className="text-[14.5px] font-medium text-white">
                Accept files from paired devices automatically
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-slate-500">
                When off, you'll be asked before each file is saved. New devices always need your approval to pair.
              </p>
            </div>
            <Switch checked={autoAccept} onChange={toggleAutoAccept} labelledBy="auto-accept-label" />
          </div>
        </div>
      </section>

      <section className="enter" style={stagger(2)}>
        <GroupLabel>This device</GroupLabel>
        <div className="panel divide-y divide-white/[0.05]">
          <div className="flex items-center justify-between gap-6 p-5">
            <span className="text-[13.5px] text-slate-500">Name</span>
            <span className="selectable truncate text-[14px] font-medium text-white">{me?.device_name ?? "…"}</span>
          </div>
          <div className="flex items-center justify-between gap-6 p-5">
            <span className="text-[13.5px] text-slate-500">Device ID</span>
            <span className="flex min-w-0 items-center gap-3">
              <code className="selectable truncate font-mono text-[12.5px] text-slate-300" title={me?.device_id}>
                {me ? `${shortId(me.device_id)}…${me.device_id.slice(-4)}` : "…"}
              </code>
              <Button size="sm" icon={copied ? Check : Copy} onClick={copyId} disabled={!me}>
                {copied ? "Copied" : "Copy"}
              </Button>
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
