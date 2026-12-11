# F★TIH TANGGOK Fishing Supply

## Frontend dan Supabase

Aplikasi ini adalah frontend React/Vite. Backend dan database berjalan di Supabase; tidak ada server Node/SQLite yang perlu dijalankan.

1. Buat project di Supabase.
2. Jalankan file SQL yang belum pernah diterapkan dari `supabase/migrations/` melalui Supabase SQL Editor, berurutan dari nama file paling lama ke paling baru. Migration retensi hanya menyembunyikan riwayat lama dari pembeli; data pesanan Supabase tetap ada untuk laporan pemilik.
3. Salin `.env.example` menjadi `.env`, lalu isi URL project dan publishable/anon key dari Supabase **Project Settings → API**.
4. Aktifkan provider Email di **Authentication → Providers**. Jika login dengan nomor HP dipakai, konfigurasi juga provider Phone/SMS; nomor HP dinormalisasi ke format `+62`.
5. Jalankan frontend dengan `npm run dev`. Untuk hosting frontend statis, atur variabel `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` di pengaturan environment hosting.

Fitur lupa kata sandi mengirim tautan pemulihan melalui email. Tambahkan URL web aplikasi dengan query `?password-reset=true` ke **Authentication → URL Configuration → Redirect URLs** di Supabase. Isi `VITE_PASSWORD_RESET_REDIRECT_URL` dengan URL web publik aplikasi untuk build Android atau saat meminta tautan dari `localhost`; URL `localhost` tidak dapat dibuka dari perangkat lain. Build ulang aplikasi setelah mengubah variabel ini. Saat meminta tautan dari Chrome, aplikasi juga mencoba menampilkan notifikasi browser setelah izin diberikan. Ini bukan notifikasi saat email masuk dan tidak bekerja sebagai push ketika halaman ditutup; notifikasi email diatur oleh aplikasi email.

## Notifikasi Android

APK meminta izin notifikasi setelah pengguna masuk. Pesanan baru, bukti transfer, pembaruan status, dan pengajuan retur yang diterima saat aplikasi aktif/terhubung akan muncul di notifikasi Android dan daftar notifikasi dalam aplikasi. Notifikasi terkait pesanan dibersihkan 3 hari setelah pesanan selesai/dibatalkan atau retur diputuskan; notifikasi tanpa pesanan dibersihkan 3 hari setelah dibuat. Riwayat transaksi Supabase tidak dihapus agar pemilik tetap dapat membuat rekap laporan. Riwayat yang sudah lewat masa simpan disembunyikan dari riwayat pembeli. Preview browser hanya menampilkan notifikasi dalam aplikasi. Notifikasi push ketika aplikasi ditutup atau dihentikan paksa memerlukan Firebase Cloud Messaging dan konfigurasi server; itu belum diaktifkan.

Registrasi dari aplikasi membuat akun pembeli. Untuk membuat akun pemilik, buat/invite user melalui Supabase Auth, lalu jalankan di SQL Editor dengan email yang benar:

```sql
update public.profiles
set role = 'owner'
where id = (
  select id from auth.users where email = 'email-pemilik@example.com'
);
```

RLS membatasi produk agar hanya pemilik dapat mengubahnya, pesanan pembeli ke akun masing-masing, dan pengaturan ke pemilik akun. Jangan pernah menaruh `service_role` key di frontend; gunakan hanya publishable/anon key.

Produk, pesanan, profil, alamat, preferensi, dan autentikasi memakai Supabase. Notifikasi dan keranjang masih bersifat lokal di browser. Pembayaran pada UI masih simulasi dan bukan integrasi payment gateway; validasi harga/stok sisi server dan integrasi pembayaran perlu ditambahkan sebelum transaksi produksi.

## Emulator Android dan APK

Proyek bisa dijalankan sebagai aplikasi Android melalui Capacitor. Pasang Android Studio beserta Android SDK dan buat/start perangkat virtual (AVD). Di PowerShell Windows, siapkan lokasi Android SDK dan Java untuk terminal saat ini:

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
```

Lalu jalankan:

```bash
npm run android:run
```

Perintah tersebut membangun frontend, menyinkronkannya ke proyek Android, lalu memasang dan menjalankannya pada emulator/perangkat yang aktif. Untuk membuka proyek native di Android Studio, gunakan `npm run android:open`.

Untuk membuat APK debug, jalankan `npm run android:sync`, buka proyek dengan `npm run android:open`, lalu pilih **Build → Build APK(s)** di Android Studio. APK biasanya berada di `android/app/build/outputs/apk/debug/app-debug.apk`. Jalankan ulang sinkronisasi setelah mengubah frontend agar APK memuat build terbaru.
