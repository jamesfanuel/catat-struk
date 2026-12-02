# CatatStruk — Riwayat Versi & Fitur

---

## v1.0 — Rilis Awal (Core Expense & Google Sheets Sync)

Fitur unggulan yang menjadi fondasi CatatStruk:

- **Foto Struk & Hybrid AI / OCR Lokal**:
  - Ekstraksi otomatis nama toko, tanggal, kategori, metode pembayaran, rincian item, dan total Rupiah menggunakan **Gemini Vision API** (dengan *auto-fallback* multi-model).
  - Cadangan **OCR Lokal (`Tesseract.js` `ind+eng`)** langsung di browser jika API key tidak tersedia atau kuota limit.
  - Kompresi foto otomatis di browser (`HTML5 Canvas`) sebelum dikirim agar hemat kuota dan cepat diproses.
- **Sinkronisasi 2-Arah Google Sheets Pribadi**:
  - Mendukung mode **Privat / Restricted** (invite email bot Service Account) maupun **Publik / Editor** (Google Apps Script Bridge `Code.gs`).
  - Export rapi 1 item per baris dengan *merge cell* otomatis, format `"Rp "#,##0`, rumus `TOTAL`, serta *mirroring* 1:1 saat klik **Sync**.
- **Autentikasi, Enkripsi & Multi-Database**:
  - Registrasi & Login dengan verifikasi **OTP Email**, hashing `scrypt`, session token **HMAC-SHA256**, dan enkripsi field sensitif (`AES-256-GCM`).
  - Mendukung database **Supabase REST API**, **Neon Postgres**, serta *fallback* lokal (`db/users.json` & `db/transactions.json`) untuk development.
- **Split Bill & Tab Outstanding**:
  - Tag kepemilikan item ke teman (`@username`), hitung otomatis pajak & service charge per orang, dan kirim tagihan ke tab **Outstanding** teman.
- **Dashboard Analitik, Budget & Share Recap**:
  - Grafik pengeluaran per kategori (**Custom SVG Donut Chart**), filter periode bulanan/tahunan, batas anggaran bulanan, export CSV, dan **Share Recap** ke PNG / WhatsApp / X / Threads.
- **Mobile-First & PWA**:
  - Floating bottom navigation bar, Dark/Light Mode, lokasi pembelian (GPS / Google Maps), serta dukungan **PWA** (*Add to Home Screen*).

---

## v1.1 — Multi-Scan, Reimbursement & Planning Itinerary

Pembaruan produktivitas untuk kebutuhan tim, perjalanan dinas, dan pengelolaan klaim kantor:

- **Scan Multiple Struk (Batch Upload)**:
  - Bisa memilih dan mengunggah **beberapa foto struk sekaligus** dari galeri atau drag & drop.
  - Sistem memproses antrean struk satu per satu secara otomatis dengan indikator progres (*Struk 1 dari N*) dan langsung membuka form review tiap struk secara berurutan.
- **Reimbursement Tracker (Pengingat Klaim Kantor)**:
  - Opsi **Reimbursement** pada setiap struk untuk menandai pengeluaran yang akan dimintakan pengembalian dana ke kantor.
  - Status klaim (**Belum Diklaim** / **Sudah Diklaim**), ringkasan total dana siap reimburse, serta tab khusus **Reimburse** di Riwayat Struk agar tidak ada klaim yang terlewat.
- **Planning Itinerary & Timeline Biaya**:
  - Fitur perencanaan perjalanan/kegiatan dengan **timeline terstruktur per hari dan per jam**.
  - Rincian estimasi biaya per aktivitas/agenda yang otomatis dijumlahkan.
  - Pengaturan **Limit Budget Itinerary** dengan **peringatan (warning) otomatis** jika total estimasi biaya sudah mendekati limit (≥ 80%) atau melebihi limit (> 100%).
