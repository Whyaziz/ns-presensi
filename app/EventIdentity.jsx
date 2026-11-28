export function EventHeader({ children }) {
  return <header className="mast"><div className="mast-inner">
    <div className="identity"><span className="brand-symbol" aria-hidden="true" />Ngopi Sukses</div>
    {children}
  </div></header>;
}

export function EventDetails() {
  return <p className="event-details"><time dateTime="2026-12-05T19:45:00+07:00">5 Desember 2026, 19.45 WIB</time><span>Bu Hartin Omah Beji</span></p>;
}

export function EventStrip() {
  return <aside className="event-strip"><div className="stage strip-inner">
    <p>Billionaire Mindset in This Economy</p><EventDetails />
  </div></aside>;
}
