"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { participantCard } from "./participantCard";
import "./participants.css";

const clock = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false,
});
const eventDate = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", dateStyle: "short", timeStyle: "short",
});

async function api(path, method = "GET", body) {
  const response = await fetch(path, {
    method, cache: "no-store",
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Permintaan gagal. Silakan coba lagi.");
  return result;
}

function exportCsv(rows) {
  const cells = [["Nama", "Nomor telepon", "Email", "Alamat", "Catatan", "Kode peserta", "Status", "Waktu hadir (WIB)"], ...rows.map(p => [
    p.name, p.phone, p.email, p.address, p.notes, p.code, p.checkedAt ? "Hadir" : "Belum hadir",
    p.checkedAt ? eventDate.format(new Date(p.checkedAt)) : "",
  ])];
  function escape(value) {
    const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  const csv = cells.map(row => row.map(escape).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "daftar-peserta-ngopi-sukses.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const contactFields = [["phone","Nomor telepon","tel"],["email","Email","email"],["address","Alamat","text"],["notes","Catatan","text"]];
async function downloadQr(person) {
  const link = document.createElement("a");
  link.href = await participantCard(person);
  link.download = "Ngopi-Sukses-" + person.code + ".png";
  link.click();
}

function ParticipantDialog({ action, onClose, onSave }) {
  const modal = useRef(null);
  const [contact,setContact] = useState(Object.fromEntries(contactFields.map(([key]) => [key,action.person?.[key] || ""])));
  const [name, setName] = useState(action.person?.name || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState("");
  const { kind, person } = action;
  const titles = { create: "Tambah peserta", edit: "Ubah data peserta", delete: "Hapus peserta?", qr: "Kartu peserta" };
  useEffect(() => {
    const dialog = modal.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    if (kind !== "qr") return;
    let active = true;
    participantCard(person)
      .then(url => { if (active) setQr(url); })
      .catch(() => { if (active) setError("Kode QR belum tersedia. Tutup kartu ini, lalu buka kembali."); });
    return () => { active = false; };
  }, [kind, person]);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (kind === "create") {
        const { participant } = await api("/api/participants", "POST", { name: name.trim(), ...contact });
        onSave(kind, participant);
      } else {
        const path = "/api/participants/" + encodeURIComponent(person.id);
        if (kind === "edit") {
          const { participant } = await api(path, "PATCH", { name: name.trim(), ...contact });
          onSave(kind, participant);
        } else {
          await api(path, "DELETE");
          onSave(kind, person);
        }
      }
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }
  return <dialog className="part-dialog" ref={modal} aria-labelledby="part-dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <header><h2 id="part-dialog-title">{titles[kind]}</h2>
      <button className="part-close" type="button" aria-label="Tutup" disabled={busy} onClick={onClose}>×</button></header>
    {kind === "qr" ? <>
      {qr ? <img src={qr} className="participant-card-preview" alt={"Kartu presensi " + person.name + ", kode " + person.code} /> : !error && <p>Menyiapkan kartu peserta…</p>}
      {qr && <a className="part-btn part-main part-download" href={qr} download={"Ngopi-Sukses-" + person.code + ".png"}>Unduh kartu QR</a>}
    </> : <form onSubmit={submit}>
      {kind === "delete" ? <p>Data dan riwayat kehadiran <strong>{person.name}</strong> akan dihapus.</p> :
        <><label htmlFor="part-name">Nama peserta<input id="part-name" autoFocus required maxLength={120}
          value={name} onChange={e => setName(e.target.value)} placeholder="Nama lengkap" disabled={busy} /></label>
        {contactFields.map(([key,label,type]) => <label key={key}>{label}<input type={type} maxLength={1000} value={contact[key]} disabled={busy}
          onChange={event => setContact({...contact,[key]:event.target.value})}/></label>)}</>}
      <footer><button className="part-btn" type="button" disabled={busy} onClick={onClose}>Batal</button>
        <button className={"part-btn " + (kind === "delete" ? "part-danger" : "part-main")}
          disabled={busy || (kind !== "delete" && !name.trim())}>
          {busy ? "Memproses…" : kind === "delete" ? "Hapus peserta" : "Simpan data"}</button></footer>
    </form>}
    {error && <p className="part-error" role="alert">{error}</p>}
  </dialog>;
}

export default function Participants() {
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [action, setAction] = useState(null);
  const version = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++version.current;
    try {
      const result = await api("/api/participants");
      if (request === version.current) { setPeople(result.participants); setError(""); }
    } catch (failure) { if (request === version.current) setError(failure.message); }
    finally { if (request === version.current) setLoading(false); }
  }, []);
  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    return () => { ++version.current; window.removeEventListener("focus", refresh); };
  }, [refresh]);
  function saved(kind, person) {
    ++version.current;
    setPeople(list => kind === "create" ? [person, ...list] : kind === "delete" ?
      list.filter(p => p.id !== person.id) : list.map(p => p.id === person.id ? person : p));
    setNotice({ create: "Peserta ditambahkan.", edit: "Perubahan disimpan.", delete: "Peserta dihapus." }[kind]);
    setAction(null);
    refresh();
  }
  const present = people.filter(p => p.checkedAt).length;
  const query = search.trim().toLocaleLowerCase("id-ID");
  const filtered = people.filter(p => (p.name + " " + p.code).toLocaleLowerCase("id-ID").includes(query));
  const totals = [["Terdaftar", people.length], ["Sudah hadir", present], ["Belum hadir", people.length - present]];
  return <section className="participants" aria-label="Pengelolaan peserta">
    <header className="part-bar"><h1>Daftar peserta</h1>
      <div className="part-buttons">
        <button className="part-btn" onClick={() => exportCsv(people)} disabled={!people.length || loading || !!error}>Ekspor CSV</button>
        <button className="part-btn part-main" onClick={() => setAction({ kind: "create" })}>Tambah peserta</button>
      </div>
    </header>
    <dl className="part-totals">{totals.map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{loading || error ? "—" : value}</dd></div>)}</dl>
    <section className="part-panel" aria-label="Daftar dan pencarian peserta">
      <div className="part-search"><input type="search" aria-label="Cari nama atau kode peserta" placeholder="Cari nama atau kode peserta…"
        value={search} onChange={event => setSearch(event.target.value)} /></div>
      {error && <div role="alert" className="part-failure">{error} <button onClick={refresh}>Coba lagi</button></div>}
      {notice && <div role="status" className="part-notice">{notice}</div>}
      {loading ? <p className="part-empty">Memuat peserta…</p> : filtered.length ? <div className="part-table-wrap"><table>
        <thead><tr><th>Peserta</th><th>Kehadiran</th><th>Tindakan</th></tr></thead>
        <tbody>{filtered.map(p => <tr key={p.id}><td><strong>{p.name}</strong><small>{p.code}</small><small>{[p.phone,p.email].filter(Boolean).join(" · ")}</small></td>
          <td><span className={"part-status" + (p.checkedAt ? " is-present" : "")}>{p.checkedAt ? "Hadir" : "Belum hadir"}</span>
            {p.checkedAt && <small>{clock.format(new Date(p.checkedAt))} WIB</small>}</td>
          <td><div className="part-actions"><button onClick={() => downloadQr(p).catch(() => setNotice("Kode QR gagal diunduh. Silakan ulangi unduhan."))}>Unduh kartu QR</button>{[["qr","Lihat kartu"],["edit","Ubah"],["delete","Hapus"]].map(([kind,title]) =>
            <button key={kind} aria-label={title + " " + p.name} onClick={() => setAction({ kind, person: p })}>{title}</button>)}</div></td></tr>)}</tbody>
      </table></div> : !error && <div className="part-empty"><strong>{people.length ? "Peserta tidak ditemukan" : "Belum ada peserta terdaftar"}</strong>
        <p>{people.length ? "Periksa ejaan nama atau kode peserta." : "Tambahkan peserta untuk menerbitkan kartu dengan kode QR."}</p></div>}
    </section>
    {action && <ParticipantDialog action={action} onClose={() => setAction(null)} onSave={saved} />}
  </section>;
}