- **Peningkatan UX Login & Notifikasi**:
  - Animasi loading fullscreen saat verifikasi login/registrasi.
  - Google Sheet bersifat opsional saat login dengan tombol **Link Sheet** di menu bawah kiri untuk membuka panduan kapan saja.
  - Pusat notifikasi **Update Terbaru** yang muncul otomatis hingga user membaca sampai bawah dan menekan **OK**.
- **Social Share & Nearby Menu Finder**:
  - Tampilan feed visual bergaya Tumblr dengan foto tempat & makanan, filter hashtag kategori + menu, lokasi GPS, dan pengurutan berdasarkan rating/harga.
  - Bagikan rekomendasi langsung ke WhatsApp, salin caption ber-hashtag, atau buka di Google Maps.
- **Groups & Members (Eksklusif Maks. 50 Orang)**:
  - Buat grup (misal *Trip Bali*, *Tim Kantor*), beri nama grup, lalu invite anggota via email terdaftar (dibatasi maksimal 50 teman).
  - Aturan **kunci edit 1×24 jam** setelah grup dibentuk agar data Split Bill & Itinerary tetap aman dan konsisten.
  - Terintegrasi ke **Tagih Cepat ke Grup** pada struk dan **Itinerary Split Bill** (memisahkan agenda *Bayar Sendiri* vs *Split Bill* per orang).
- **Dashboard Desktop, Multi-Bahasa (`ID` ↔ `EN`) & Zero-Trust Security**:
  - Hamburger Sidebar/Drawer dengan route terdedikasi (`/`, `/itinerary`, `/social`) beserta animasi transisi halaman, tombol toggle Bahasa Indonesia / Inggris di kanan atas, serta 3 kategori fokus (`Daily Needs`, `Emergency`, `Self Reward`).
  - Middleware modular di `middleware/` dengan Rate Limiting, Progressive Throttling, Zero-Trust HMAC verification, Anti-CSRF, dan Security Headers.

---

## v1.2 — Social Journal Instagram-Style, 4 Bahasa & Keamanan Lanjutan

Pembaruan besar untuk pengalaman mobile, kolaborasi sosial, akurasi scan struk, dan keamanan akun:

- **Social Journal (Instagram-Style Feed & Riwayat Penulis)**:
  - Tampilan kartu bergaya Instagram yang ringkas di mobile dan rapi di web, lengkap dengan kategori **Food & Beverage**, **Hobby & Creative**, **Travel & Staycation**, **Hidden Gems**, **Wellness**, serta **Thrift & Shop**.
  - Riwayat penulis (`@username` stories bar & header post) — klik user mana saja untuk melihat seluruh postingan yang pernah dibuat user tersebut.
  - Opsi langsung **Bagikan ke Social Journal** setelah mencatat/scan struk untuk menulis ulasan tempat terkait.
- **4 Bahasa (`EN`, `ID`, `JP`, `ES`) & Dropdown Bahasa**:
  - Default bahasa Inggris (`EN`) dengan dropdown pemilih bahasa langsung (Inggris, Indonesia, Jepang, Spanyol) beserta notifikasi toast dan modal pembaruan multi-bahasa.
- **Onboarding Tour Guide Pertama Kali**:
  - Panduan interaktif saat aplikasi pertama kali dibuka yang menjelaskan asal-usul **CatatStruk** dari Indonesia, arti mencatat & memecah struk (*split bill*), serta pencatatan piutang reimbursement kantor.
- **Kategori Baru & "Utility" Custom Per User**:
  - Kategori baru **Food n Beverages**, **Self Reward**, **Emergency**, dan **Utility** (*free text* pribadi per user yang tidak terlihat oleh user lain).
- **Perbaikan Akurasi Scan Qty & UX Dashboard**:
  - Rekonsiliasi otomatis harga baris (`qty × harga satuan`) saat scan struk agar total selalu sesuai dengan nominal struk.
  - Sticky header di Dashboard web (dengan tombol cepat **Upload** & **Manual** khusus di Dashboard), bottom navigation bar yang nyaman di mobile, filter **Top Merchants** (*Total Expenses* vs *Total Visits*), tab **Day 1 / Day 2** dengan subtotal harian di Itinerary, pagination tetap di bawah, serta tanda **Reimburse / Outstanding** sekali klik tanpa modal.
