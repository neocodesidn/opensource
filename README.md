# KodeKita

Katalog skrip open source berbahasa Indonesia dengan **React, Vite, Vercel Functions, dan Neon PostgreSQL**. Pengunjung dapat mencari skrip, memfilter kategori, melihat koleksi kreator, membaca dokumentasi, menyalin kode dan mengunduh ZIP tanpa login.

Kreator masuk dengan GitHub untuk menyerahkan karya. Admin meninjau kode dan panduan sebelum menerbitkannya. Sembilan proyek bawaan memakai nama kreator fiktif dan diberi label contoh di halaman detail.

## 1. Coba di komputer

Gunakan **Node.js 24.x** dan npm. Buka terminal di direktori yang memuat `package.json`.

```sh
npm ci
npm run dev
```

Buka alamat localhost yang diberikan Vite. Server pengembangan menggunakan database `lokal.sqlite` dan identitas admin lokal. Semua fitur katalog dapat dicoba tanpa menghubungkan GitHub atau Neon. Jangan publikasikan server pengembangan atau mengeksposnya ke jaringan umum.

Untuk mencoba kiriman dari akun kreator, jalankan perintah berikut di Bash. Pada PowerShell jalankan `$env:LOCAL_ROLE = "creator"` kemudian `npm run dev`.

```sh
LOCAL_ROLE=creator npm run dev
```

Kirim skrip uji, hentikan proses, lalu jalankan lagi sebagai admin dengan `npm run dev` tanpa variabel tersebut. Di PowerShell hapus variabel dengan `Remove-Item Env:LOCAL_ROLE`. Buka **Unggah Skrip → Moderasi → Antrean**. Pilih **Periksa**, baca dokumentasi dan kode, kemudian setujui atau tolak.

## 2. Siapkan database

