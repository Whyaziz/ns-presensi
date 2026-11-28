import Scanner from '../Scanner';

export const metadata = { title: 'Presensi peserta | Ngopi Sukses' };

export default function Page() {
  return <main className="scan-stage">
    <section className="scan-hero">
      <div className="scan-art" aria-hidden="true" />
      <div className="scan-copy">
        <div className="scan-event-type">Ngopi Sukses · Talk Show Inspiratif</div>
        <h1>Presensi peserta</h1>
        <p>Billionaire Mindset in This Economy</p>
      </div>
    </section>
    <Scanner />
  </main>;
}
