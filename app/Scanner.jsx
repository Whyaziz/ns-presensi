"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "./scanner.css";

function ScanIcon({ camera = false }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {camera ? <><path d="M3 8a2 2 0 0 1 2-2h3l1.5-2h5L16 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><circle cx="12" cy="13" r="3.5" /></> : <><path d="M4 9V5a1 1 0 0 1 1-1h4m6 0h4a1 1 0 0 1 1 1v4m0 6v4a1 1 0 0 1-1 1h-4m-6 0H5a1 1 0 0 1-1-1v-4M4 12h16" /></>}
  </svg>;
}

function cameraMessage(error) {
  if (error.name === "NotAllowedError") return "Izinkan akses kamera melalui pengaturan peramban atau masukkan kode peserta.";
  if (error.name === "NotFoundError") return "Kamera tidak ditemukan. Gunakan pemindai atau masukkan kode peserta.";
  if (error.name === "NotReadableError") return "Kamera sedang digunakan. Tutup aplikasi kamera lain lalu coba lagi.";
  return "Kamera belum dapat dibuka. Coba lagi atau masukkan kode peserta.";
}

export default function Scanner() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [camera, setCamera] = useState("off");
  const [cameraError, setCameraError] = useState("");
  const input = useRef(null);
  const video = useRef(null);
  const stream = useRef(null);
  const controls = useRef(null);
  const generation = useRef(0);
  const lock = useRef(false);
  const mounted = useRef(false);

  const releaseCamera = useCallback(() => {
    generation.current++;
    controls.current?.stop();
    controls.current = null;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
  }, []);

  useEffect(() => {
    mounted.current = true;
    input.current?.focus({ preventScroll: true });
    return () => {
      mounted.current = false;
      releaseCamera();
    };
  }, [releaseCamera]);

  const checkIn = useCallback(async (value) => {
    const normalized = value.trim();
    if (!normalized || lock.current) return;
    lock.current = true;
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: normalized }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Kode belum dapat diproses.");
      if (mounted.current) {
        setFeedback({ kind: data.already ? "repeat" : "success", participant: data.participant });
        setCode("");
      }
    } catch (error) {
      if (mounted.current) setFeedback({ kind: "error", message: error instanceof TypeError || error instanceof SyntaxError ? "Hasil presensi belum dapat dikonfirmasi. Periksa koneksi, lalu coba lagi." : error.message });
    } finally {
      lock.current = false;
      if (mounted.current) {
        setBusy(false);
        input.current?.focus({ preventScroll: true });
        input.current?.select();
      }
    }
  }, []);

  async function startCamera() {
    if (camera !== "off") return;
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Kamera tidak tersedia di halaman ini. Gunakan pemindai atau masukkan kode peserta.");
      return;
    }
    const current = ++generation.current;
    setCamera("starting");
    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (current !== generation.current) return;
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "user" } }, audio: false });
      if (current !== generation.current) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = media;
      const reader = new BrowserQRCodeReader();
      let lastCode = "";
      let lastSeen = 0;
      const active = await reader.decodeFromStream(media, video.current, result => {
        if (!result || current !== generation.current) return;
        const found = result.getText().trim();
        const now = Date.now();
        if (lock.current && found !== lastCode) return;
        const duplicate = found === lastCode && now - lastSeen < 1800;
        lastCode = found;
        lastSeen = now;
        if (!duplicate) void checkIn(found);
      });
      if (current !== generation.current) {
        active.stop();
        return;
      }
      controls.current = active;
      setCamera("on");
    } catch (error) {
      if (current !== generation.current) return;
      releaseCamera();
      setCamera("off");
      setCameraError(cameraMessage(error));
    }
  }

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 8000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const person = feedback?.participant;
  return <section className="scan-workspace" aria-label="Alat presensi">
    <div className="scan-panel">
      <div className="scan-title"><span className="scan-symbol"><ScanIcon /></span><h2>Gunakan tiket Anda</h2></div>
      <p className="scan-hint">Arahkan kode QR pada tiket Anda ke pemindai, atau masukkan kode peserta di bawah ini.</p>
      <form onSubmit={event => { event.preventDefault(); void checkIn(code); }}>
        <label htmlFor="attendance-code">Kode peserta</label>
        <div className="scan-fields">
          <input ref={input} id="attendance-code" value={code} onChange={event => setCode(event.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="Masukkan kode peserta" readOnly={busy} required />
          <button className="scan-submit" disabled={busy}>{busy ? "Memproses…" : "Catat kehadiran"}</button>
        </div>
      </form>
      <div className={"scan-feedback " + (feedback?.kind || "")} role="status" aria-live="polite" aria-atomic="true">
        {person ? <><strong>{feedback.kind === "repeat" ? "Anda sudah mengisi presensi" : "Kehadiran Anda tercatat"}</strong><b>{person.name}</b><span>{new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(person.checkedAt))} WIB</span></> :
          feedback?.kind === "error" ? <><strong>Presensi belum terkonfirmasi</strong><span>{feedback.message}</span></> :
          <><span className="scan-status-dot" /><span>{busy ? "Memeriksa kode peserta…" : "Menunggu kode peserta"}</span></>}
      </div>
    </div>
    <div className="scan-panel scan-camera">
      <div className="scan-title"><span className="scan-symbol"><ScanIcon camera /></span><h2>Pindai dengan kamera</h2></div>
      <div className={"scan-view " + (camera === "on" ? "active" : "")}>
        <video ref={video} autoPlay playsInline muted aria-label="Tampilan kamera pemindai QR" />
        <div className="scan-frame"><i/><i/><i/><i/>{camera !== "on" && <ScanIcon camera />}</div>
      </div>
      <button className="scan-camera-button" type="button" onClick={() => {
        if (camera === "off") void startCamera();
        else { releaseCamera(); setCamera("off"); input.current?.focus({ preventScroll: true }); }
      }}>{camera === "starting" ? "Batal" : camera === "on" ? "Matikan kamera" : "Aktifkan kamera depan"}</button>
      {cameraError && <p className="scan-camera-error" role="alert">{cameraError}</p>}
      {camera === "on" && <p className="scan-hint">Hadapkan kode QR pada tiket Anda ke kamera hingga nama Anda muncul.</p>}
    </div>
  </section>;
}