1. Buat proyek di [Neon](https://console.neon.tech/). Pilih **AWS Asia Pacific (Singapore)** agar database dekat dengan fungsi Vercel di `sin1`.
2. Di **SQL Editor**, pilih database dan branch yang akan digunakan. Jalankan seluruh isi `schema.sql` sekali. Perintah membuat tabel dan indeks jika belum ada.
3. Dari menu **Connect**, salin connection string PostgreSQL untuk database dan branch yang sama. Pertahankan pengaturan SSL. Masukkan sebagai `DATABASE_URL` di Vercel.
4. Untuk produksi, gunakan role database yang hanya dapat membaca dan menulis tabel `entries`. Hindari membagikan akses database ke browser atau kreator.

Jika memilih menjalankan skema dari komputer, salin `.env.example` menjadi `.env.local`, isi `DATABASE_URL` dengan akun yang boleh membuat tabel, lalu jalankan `npm run db:init`. Sesudah itu gunakan role aplikasi untuk runtime.

## 3. Deploy ke Vercel

1. Ekstrak ZIP dan unggah **isi folder proyek** ke repositori GitHub milikmu. Pastikan `package.json`, `vercel.json`, `api/`, `server/`, `src/`, `public/`, `scripts/` dan `schema.sql` ada di root yang sama. Jangan unggah `.env.local`, database lokal, `node_modules` atau token.
2. Di [Vercel](https://vercel.com/new) pilih **Add New → Project**, impor repositori dan gunakan preset **Vite**. Proyek sudah menetapkan build `npm run build`, output `dist`, Node.js 24 dan region `sin1`. Jika repo berisi folder pembungkus, arahkan **Root Directory** ke folder yang berisi `package.json`.
3. Deploy pertama boleh dilakukan tanpa kredensial untuk mendapatkan domain. Katalog akan menampilkan contoh dan unggahan belum aktif. Jika mengisi `DATABASE_URL` sejak awal, skema harus sudah terpasang karena build membaca katalog publik.
4. Tentukan satu domain utama, misalnya `https://kodekita-contoh.vercel.app`. Jika memakai domain sendiri, sambungkan domain tersebut dan gunakan alamat final di semua langkah berikut.
5. Buka [GitHub Developer Settings](https://github.com/settings/developers) dan buat **New OAuth App**. Isi **Homepage URL** dengan domain utama. Isi **Authorization callback URL** dengan domain yang sama diikuti `/api/auth`. Contoh lengkapnya `https://kodekita-contoh.vercel.app/api/auth`. Simpan Client ID dan buat Client Secret.
6. Cari ID angka akun GitHub admin dari `https://api.github.com/users/USERNAME`. Ganti `USERNAME` dengan nama akunmu. Gunakan nilai `id`, bukan `node_id` atau nama akun.
7. Buat rahasia penandatanganan sesi di komputermu dengan perintah berikut. Jangan kirim hasilnya ke chat atau commit ke repositori.

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

8. Di **Project Settings → Environment Variables** masukkan nilai di bawah untuk **Production**. Gunakan nilai asli tanpa tanda kutip tambahan.

| Variabel | Nilai |
| --- | --- |
| `DATABASE_URL` | Connection string PostgreSQL Neon dengan SSL |
| `SITE_URL` | Domain utama HTTPS tanpa path, misalnya `https://kodekita-contoh.vercel.app` |
| `GITHUB_CLIENT_ID` | Client ID OAuth App |
| `GITHUB_CLIENT_SECRET` | Client secret OAuth App |
| `SESSION_SECRET` | Hasil perintah acak di atas, minimal 32 karakter |
| `ADMIN_GITHUB_IDS` | ID angka admin. Pisahkan beberapa ID dengan koma |
| `VITE_SHOW_EXAMPLES` | `true` untuk contoh bawaan, `false` untuk hanya menampilkan kontribusi nyata |

9. Pilih **Deployments → Redeploy**. Pastikan login diuji dari domain yang sama dengan `SITE_URL`. Bila domain berubah, perbarui juga callback di GitHub dan deploy ulang. Gunakan kredensial dan database terpisah untuk pengujian preview.

Variabel yang diawali `VITE_` dapat tampil di browser. Simpan hanya pilihan tampilan dengan awalan tersebut. Menyalin isi `dist` saja ke hosting statis tidak menyertakan endpoint login dan unggah.

## 4. Panduan kreator

1. Pilih **Unggah Skrip**, lalu **Masuk dengan GitHub**. Draf yang dibuat sebelum login dipulihkan pada tab yang sama jika penyimpanan sesi tersedia.
2. Isi judul, deskripsi, kategori, bahasa, dan lisensi. Tambahkan teks lisensi dan atribusi yang sesuai di dalam proyek.
3. Tempel kode langsung, pilih beberapa berkas teks, atau unggah satu ZIP untuk menjaga susunan subfolder. Periksa setiap berkas dengan pemilih berkas aktif.
4. Isi lima bagian panduan. Jelaskan prasyarat dan versi, instalasi, konfigurasi tanpa rahasia, contoh pemakaian dengan hasil yang diharapkan, serta penanganan masalah umum. Gunakan setidaknya sepuluh karakter per bagian.
5. Tinjau tab **Dokumentasi** dan **Kode sumber**. Pastikan tidak ada token atau data pribadi. Konfirmasikan hak redistribusi dan kirim. Buka **Skrip saya** untuk melihat status dan menghapus unggahan sendiri.

Contoh isi bagian **Cara pakai** yang menampilkan tombol salin perintah di halaman detail.

````markdown
Buka terminal di folder kode dan jalankan perintah berikut.

```bash
node index.js
```

Terminal akan menampilkan pesan “Halo, dunia!” lalu proses selesai.
````

Blok dengan tiga backtick dan kode di antara satu pasang backtick akan diformat. Panduan lain dirender sebagai teks biasa. HTML kiriman tidak dijalankan oleh website.

### Batas unggahan

- Maksimal 50 berkas kode teks UTF-8 dan total 512 KiB setelah ekstraksi. Satu arsip ZIP terkompresi maksimal 1 MiB. Gunakan ZIP untuk mempertahankan struktur folder.
- Kode dalam arsip dibaca di browser terlebih dahulu. Server memvalidasi ulang nama berkas, ukuran dan data yang masuk. Lihat `src/model.js` untuk format yang didukung. Jangan sertakan berkas biner, `.git`, `.env`, `node_modules` atau kunci privat. Gunakan `.env.example` dengan nilai kosong.
- Setiap akun dibatasi 10 pengajuan tertunda dan 500 rekaman total. Ini pembatasan aplikasi, terpisah dari kuota hosting.
- Berkas unduhan berisi folder `kode/` dan `PANDUAN.md`. Proyek contoh juga menyertakan `LICENSE`. Sebelum menjalankan kode milik orang lain, periksa sumber dan dependensinya. Tidak ada pemindaian malware otomatis.

## 5. Panduan admin

- Buka **Unggah Skrip → Moderasi**. Tinjau hak distribusi, berkas sensitif, dependensi, kode dan kelengkapan dokumentasi. Publikasikan hanya kiriman yang sudah diperiksa.
- Di **Sudah terbit**, cari judul atau nama kreator untuk memeriksa dan menghapus kontribusi. Konfirmasi penghapusan bersifat permanen. Kiriman admin sendiri langsung terbit.
- ID pemilik diambil dari GitHub di server. Nama publik diambil dari username pada saat mengirim. Sesi memakai cookie HttpOnly Secure yang berlaku delapan jam. Ubah `SESSION_SECRET` dan deploy ulang untuk membatalkan sesi lama.
- Sembilan skrip bawaan berasal dari `src/samples.js` dan `src/examples.js`. Sembunyikan semuanya dengan `VITE_SHOW_EXAMPLES=false` lalu deploy ulang. Data contoh tidak disimpan di tabel kontribusi.
- Tersimpan dan preferensi tema hanya berlaku di browser yang digunakan. Database lokal, versi pratinjau privat, dan Neon produksi memiliki ruang data terpisah.

## 6. Kecepatan dan kesegaran data

- Saat build, sistem membaca maksimum 48 ringkasan publik terakhir dan menyiapkan HTML untuk tampilan awal dengan maksimum 12 kartu. Judul, pencarian dan kartu awal bisa terlihat sebelum permintaan database saat kunjungan selesai.
- JavaScript memeriksa pembaruan katalog di belakang layar. Endpoint publik mengambil metadata dengan indeks status, waktu dan ID, 150 entri per permintaan. Seluruh indeks ringkas dimuat bertahap untuk pencarian dan filter lokal. Kode serta dokumentasi diambil terpisah saat pengguna memilih skrip. Untuk katalog sangat besar, pindahkan pencarian ke server dan ukur kebutuhan indeks.
- Respons katalog dan detail publik meminta cache CDN selama 30 detik serta pembaruan di latar selama 60 detik berikutnya. Ringkasan di browser dapat dipakai ulang selama 90 detik. Detail yang baru dibuka tersimpan maksimum 20 detik di memori. Sesi, antrean, dan daftar pribadi menggunakan `private, no-store`.
- Data yang baru dihapus atau disetujui mungkin belum langsung terlihat di perangkat lain. Judul dan deskripsi lama dari snapshot build bisa tampil sebentar sampai sinkronisasi berhasil, atau bertahan saat offline. Untuk menghapus ringkasan dari HTML awal, deploy ulang. Bila informasi sensitif sempat terbit, cabut kredensial tersebut, bersihkan cache CDN dan deploy ulang. Kode sumber kontribusi tidak masuk ke HTML build.
- Waktu respons dipengaruhi koneksi pengguna, cache, lokasi fungsi, dan status database. Neon yang sedang tidur bisa menambah jeda pada permintaan pertama. Pengaturan ini tidak menjamin latensi tertentu.

## 7. Uji sebelum dibuka untuk umum

```sh
npm test
npm run build
```

Tes memakai SQLite dan PostgreSQL lokal melalui PGlite. Tes GitHub mengganti layanan eksternal dengan respons simulasi. Tes ini tidak menggunakan atau mengubah database produksi.

Periksa alur nyata di domain utama setelah kredensial aktif.

- Buka katalog dalam mode penyamaran, gunakan pencarian `wa bot`, simpan skrip, baca dokumentasi dan unduh ZIP. Cek isi kode sebelum menjalankannya.
- Masuk dengan akun kreator, kirim contoh kecil, dan periksa bahwa pengunjung belum dapat melihatnya. Masuk sebagai admin di browser lain, lalu setujui. Muat ulang katalog setelah cache diperbarui.
- Buka tab Network di browser. Periksa `/api/catalog?mode=list` dan bandingkan waktu respons pertama dan kunjungan berikutnya. Periksa `x-vercel-cache` dan pastikan mengetik pencarian tidak menimbulkan permintaan baru per karakter.
- Jika login gagal, periksa domain utama, callback, Client ID, Client Secret dan konfigurasi cookie. Jika moderasi tidak terlihat, periksa ID angka admin dan lakukan redeploy. Jika database gagal dijangkau, pastikan `schema.sql` sudah dijalankan di branch Neon yang terhubung dengan Vercel.

## Referensi teknis

- [Region Vercel](https://vercel.com/docs/regions) dan [region Neon](https://neon.com/docs/introduction/regions)
- [Cache CDN Vercel](https://vercel.com/docs/caching/cdn-cache) dan [Neon Scale to Zero](https://neon.com/docs/introduction/scale-to-zero)
- [Driver serverless Neon](https://neon.com/docs/serverless/serverless-driver) dan [GitHub OAuth Apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
- [Discord](https://docs.discord.com/developers/resources/guild), [WhatsApp Cloud API](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/) dan [Telegram Bot API](https://core.telegram.org/bots/api) 

