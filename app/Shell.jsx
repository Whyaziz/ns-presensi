import Link from 'next/link';
import { loggedIn } from '../lib/access';
import { login, logout } from './session';
import { EventDetails, EventHeader, EventStrip } from './EventIdentity';

export default async function Shell({ children, message }) {
  const allowed = await loggedIn();
  return <>
    <EventHeader>
      {allowed ? <nav className="account" aria-label="Menu panitia">
        <Link target="_blank" rel="noopener" href="/scan">Layar presensi</Link>
        <form action={logout}><button>Keluar</button></form>
      </nav> : <span className="mast-label">Portal panitia</span>}
    </EventHeader>
    {allowed ? <><EventStrip /><main className="stage work-area">{children}</main></> :
      <main className="stage login-layout">
        <section className="event-feature" aria-labelledby="event-title">
          <div className="banner-copy">
            <p className="event-format">Talk show inspiratif</p>
            <h2 id="event-title">Billionaire Mindset<br/><em>in This Economy</em></h2>
            <EventDetails />
          </div>
        </section>
        <section className="loginbox">
          <h1>Login admin</h1>
          <form action={login}>
            <label>Nama pengguna<input required name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}/></label>
            <label>Kata sandi<input required name="password" type="password" autoComplete="current-password"/></label>
            {message && <p className="login-error" role="alert">{message === 'config' ? 'Kata sandi panitia belum dikonfigurasi.' : 'Nama pengguna atau kata sandi salah. Silakan coba lagi.'}</p>}
            <button className="primary">Masuk</button>
          </form>
        </section>
      </main>}
  </>;
}
