# Ngopi Sukses
Jalankan dengan Node.js 24, npm install, lalu npm run dev. Dalam mode development tanpa DATABASE_URL, data disimpan di .data/presensi.sqlite. Halaman admin (/) memerlukan login dengan nama pengguna admin dan kata sandi dari PANITIA_PASSWORD di .env.local.

Untuk Vercel, impor proyek sebagai Next.js dan hubungkan Neon. Atur DATABASE_URL ke connection string Neon serta PANITIA_PASSWORD ke kata sandi panitia yang panjang dan unik. Gunakan PANITIA_SESSION_SECRET untuk kunci sesi terpisah yang acak dan sama di seluruh instance. Deploy setelah konfigurasi tersimpan. Tabel dibuat saat akses database pertama. Data lokal dan Neon tersimpan terpisah.

Pada halaman Scan presensi, scanner USB harus dalam mode keyboard dengan akhiran Enter. Kamera memerlukan HTTPS atau localhost dan izin browser. Daftar peserta dapat diekspor sebagai CSV sebelum acara.
