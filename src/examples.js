export const examples = {
  'discord-tickets': {
    files: [
      {
        path: 'bot.mjs',
        text: "import {Client,GatewayIntentBits,ChannelType,MessageFlags} from 'discord.js'\n\nconst {DISCORD_TOKEN,GUILD_ID,STAFF_ROLE_ID}=process.env\nif(!DISCORD_TOKEN||!GUILD_ID||!STAFF_ROLE_ID)throw Error('Lengkapi .env')\nconst bot=new Client({intents:[GatewayIntentBits.Guilds]})\nconst active=new Set()\nbot.once('clientReady',async()=>{\n  const guild=await bot.guilds.fetch(GUILD_ID)\n  const role=await guild.roles.fetch(STAFF_ROLE_ID)\n  if(!role||role.id===guild.id)throw Error('Periksa STAFF_ROLE_ID')\n  await guild.commands.create({name:'tiket',description:'Buka kanal bantuan pribadi'})\n  console.log('Perintah /tiket siap.')\n})\nbot.on('interactionCreate',async i=>{\n  if(!i.isChatInputCommand()||i.commandName!=='tiket'||i.guildId!==GUILD_ID)return\n  await i.deferReply({flags:MessageFlags.Ephemeral})\n  const user=i.user.id\n  if(active.has(user))return i.editReply('Tiket sedang dibuat.')\n  active.add(user)\n  try {\n    const staff=await i.guild.roles.fetch(STAFF_ROLE_ID)\n    if(!staff||staff.id===GUILD_ID)throw Error('Role tidak valid')\n    const name='tiket-'+user\n    const allow=['ViewChannel','SendMessages','ReadMessageHistory']\n    const channel=i.guild.channels.cache.find(c=>c.name===name&&c.topic===name)\n      || await i.guild.channels.create({\n        name,topic:name,type:ChannelType.GuildText,\n        permissionOverwrites:[\n          {id:GUILD_ID,deny:['ViewChannel']},\n          ...[user,bot.user.id,staff.id].map(id=>({id,allow}))\n        ]\n      })\n    await i.editReply('Kanal bantuan: <#'+channel.id+'>')\n  }catch{await i.editReply('Gagal membuat tiket. Periksa izin bot dan role support.')}\n  finally{active.delete(user)}\n})\nbot.login(DISCORD_TOKEN)\n",
      },
    ],
    requires:
      'Gunakan Node.js 24 dan server uji Discord. Buat aplikasi bot di Discord Developer Portal lalu undang dengan cakupan bot dan applications.commands. Siapkan role support khusus. Aktifkan Developer Mode agar ID server dan role bisa disalin.',
    install:
      'Ekstrak ZIP dan buka folder `kode` lewat terminal. Siapkan dependensi berikut.\n\n```Terminal\nnpm init -y\nnpm install discord.js@14\n```',
    config:
      'Beri bot izin View Channels, Send Messages, Read Message History, Manage Channels dan Manage Roles. Letakkan role bot di atas role support. Simpan tiga nilai berikut di `.env` di samping `bot.mjs`. Gunakan token bot milikmu dan jangan unggah `.env`.\n\n``` .env\nDISCORD_TOKEN=isi_token_bot\nGUILD_ID=isi_id_server\nSTAFF_ROLE_ID=isi_id_role_support\n```',
    usage:
      'Jalankan proses dan tunggu pesan “Perintah /tiket siap.”\n\n```Terminal\nnode --env-file=.env bot.mjs\n```\n\nKetik `/tiket` sebagai anggota. Buka tautan yang muncul. Cek dari akun anggota lain bahwa kanal tersembunyi. Pemilik server dan administrator tetap memiliki akses. Untuk menutup tiket, staf yang berwenang dapat menghapus kanal secara manual.',
    help: 'Jika perintah tidak muncul, cek ID server dan undangan aplikasi. Jika tiket gagal dibuat, periksa posisi role serta izin bot. Jalankan hanya satu proses untuk server ini agar tiket tidak terduplikasi.',
  },
  'pixel-portfolio': {
    files: [
      {
        path: 'index.html',
        text: '<!doctype html>\n<html lang="id">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Portofolio Nara</title>\n<style>\n*{box-sizing:border-box}\nbody{margin:auto;max-width:860px;padding:7vh 6%;background:#faf7ff;color:#27153d;font:17px/1.65 monospace}\nbody.gelap{background:#1e192e;color:#fbf3ff}\nheader{display:flex;justify-content:space-between;align-items:center}\nbutton,article{background:#b5ffdb;color:#201b30;border:3px solid #2f1e42;box-shadow:5px 5px #8056cc;padding:14px;font:inherit}\nbutton{cursor:pointer;font-weight:bold}\nh1{font-size:clamp(36px,8vw,70px);line-height:1.12;margin-top:80px}\nsection{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:24px;margin:40px 0}\narticle:nth-child(2){background:#ffc6dc}\na{color:inherit}\n</style>\n<header><b>&lt;Nara /&gt;</b><button id="tema">Ganti tema</button></header>\n<main>\n<h1>Halo, aku Nara!</h1>\n<p>Aku membuat website dan ilustrasi pixel art.</p>\n<section aria-label="Galeri proyek">\n<article><h2>Pixel Garden</h2><p>Ilustrasi taman untuk layar ponsel.</p></article>\n<article><h2>Catatan</h2><p>Aplikasi jurnal pribadi.</p></article>\n</section>\n<a href="mailto:nara@example.com">Kirim email</a>\n</main>\n<script>\ndocument.querySelector(\'#tema\').onclick=()=>document.body.classList.toggle(\'gelap\')\n</script>\n</html>\n',
      },
    ],
    requires:
      'Siapkan browser modern dan editor teks. Semua gaya dan interaksi ada dalam satu berkas HTML.',
    install:
      'Ekstrak ZIP. Cari `index.html` di folder `kode`. Tidak ada paket tambahan yang perlu diinstal.',
    config:
      'Ganti nama Nara di judul dan header, deskripsi singkat, alamat email pada `mailto:` dan kedua kartu proyek. Untuk menambah karya, salin satu blok `<article>` ke dalam `<section>`.',
    usage:
      'Buka `index.html` di browser. Tekan “Ganti tema” dan coba ubah lebar jendela. Kartu menjadi satu kolom saat layar sempit. Untuk publikasi, unggah folder yang berisi `index.html` ke layanan hosting statis.',
    help: 'Jika browser hanya menampilkan kode, cek bahwa nama berkas berakhiran `.html` dan bukan `.txt`. Bila email tidak terbuka, atur aplikasi email bawaan di perangkat.',
  },
  'wa-reply': {
    files: [
      {
        path: 'webhook.mjs',
        text: "import http from 'node:http'\nimport {createHmac,timingSafeEqual} from 'node:crypto'\nconst {APP_SECRET,WA_TOKEN,VERIFY_TOKEN,WA_PHONE_ID,GRAPH_VERSION}=process.env\nif(![APP_SECRET,WA_TOKEN,VERIFY_TOKEN,WA_PHONE_ID,GRAPH_VERSION].every(Boolean))throw Error('Lengkapi .env')\nconst seen=new Set()\nconst replies=new Map([['harga','Harga paket mulai Rp25.000.'],['jam','Buka Senin–Jumat pukul 09.00–17.00 WIB.']])\nhttp.createServer(async(req,res)=>{\n  const url=new URL(req.url,'http://localhost')\n  const q=url.searchParams\n  if(url.pathname!=='/webhook')return res.writeHead(404).end()\n  if(req.method==='GET'){\n    if(q.get('hub.mode')==='subscribe'&&q.get('hub.verify_token')===VERIFY_TOKEN)\n      return res.writeHead(200,{'content-type':'text/plain'}).end(q.get('hub.challenge'))\n    return res.writeHead(403).end()\n  }\n  if(req.method!=='POST')return res.writeHead(405).end()\n  try{\n    let size=0\n    const chunks=[]\n    for await(const part of req){\n      if((size+=part.length)>1048576)return res.writeHead(413).end()\n      chunks.push(part)\n    }\n    const raw=Buffer.concat(chunks)\n    const a=Buffer.from('sha256='+createHmac('sha256',APP_SECRET).update(raw).digest('hex'))\n    const b=Buffer.from(req.headers['x-hub-signature-256']||'')\n    if(a.length!==b.length||!timingSafeEqual(a,b))return res.writeHead(403).end()\n    for(const entry of JSON.parse(raw).entry||[])for(const change of entry.changes||[]){\n      const v=change.value\n      if(v?.metadata?.phone_number_id!==WA_PHONE_ID)continue\n      for(const msg of v.messages||[]){\n        if(msg.type!=='text'||!msg.id||seen.has(msg.id))continue\n        const answer=replies.get(msg.text.body.trim().toLowerCase())||'Ketik harga atau jam untuk melihat informasi.'\n        const out=await fetch('https://graph.facebook.com/'+GRAPH_VERSION+'/'+WA_PHONE_ID+'/messages',{\n          method:'POST',headers:{Authorization:'Bearer '+WA_TOKEN,'Content-Type':'application/json'},\n          body:JSON.stringify({messaging_product:'whatsapp',to:msg.from,type:'text',text:{body:answer}}),\n          signal:AbortSignal.timeout(8000)\n        })\n        if(!out.ok)throw Error('Pengiriman gagal')\n        seen.add(msg.id)\n        if(seen.size>1000)seen.delete(seen.keys().next().value)\n      }\n    }\n    res.writeHead(200).end('OK')\n  }catch{res.writeHead(500).end()}\n}).listen(Number(process.env.PORT||3000))\n",
      },
    ],
    requires:
      'Siapkan Node.js 24, aplikasi Meta dengan WhatsApp Cloud API, nomor uji, penerima yang diizinkan, dan server Node dengan URL HTTPS publik. Contoh ini merespons pesan masuk saja.',
    install:
      'Ekstrak arsip dan masuk ke folder `kode`. Tidak ada paket eksternal. Buat `.env` di samping `webhook.mjs`.',
    config:
      'Isi nilai dari dasbor Meta. `WA_PHONE_ID` adalah ID nomor, bukan nomor telepon. Tentukan `VERIFY_TOKEN` acak milikmu dan gunakan nilai yang sama saat mendaftarkan webhook. Pakai versi Graph API yang aktif di aplikasimu, lengkap dengan awalan v.\n\n```.env\nAPP_SECRET=isi_rahasia_aplikasi\nWA_TOKEN=isi_token_akses\nVERIFY_TOKEN=isi_token_verifikasi\nWA_PHONE_ID=isi_id_nomor\nGRAPH_VERSION=isi_versi_dari_dasbor\nPORT=3000\n```',
    usage:
      'Jalankan server dan arahkan HTTPS ke port yang sesuai.\n\n```Terminal\nnode --env-file=.env webhook.mjs\n```\n\nDi dasbor Meta daftarkan `https://domainmu.example/webhook`, lakukan verifikasi, lalu berlangganan field `messages`. Kirim “harga” atau “jam” dari nomor uji. Ubah teks jawaban di variabel `replies`.',
    help: 'Jika verifikasi gagal, pastikan path dan token sama. Jika tidak ada balasan, cek masa berlaku token, ID nomor, versi Graph, dan langganan webhook. Riwayat pencegahan duplikat terbatas pada proses aktif. Gunakan penyimpanan persisten untuk layanan produksi.',
  },
  'telegram-notes': {
    files: [
      {
        path: 'bot.py',
        text: "import json, os, sqlite3, time\nfrom urllib.request import Request, urlopen\nfrom urllib.parse import urlencode\n\napi = 'https://api.telegram.org/bot' + os.environ['BOT_TOKEN'] + '/'\ndb = sqlite3.connect('notes.db')\ndb.execute('CREATE TABLE IF NOT EXISTS notes (chat INTEGER, note TEXT)')\ndef call(method, **fields):\n    req = Request(api + method, data=urlencode(fields).encode())\n    with urlopen(req, timeout=40) as r:\n        return json.load(r)['result']\n\noffset = 0\nwhile True:\n    try:\n        for update in call('getUpdates', offset=offset, timeout=25):\n            offset = update['update_id'] + 1\n            msg = update.get('message', {})\n            if msg.get('chat', {}).get('type') != 'private':\n                continue\n            chat = msg['chat']['id']\n            text = msg.get('text', '').strip()\n            result = 'Gunakan /simpan isi catatan atau /lihat'\n            if text.startswith('/simpan '):\n                with db:\n                    db.execute('INSERT INTO notes VALUES (?,?)', (chat, text[8:].strip()[:300]))\n                result = 'Catatan tersimpan (maksimal 300 karakter).'\n            elif text == '/lihat':\n                rows = db.execute('SELECT note FROM notes WHERE chat=? ORDER BY rowid DESC LIMIT 5', (chat,))\n                result = '\\n'.join(row[0] for row in rows) or 'Belum ada catatan.'\n            call('sendMessage', chat_id=chat, text=result)\n    except (OSError, KeyError, ValueError):\n        print('Periksa token dan koneksi. Mencoba lagi.')\n        time.sleep(5)\n",
      },
    ],
    requires:
      'Siapkan Python 3.11 atau lebih baru dan token bot dari @BotFather. Gunakan bot uji yang belum memiliki webhook aktif.',
    install:
      'Ekstrak arsip dan masuk ke folder `kode`. Pustaka HTTP dan SQLite yang diperlukan sudah tersedia di instalasi Python standar.',
    config:
      'Tentukan `BOT_TOKEN` melalui pengaturan rahasia layanan hosting. Di Bash, perintah ini meminta token tanpa menampilkannya di layar.\n\n```Terminal\nread -rs BOT_TOKEN\nexport BOT_TOKEN\n```',
    usage:
      'Mulai bot lalu buka obrolan pribadi dengannya.\n\n```Terminal\npython3 bot.py\n```\n\nKirim `/simpan Belajar Python`, lalu `/lihat`. Bot menampilkan maksimal lima catatan terakhir. Data disimpan di `notes.db` pada komputer yang menjalankan bot. Hindari menyimpan kata sandi atau informasi sensitif.',
    help: 'Jika terjadi konflik, hentikan proses bot lain dan pastikan tidak ada webhook aktif. Jika data hilang setelah restart, periksa apakah lokasi berkas database dapat ditulis dan tetap tersimpan.',
  },
  palette: {
    files: [
      {
        path: 'api.mjs',
        text: "import {createServer} from 'node:http'\nfunction shade(hex,factor){\n  return '#'+hex.match(/../g).map(pair=>{\n    const c=parseInt(pair,16)\n    const mixed=factor<0?c*(1+factor):c+(255-c)*factor\n    return Math.round(mixed).toString(16).padStart(2,'0')\n  }).join('')\n}\ncreateServer((req,res)=>{\n  const url=new URL(req.url,'http://localhost')\n  const hex=url.searchParams.get('hex')||''\n  res.setHeader('Content-Type','application/json')\n  if(req.method!=='GET'||url.pathname!=='/palette'||!/^[0-9a-f]{6}$/i.test(hex)){\n    res.writeHead(400).end(JSON.stringify({error:'Gunakan GET /palette?hex=6a40ed'}))\n    return\n  }\n  res.end(JSON.stringify({colors:[-.6,-.3,0,.3,.6].map(v=>shade(hex,v))}))\n}).listen(Number(process.env.PORT||3000),'127.0.0.1')\n",
      },
    ],
    requires: 'Siapkan Node.js 24 dan browser atau curl untuk menguji respons JSON secara lokal.',
    install:
      'Buka folder `kode` hasil ekstraksi. Server menggunakan modul HTTP bawaan Node.js sehingga tidak perlu memasang dependensi.',
    config:
      'Server menerima koneksi lokal pada port 3000. Tentukan variabel `PORT` bila ingin memakai port lain.',
    usage:
      'Jalankan server.\n\n```Terminal\nnode api.mjs\n```\n\nDi terminal lain, minta palet warna ungu. Hasilnya berisi array `colors` dengan dua warna lebih gelap, warna asal, dan dua warna lebih terang.\n\n```Terminal\ncurl "http://127.0.0.1:3000/palette?hex=6a40ed"\n```',
    help: 'Respons 400 menandakan parameter bukan enam digit HEX atau jalur keliru. Jangan menulis tanda `#` di URL. Jika port sibuk, ganti variabel PORT dan sesuaikan URL.',
  },
  'csv-convert': {
    files: [
      {
        path: 'convert.py',
        text: "import argparse, csv, json\nfrom pathlib import Path\n\ncli = argparse.ArgumentParser()\ncli.add_argument('source', type=Path)\ncli.add_argument('target', type=Path)\ncli.add_argument('--delimiter', default=',')\nargs = cli.parse_args()\nwith args.source.open(encoding='utf-8-sig', newline='') as source:\n    rows = csv.DictReader(source, delimiter=args.delimiter)\n    if not rows.fieldnames or len(set(rows.fieldnames)) != len(rows.fieldnames):\n        raise ValueError('Nama kolom harus ada dan unik')\n    result = list(rows)\n    if any(None in row or None in row.values() for row in result):\n        raise ValueError('Jumlah kolom tidak sesuai')\nwith args.target.open('x', encoding='utf-8') as target:\n    json.dump(result, target, ensure_ascii=False, indent=2)\nprint(len(result), 'baris tersimpan')\n",
      },
    ],
    requires:
      'Gunakan Python 3.11 atau lebih baru. Siapkan CSV kecil dengan satu baris nama kolom dan enkode UTF-8.',
    install:
      'Ekstrak proyek lalu pindah ke folder `kode`. Modul yang dibutuhkan adalah bagian dari Python standar.',
    config:
      'Buat `data.csv` di samping `convert.py`. Gunakan nama kolom unik.\n\n```data.csv\nnama,kota\nRaka,Bandung\nNara,Semarang\n```',
    usage:
      'Jalankan perintah berikut dan buka `hasil.json`. Dua baris menjadi dua objek dengan nilai string.\n\n```Terminal\npython3 convert.py data.csv hasil.json\n```',
    help: 'Jika `FileExistsError` muncul, pilih nama keluaran baru. Untuk CSV yang memakai titik koma, tambahkan opsi `--delimiter ";"` saat menjalankan skrip.',
  },
  pomodoro: {
    files: [
      {
        path: 'index.html',
        text: "<!doctype html>\n<html lang=\"id\">\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Fokus</title>\n<style>body{margin:15vh auto;text-align:center;font:20px system-ui;background:#1e1730;color:white}\noutput{display:block;font-size:clamp(60px,12vw,120px);font-variant-numeric:tabular-nums}\nbutton{background:#a9ffe3;color:#201835;font:inherit;padding:12px 20px;border:0;border-radius:14px;cursor:pointer;margin:5px}</style>\n<h1>Fokus</h1>\n<output>25:00</output>\n<button id=\"toggle\">Mulai</button><button id=\"reset\">Ulang</button>\n<script>\nconst durations=[25*60,5*60]\nconst toggle=document.querySelector('#toggle')\nlet phase=0,remaining=durations[0],end=0\nfunction draw(){\n  if(end){\n    remaining=Math.max(0,Math.ceil((end-Date.now())/1000))\n    if(!remaining){phase=1-phase;remaining=durations[phase];end=0}\n  }\n  document.querySelector('h1').textContent=phase?'Istirahat':'Fokus'\n  toggle.textContent=end?'Jeda':'Mulai'\n  document.querySelector('output').textContent=[Math.floor(remaining/60),remaining%60].map(x=>String(x).padStart(2,'0')).join(':')\n}\ntoggle.onclick=()=>{end=end?0:Date.now()+remaining*1000;draw()}\ndocument.querySelector('#reset').onclick=()=>{end=0;remaining=durations[phase];draw()}\nsetInterval(draw,250);draw()\n</script>\n</html>\n",
      },
    ],
    requires:
      'Siapkan browser yang mengaktifkan JavaScript. Timer dapat berjalan tanpa koneksi internet.',
    install: 'Ekstrak arsip dan buka folder `kode`. Aplikasi hanya memiliki satu berkas `index.html`.',
    config:
      'Ubah angka pada `durations` untuk mengganti lama fokus dan istirahat dalam detik. Nilai bawaan adalah 25 dan 5 menit.',
    usage:
      'Buka `index.html`, tekan Mulai. Pilih Jeda untuk menghentikan sementara atau Ulang untuk mengatur ulang sesi. Sesudah waktu habis, tekan Mulai untuk sesi berikutnya.',
    help: 'Jika timer kembali ke awal, pastikan tab tidak dimuat ulang. Status sesi hanya tersimpan selama halaman terbuka.',
  },
  'discord-roll': {
    files: [
      {
        path: 'dice.py',
        text: "import os, secrets, discord\nfrom discord import app_commands\n\nguild = discord.Object(id=int(os.environ['GUILD_ID']))\nclass Dice(discord.Client):\n    async def setup_hook(self):\n        await tree.sync(guild=guild)\n\nclient = Dice(intents=discord.Intents.default())\ntree = app_commands.CommandTree(client)\n@tree.command(name='dadu', description='Lempar satu dadu', guild=guild)\nasync def dice(i: discord.Interaction, sisi: app_commands.Range[int, 2, 100] = 6):\n    await i.response.send_message(f'Hasil d{sisi}: {secrets.randbelow(sisi)+1}')\n\nclient.run(os.environ['DISCORD_TOKEN'])\n",
      },
    ],
    requires:
      'Gunakan Python 3.11 atau lebih baru dan bot Discord khusus untuk server uji. Undang bot dengan cakupan bot dan applications.commands serta izin melihat kanal dan mengirim pesan.',
    install:
      'Masuk ke folder `kode` hasil ekstraksi, lalu jalankan perintah di lingkungan virtual Python yang aktif.\n\n```Terminal\npython3 -m pip install "discord.py>=2.4,<3"\n```',
    config:
      'Simpan ID server di variabel `GUILD_ID` dan token di `DISCORD_TOKEN`. Gunakan aplikasi khusus karena sinkronisasi ini menyesuaikan seluruh daftar perintah aplikasi di server tujuan.\n\n```Bash\nexport GUILD_ID=123456789012345678\nread -rs DISCORD_TOKEN\nexport DISCORD_TOKEN\n```',
    usage:
      'Mulai bot, lalu panggil `/dadu` di Discord. Gunakan opsi `sisi` untuk memilih bilangan dari 2 hingga 100.\n\n```Terminal\npython3 dice.py\n```',
    help: 'Jika perintah tidak muncul, cek ID server dan cakupan undangan. Jika modul tidak ditemukan, instal discord.py di lingkungan Python yang digunakan untuk memulai bot.',
  },
  readtime: {
    files: [
      {
        path: 'baca.mjs',
        text: "import {readFile} from 'node:fs/promises'\nconst [file,speed='200']=process.argv.slice(2)\nif(!file||!Number.isFinite(Number(speed))||Number(speed)<=0)throw Error('Gunakan node baca.mjs tulisan.txt 200')\nconst words=(await readFile(file,'utf8')).match(/\\S+/gu)?.length||0\nconsole.log(words+' kata, sekitar '+Math.ceil(words/Number(speed))+' menit.')\n",
      },
    ],
    requires: 'Siapkan Node.js 24 dan berkas artikel teks UTF-8 yang dapat dibaca oleh akunmu.',
    install:
      'Ekstrak ZIP lalu buka terminal di folder `kode`. Skrip tidak membutuhkan dependensi tambahan.',
    config:
      'Buat `tulisan.txt` dan isi dengan paragraf percobaan. Angka terakhir pada perintah adalah kecepatan membaca dalam kata per menit.',
    usage:
      'Jalankan perintah berikut untuk melihat jumlah kata dan perkiraan waktu yang dibulatkan ke atas.\n\n```Terminal\nnode baca.mjs tulisan.txt 200\n```',
    help: 'Jika berkas tidak ditemukan, cek direktori aktif. Gunakan tanda kutip pada nama berkas yang mengandung spasi. Berikan kecepatan yang lebih besar dari nol.',
  },
}