- **Keamanan Password & Kunci Halaman**:
  - Tombol **Seen / Unseen** (ikon mata) di semua input password & API key.
  - Kunci keamanan otomatis saat membuka Dashboard atau ketika browser idle lebih dari **15 menit**, serta penguncian otomatis setelah **5x salah password** (jeda tunggu mulai 5 detik dan berlipat 2x tiap salah) yang dibuka melalui verifikasi **OTP Email**.
- **Friend List, Multi-Group & Social Level**:
  - Grup default **Umum** bebas diedit tanpa batas waktu 24 jam dan anggota dapat di-assign ke **banyak grup sekaligus** (aturan kunci edit 1×24 jam berlaku setelah masuk grup bernama khusus).
  - Daftar **Friend List** terdedikasi dengan sorting berdasarkan **awal mulai berteman** (terlama/terbaru), **Social Level**, maupun nama.
  - Fitur **Social Level** (`Lv.1`–`Lv.5`) yang menghitung seberapa sering teman berinteraksi lewat Split Bill maupun transaksi lainnya.
- **Filter Periode Quarter & Multi-Bulan**:
  - Filter periode di Dashboard mendukung pemilihan **banyak bulan sekaligus** (Select All / Clear All), pengelompokan per **Quarter (`Q1`–`Q4`)** 3 bulan per baris, serta tombol **Terapkan / Apply**.

---

## v1.3 — Quarter Badge Streak, Analitik Kategori & Periode Dinamis

Pembaruan sistem kedisiplinan anggaran, analitik pengeluaran, dan tampilan toko:

- **Quarter Badge Streak & Notifikasi Batas Anggaran**:
  - Badge dihitung **per tahun berjalan** sesuai tahun pada dropdown periode yang dipilih (**`Total Badge (YYYY): X/4`**), lengkap dengan informasi **berapa bulan lagi** yang dibutuhkan untuk mendapatkan +1 Badge berikutnya.
  - Dapatkan **+1 Badge Streak** setiap kali berhasil menjaga pengeluaran **3 bulan berturut-turut (1 quarter) di bawah batas anggaran per bulan**.
  - Jika pada bulan/quarter berikutnya ada pengeluaran yang **melebihi limit bulanan 1x saja**, streak terputus dan **jumlah Badge Streak tahun tersebut langsung berkurang 1** (`min. 0`).
  - Dilengkapi **notifikasi peringatan over-budget** beranimasi serta **badge streak per tahun** tersimpan otomatis di data pengguna.
- **Rata-rata Periode, Tren Berjenjang & Analitik Kategori Interaktif**:
  - Pemilihan periode **Quarter**, **Tahunan**, maupun **Custom multi-bulan** menampilkan **rata-rata pengeluaran per bulan** sekaligus **total keseluruhan periode**, dibandingkan dengan **Batas Anggaran / Bulan**.
  - Perbandingan tren kini menghitung periode sebanding (tahun vs tahun sebelumnya, quarter vs quarter sebelumnya seperti `Q2` vs `Q1` dan `Q1` vs `Q4` tahun sebelumnya) dengan warna berjenjang **Amber (`#F59E0B`)**, **Oranye (`#F97316`)**, dan **Merah (`#EF4444`)** serta `-` jika `0` vs `0`.
  - Diagram **Pengeluaran per Kategori** menampilkan nama kategori penuh, nominal, persentase, dan jumlah struk di tengah diagram; klik baris kategori di bawah untuk melihat rincian struknya.
- **Daftar Toko Terkonsolidasi di Toko Teratas**:
  - Seluruh riwayat toko, pencarian, dan detail tanggal kunjungan + rincian item yang dibeli kini menyatu langsung di kartu **Toko Teratas** di Dashboard.
