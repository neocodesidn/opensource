# KodeKita 2 · Katalog dan panel admin

Katalog skrip open source berbahasa Indonesia dengan **React, Vite, Vercel Functions, dan Neon PostgreSQL**. Pengunjung dapat mencari skrip, memfilter kategori, melihat koleksi kreator, membaca dokumentasi, menyalin kode dan mengunduh ZIP tanpa login.

Kreator masuk dengan GitHub untuk menyerahkan karya. Admin meninjau kode dan panduan sebelum menerbitkannya. Sembilan proyek bawaan memakai nama kreator fiktif dan diberi label contoh di halaman detail.

**Rute utama** — `/` untuk katalog, `/#unggah` untuk kontribusi, dan `/admin` untuk pengelola. Tautan **Panel admin** juga tersedia di bagian bawah katalog.

## Sudah memakai versi pertama?

1. Cadangkan database lama atau gunakan branch uji di Neon. Simpan konfigurasi OAuth dan rahasia sesi yang sudah digunakan.
2. Jalankan `schema.sql` di SQL Editor pada database yang sama untuk menambah tabel. Lanjutkan dengan `upgrade-v1.sql` untuk mengizinkan status penarikan skrip. Jalankan keduanya sebelum melakukan build baru. Skrip lama tetap berada di tabel `entries`.
3. Pertahankan variabel lingkungan yang masih berlaku. Tambahkan `OWNER_GITHUB_ID` dengan ID angka GitHub milikmu. Periksa `ADMIN_GITHUB_IDS` sebelum ada pengguna yang login.
4. Ganti kode proyek dengan isi ZIP termasuk `admin.html`, berkas konfigurasi dan direktori API. Deploy ulang, masuk melalui `/admin`, dan cek bahwa peranmu tampil sebagai **Owner**.
5. Setelah migrasi, pengguna lama akan muncul di **Kreator** saat sesi mereka dibaca kembali. Panel tidak menebak identitas akun lama dari nama yang tertera pada skrip. Statistik dan log baru mulai dicatat sejak pembaruan.

Untuk pemasangan baru, ikuti bagian 1–3. Database baru cukup memakai `schema.sql`.

## 1. Coba di komputer

Gunakan **Node.js 24.x** dan npm. Buka terminal di direktori yang memuat `package.json`.

```sh
npm ci
npm run dev
```

Buka alamat localhost yang diberikan Vite. Server pengembangan menggunakan database `lokal.sqlite` dan identitas Owner lokal bernama Neo. Semua fitur katalog dapat dicoba tanpa menghubungkan GitHub atau Neon. Jangan publikasikan server pengembangan atau mengeksposnya ke jaringan umum.

Untuk mencoba kiriman dari akun kreator, jalankan perintah berikut di Bash. Pada PowerShell jalankan `$env:LOCAL_ROLE = "creator"` kemudian `npm run dev`.

```sh
LOCAL_ROLE=creator npm run dev
```

Kirim skrip uji, hentikan proses, lalu jalankan lagi sebagai Owner dengan `npm run dev` tanpa variabel tersebut. Di PowerShell hapus variabel dengan `Remove-Item Env:LOCAL_ROLE`. Untuk mencoba peran Admin, pakai `LOCAL_ROLE=admin npm run dev`. Ketiga akun pengembangan memakai berkas SQLite yang sama. Jika akses akun lokal diubah di panel, perubahan perannya ikut tersimpan.

