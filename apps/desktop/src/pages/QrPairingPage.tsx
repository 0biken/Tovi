import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Link2, RotateCcw } from "lucide-react";
import { api, QrPayload } from "../api";
import { Button, PageHeader } from "../components/ui";

const STEPS = [
  "Open TOVI on your phone",
  "Tap Pair device and point the camera here",
  "Allow the request when it appears",
];

export default function QrPairingPage() {
  const [qr, setQr] = useState<QrPayload | null>(null);
  const [lifetime, setLifetime] = useState(60);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [qrError, setQrError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [code, setCode] = useState("");
  const [pairing, setPairing] = useState(false);
  const [pairError, setPairError] = useState<string | null>(null);
  const navigate = useNavigate();

  const generate = useCallback(async () => {
    try {
      const payload = await api.generateQr();
      const left = Math.max(0, payload.expires_at - Math.floor(Date.now() / 1000));
      setQr(payload);
      setQrError(null);
      setCopied(false);
      setSecondsLeft(left);
      setLifetime(Math.max(left, 1));
    } catch (e) {
      setQr(null);
      setQrError(String(e));
    }
  }, []);

  useEffect(() => {
    generate();
  }, [generate]);

  // Count down; a fresh code replaces the old one when it runs out
  useEffect(() => {
    if (!qr) return;
    const tick = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          generate();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [qr, generate]);

  const copy = async () => {
    if (!qr) return;
    await navigator.clipboard.writeText(qr.payload);
    setCopied(true);
  };

  const pairWithCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPairing(true);
    setPairError(null);
    try {
      const device = await api.pairWithCode(code.trim());
      navigate(`/send/${device.id}`);
    } catch (err) {
      setPairError(String(err));
    } finally {
      setPairing(false);
    }
  };

  const R = 7;
  const C = 2 * Math.PI * R;

  return (
    <div>
      <PageHeader title="Pair a device" description="Pair once, and the two devices trust each other from then on." />

      <section className="panel enter flex flex-col items-center gap-10 p-8 md:flex-row md:items-center" style={{ "--i": 1 } as React.CSSProperties}>
        {/* The code itself, on white so any phone camera reads it */}
        <div className="relative shrink-0">
          <span
            className="absolute -inset-8 rounded-full bg-[radial-gradient(closest-side,rgba(59,130,246,0.22),transparent)]"
            aria-hidden="true"
          />
          <div className="relative rounded-[22px] bg-white p-4 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.7)]">
            {qr ? (
              // Remounts per code, so a new code fades in instead of snapping
              <div key={qr.payload} className="swap-in">
                <QRCodeSVG value={qr.payload} size={184} bgColor="#ffffff" fgColor="#0A0E17" />
              </div>
            ) : (
              <div className="flex h-[184px] w-[184px] items-center justify-center p-3 text-center text-[13px] text-slate-500">
                {qrError ?? "Generating…"}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-[19px] font-semibold tracking-[-0.01em] text-white">Scan with your phone</h2>
          <ol className="mt-5 space-y-3.5">
            {STEPS.map((step, i) => (
              <li key={step} className="flex items-center gap-3 text-[14px] text-slate-300">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[12px] font-semibold tabular-nums text-slate-400 ring-1 ring-inset ring-white/[0.08]">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            {qr && (
              <>
                {/* The code renews itself, so the countdown stays calm: a quiet ring, no red */}
                <span className="flex items-center gap-2 text-[13px] tabular-nums text-slate-500">
                  <svg width="18" height="18" viewBox="0 0 18 18" className="-rotate-90" aria-hidden="true">
                    <circle cx="9" cy="9" r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
                    <circle
                      cx="9"
                      cy="9"
                      r={R}
                      fill="none"
                      stroke="#60A5FA"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray={C}
                      strokeDashoffset={C * (1 - secondsLeft / lifetime)}
                      className="transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
                    />
                  </svg>
                  New code in {secondsLeft}s
                </span>
                <Button size="sm" icon={copied ? Check : Copy} onClick={copy}>
                  {copied ? "Copied" : "Copy code"}
                </Button>
              </>
            )}
            {qrError && (
              <Button size="sm" icon={RotateCcw} onClick={generate}>
                Try again
              </Button>
            )}
          </div>
        </div>
      </section>

      <form
        onSubmit={pairWithCode}
        className="panel enter mt-4 p-6"
        style={{ "--i": 2 } as React.CSSProperties}
      >
        <label htmlFor="pair-code" className="block text-[14.5px] font-medium text-white">
          Pairing with another computer?
        </label>
        <p className="mt-1 text-[13.5px] text-slate-500">
          Click Copy code on the other computer, then paste it here.
        </p>
        <div className="mt-4 flex gap-2.5">
          <div className="relative min-w-0 flex-1">
            <Link2
              size={16}
              strokeWidth={2}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              id="pair-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="tovi://pair/…"
              spellCheck={false}
              className="h-11 w-full rounded-xl bg-black/30 pl-10 pr-3 font-mono text-[13px] text-slate-100 ring-1 ring-inset ring-white/[0.08] transition-shadow duration-150 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-tovi-blue/70"
            />
          </div>
          <Button type="submit" variant="primary" size="lg" disabled={pairing || !code.trim()}>
            {pairing ? "Pairing…" : "Pair"}
          </Button>
        </div>
        {pairing && <p className="mt-3 text-[13px] text-slate-400">Waiting for the other device to allow it…</p>}
        {pairError && <p className="selectable mt-3 text-[13px] text-red-300">{pairError}</p>}
      </form>
    </div>
  );
}