Buka [panel lokal](http://localhost:5173/admin) saat Vite menggunakan port 5173. Pilih **Moderasi**, buka baris skrip, baca dokumentasi dan kode, kemudian setujui atau tolak dengan alasan. Untuk melihat hasilnya, masuk kembali sebagai kreator dan buka **Unggah Skrip → Skrip saya**.

## 2. Siapkan database

1. Buat proyek di [Neon](https://console.neon.tech/). Pilih **AWS Asia Pacific (Singapore)** agar database dekat dengan fungsi Vercel di `sin1`.
2. Di **SQL Editor**, pilih database dan branch yang akan digunakan. Jalankan seluruh isi `schema.sql` sekali. Perintah membuat tabel dan indeks jika belum ada.
3. Dari menu **Connect**, salin connection string PostgreSQL untuk database dan branch yang sama. Pertahankan pengaturan SSL. Masukkan sebagai `DATABASE_URL` di Vercel.
4. Untuk produksi, gunakan role database yang memiliki akses aplikasi ke enam tabel yang digunakan, yaitu `entries`, `members`, `reports`, `kk_options`, `traffic`, dan `audit_log`. Berikan izin baca dan tulis sesuai fitur, termasuk penghapusan pada `entries`. Hindari membagikan akses database ke browser atau kreator.

Jika memilih menjalankan skema dari komputer, salin `.env.example` menjadi `.env.local`, isi `DATABASE_URL` dengan akun yang boleh membuat tabel, lalu jalankan `npm run db:init`. Sesudah itu gunakan role aplikasi untuk runtime.

## 3. Deploy ke Vercel

1. Ekstrak ZIP dan unggah **isi folder proyek** ke repositori GitHub milikmu. Pastikan `package.json`, `vercel.json`, `api/`, `server/`, `src/`, `public/`, `scripts/` dan `schema.sql` ada di root yang sama. Jangan unggah `.env.local`, database lokal, `node_modules` atau token.
2. Di [Vercel](https://vercel.com/new) pilih **Add New → Project**, impor repositori dan gunakan preset **Vite**. Proyek sudah menetapkan build `npm run build`, output `dist`, Node.js 24 dan region `sin1`. Jika repo berisi folder pembungkus, arahkan **Root Directory** ke folder yang berisi `package.json`.
3. Deploy pertama boleh dilakukan tanpa kredensial untuk mendapatkan domain. Katalog akan menampilkan contoh dan unggahan belum aktif. Jika mengisi `DATABASE_URL` sejak awal, skema harus sudah terpasang karena build membaca katalog publik.
4. Tentukan satu domain utama, misalnya `https://kodekita-contoh.vercel.app`. Jika memakai domain sendiri, sambungkan domain tersebut dan gunakan alamat final di semua langkah berikut.
5. Buka [GitHub Developer Settings](https://github.com/settings/developers) dan buat **New OAuth App**. Isi **Homepage URL** dengan domain utama. Isi **Authorization callback URL** dengan domain yang sama diikuti `/api/auth`. Contoh lengkapnya `https://kodekita-contoh.vercel.app/api/auth`. Simpan Client ID dan buat Client Secret.
6. Cari ID angka akun GitHub Owner dari `https://api.github.com/users/USERNAME`. Ganti `USERNAME` dengan nama akunmu. Gunakan nilai `id`, bukan `node_id` atau nama akun.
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
| `OWNER_GITHUB_ID` | ID angka GitHub satu pemilik yang berhak mengatur website dan menunjuk Admin |
| `ADMIN_GITHUB_IDS` | Opsional. ID angka Admin awal, dipisahkan koma. Kosongkan untuk mengatur semuanya dari panel |
| `VITE_SHOW_EXAMPLES` | `true` untuk contoh bawaan, `false` untuk hanya menampilkan kontribusi nyata |

9. Pilih **Deployments → Redeploy**. Pastikan login diuji dari domain yang sama dengan `SITE_URL`. Bila domain berubah, perbarui juga callback di GitHub dan deploy ulang. Gunakan kredensial dan database terpisah untuk pengujian preview.

Variabel yang diawali `VITE_` dapat tampil di browser. Simpan hanya pilihan tampilan dengan awalan tersebut. Menyalin isi `dist` saja ke hosting statis tidak menyertakan endpoint login dan unggah.

## 4. Panduan kreator

1. Pilih **Unggah Skrip**, lalu **Masuk dengan GitHub**. Draf yang dibuat sebelum login dipulihkan pada tab yang sama jika penyimpanan sesi tersedia.
2. Isi judul, deskripsi, kategori, bahasa, dan lisensi. Tambahkan teks lisensi dan atribusi yang sesuai di dalam proyek.
3. Tempel kode langsung, pilih beberapa berkas teks, atau unggah satu ZIP untuk menjaga susunan subfolder. Periksa setiap berkas dengan pemilih berkas aktif.
4. Isi lima bagian panduan. Jelaskan prasyarat dan versi, instalasi, konfigurasi tanpa rahasia, contoh pemakaian dengan hasil yang diharapkan, serta penanganan masalah umum. Gunakan setidaknya sepuluh karakter per bagian.
5. Tinjau tab **Dokumentasi** dan **Kode sumber**. Pastikan tidak ada token atau data pribadi. Konfirmasikan hak redistribusi dan kirim. Buka **Skrip saya** untuk melihat status, membaca alasan penolakan, menyunting, mengajukan ulang, atau menghapus unggahan sendiri. Saat kreator mengirim revisi, versi yang sedang terbit ikut ditarik hingga revisi disetujui.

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

- Maksimal 50 berkas kode teks UTF-8 dengan batas awal total 512 KiB setelah ekstraksi. Owner dapat mengubah batas ini menjadi 16 sampai 1.024 KiB. Satu arsip ZIP terkompresi maksimal 1 MiB. Gunakan ZIP untuk mempertahankan struktur folder.
- Kode dalam arsip dibaca di browser terlebih dahulu. Server memvalidasi ulang nama berkas, ukuran dan data yang masuk. Lihat `src/model.js` untuk format yang didukung. Jangan sertakan berkas biner, `.git`, `.env`, `node_modules` atau kunci privat. Gunakan `.env.example` dengan nilai kosong.
- Setiap akun dibatasi 10 pengajuan tertunda dan 500 rekaman total. Ini pembatasan aplikasi, terpisah dari kuota hosting.
- Berkas unduhan berisi folder `kode/` dan `PANDUAN.md`. Proyek contoh juga menyertakan `LICENSE`. Sebelum menjalankan kode milik orang lain, periksa sumber dan dependensinya. Tidak ada pemindaian malware otomatis.

## 5. Panduan admin

Masuk di `/admin` melalui GitHub pada domain yang sama dengan `SITE_URL`. Dari HP gunakan tombol menu kiri atas. Tombol muat ulang di kanan atas mengambil data terbaru. Gunakan ikon bulan untuk mengubah tema.

| Peran | Akses |
| --- | --- |
| Owner | Semua menu, pengaturan website, dan perubahan peran Admin |
| Admin | Ringkasan, moderasi, skrip, kreator, kategori, laporan dan log |
| Kreator | Unggah, sunting dan hapus kiriman sendiri, lihat catatan moderator serta laporkan masalah |
| Pengunjung | Jelajahi katalog, baca dokumentasi, salin kode, unduh ZIP dan simpan favorit di peramban |

### Menunjuk atau mencabut Admin

Minta pengguna login sekali lewat **Unggah Skrip**. Sebagai Owner buka **Kreator**, cari nama atau ID GitHub, lalu pilih akun yang tepat. Cocokkan ID angkanya. Pilih **Jadikan Admin** dan konfirmasi. Gunakan **Cabut akses Admin** untuk mengembalikan akunnya ke peran kreator. Hak akses diperiksa pada setiap permintaan. Pengguna dapat memuat ulang untuk memperbarui menu yang terlihat.

- Owner ditentukan di server dengan `OWNER_GITHUB_ID`. Akun pertama yang login tidak otomatis menjadi pemilik.
- `ADMIN_GITHUB_IDS` hanya memasang peran awal ketika akun pertama kali dibuat di tabel anggota. Setelah itu peran tersimpan di database. Hapus ID lama dari variabel dan cabut akses lewat panel jika sudah tidak diperlukan.
- Sesi GitHub memakai cookie HttpOnly dan Secure selama delapan jam. Mengganti `SESSION_SECRET` dan melakukan deploy ulang membatalkan sesi lama. Gunakan ID GitHub untuk memverifikasi akun karena nama publik pada skrip disimpan saat pertama dikirim.

### Mengelola katalog

| Menu | Langkah |
| --- | --- |
| Ringkasan | Lihat jumlah skrip terbit, akun kreator, perkiraan pengunjung, dan unduhan. Pilih kategori pada legenda atau ubah rentang grafik menjadi 7 atau 30 hari. |
| Moderasi | Buka kiriman untuk membaca dokumentasi dan kode. Periksa hak distribusi, rahasia, dependensi dan kelengkapan petunjuk. Pilih **Setujui** atau **Tolak**. Alasan penolakan wajib 5–400 karakter dan dibaca kreator di **Skrip saya**. |
| Skrip | Pilih **Tambah skrip** untuk menerbitkan langsung. Pilih baris untuk menyunting, menarik, menerbitkan ulang, meninjau ulang penolakan, atau menghapus. Suntingan Admin mempertahankan status saat ini. Penghapusan permanen mencakup seluruh kode dan panduan. |
| Kreator | Beri atau cabut tanda verifikasi. Penangguhan menghentikan kontribusi dan mempertahankan publikasi lama. Pemblokiran juga menyembunyikan semua skrip akun. Aktifkan kembali untuk memulihkan akses. Cabut peran Admin sebelum memoderasi akunnya. |
| Kategori | Tambahkan atau ubah nama kategori. Nonaktifkan pilihan **Aktif untuk unggahan baru** jika kategori akan diarsipkan. Filter tetap tersedia untuk skrip terbit. Minimal satu kategori aktif. |
| Laporan | Pengguna yang masuk dapat memilih **Laporkan skrip** di bawah dokumentasi. Tinjau skrip terkait, ambil tindakan bila perlu, lalu pilih **Selesaikan** atau **Abaikan** dan tulis catatan. Menutup laporan tidak menarik skrip. |
| Pengaturan | Owner dapat mengubah nama, logo, batas unggah, dan pesan perawatan. Logo PNG, JPEG atau WebP hingga 2 MiB akan diperkecil menjadi 128 × 128 piksel. Saat perawatan aktif, buka kembali `/admin#pengaturan` untuk menonaktifkannya. |
| Log aktivitas | Cari nama pelaku, nama objek, tindakan atau alasan. Log mencakup aktivitas moderasi, kontribusi, laporan dan perubahan pengaturan. Waktu ditampilkan dalam WIB. |

### Data dan batas tampilan

- Skrip contoh berasal dari `src/samples.js` dan `src/examples.js`. Sembunyikan masing-masing melalui **Tarik dari katalog**, atau gunakan **Buat salinan** untuk menyuntingnya sebagai kiriman baru. Atur `VITE_SHOW_EXAMPLES=false` lalu deploy ulang untuk menonaktifkan semua contoh. Skrip contoh terbit ikut dihitung. Penulis fiktif tidak dihitung sebagai akun kreator.
- Statistik memperkirakan pengunjung dari ID acak per peramban per hari dalam WIB. Satu pengunjung bisa memakai lebih dari satu perangkat. Unduhan dihitung ketika browser memulai unduhan ZIP. Permintaan statistik bersifat asinkron dan dapat gagal tanpa menghambat akses. Angka ini dapat dipengaruhi bot dan penghapusan data browser.
- Panel memuat skrip per 300 ringkasan, hingga 1.501 akun, 500 laporan dengan yang terbuka didahulukan, dan 300 log terbaru. Penghitungan kreator pada ringkasan memakai daftar akun yang dimuat. Maksimal 60 kategori termasuk arsip. Satu akun dapat memiliki 20 laporan terbuka, satu per skrip.
- Favorit dan tema disimpan di peramban. Database SQLite lokal, pratinjau privat, dan Neon produksi terpisah. Panel admin tidak menjalankan kode kiriman.
- Untuk layanan publik, pantau penggunaan database, siapkan cadangan dan pembatasan laju permintaan untuk unggahan, laporan, serta statistik. Panel menampilkan statistik 30 hari. Atur retensi data log dan statistik di database sesuai kebutuhan.

## 6. Kecepatan dan kesegaran data

- Saat build, sistem membaca maksimum 48 ringkasan publik terakhir dan menyiapkan HTML untuk tampilan awal dengan maksimum 12 kartu. Judul, pencarian dan kartu awal bisa terlihat sebelum permintaan database saat kunjungan selesai.
- JavaScript memeriksa pembaruan katalog di belakang layar. Endpoint publik mengambil metadata dengan indeks status, waktu dan ID, 150 entri per permintaan. Seluruh indeks ringkas dimuat bertahap untuk pencarian dan filter lokal. Kode serta dokumentasi diambil terpisah saat pengguna memilih skrip. Untuk katalog sangat besar, pindahkan pencarian ke server dan ukur kebutuhan indeks.
- Respons daftar publik meminta cache CDN selama 30 detik serta pembaruan di latar selama 60 detik berikutnya. Ringkasan di browser dapat dipakai ulang selama 90 detik. Detail yang baru dibuka tersimpan maksimum 20 detik di memori. Endpoint kode lengkap, sesi, antrean, dan daftar pribadi menggunakan `private, no-store`.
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
- Jika login gagal, periksa domain utama, callback, Client ID, Client Secret dan konfigurasi cookie. Jika panel tidak dapat diakses, periksa ID angka Owner dan peran akun. Deploy ulang setiap kali variabel lingkungan berubah. Jika database gagal dijangkau, pastikan `schema.sql` sudah dijalankan di branch Neon yang terhubung dengan Vercel.

## Referensi teknis

- [Region Vercel](https://vercel.com/docs/regions) dan [region Neon](https://neon.com/docs/introduction/regions)
- [Cache CDN Vercel](https://vercel.com/docs/caching/cdn-cache) dan [Neon Scale to Zero](https://neon.com/docs/introduction/scale-to-zero)
- [Driver serverless Neon](https://neon.com/docs/serverless/serverless-driver) dan [GitHub OAuth Apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
- [Discord](https://docs.discord.com/developers/resources/guild), [WhatsApp Cloud API](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/) dan [Telegram Bot API](https://core.telegram.org/bots/api) 

