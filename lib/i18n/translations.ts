const idTranslations: Record<string, string> = Object.fromEntries([
  ["Notes below the prices", "Catatan di bawah harga"],
  ["Short explanations, such as revision rules. Keep them in step with the packages above.", "Penjelasan singkat, misalnya aturan revisi. Sesuaikan dengan paket di atas."],
  ["Note title", "Judul catatan"],
  ["Note text", "Isi catatan"],
  ["Add note", "Tambah catatan"],
  ["Note title (English)", "Judul catatan (Inggris)"],
  ["Note text (English)", "Isi catatan (Inggris)"],
  ["Package Prices", "Harga Paket"],
  ["The price cards on each service page. Changes appear there within a few seconds.", "Kartu harga di setiap halaman layanan. Perubahan tampil dalam beberapa detik."],
  ["Each package is one price card. The lowest price also appears in the Google title or description.", "Setiap paket menjadi satu kartu harga. Harga terendah juga tampil di judul atau deskripsi Google."],
  ["Each package is one price card.", "Setiap paket menjadi satu kartu harga."],
  ["Thesis and data analysis", "Skripsi dan olah data"],
  ["Design", "Desain"],
  ["Add package", "Tambah paket"],
  ["Package name", "Nama paket"],
  ["Starting price (Rp)", "Harga mulai (Rp)"],
  ["Numbers only, without dots.", "Angka saja, tanpa titik."],
  ["Price unit (optional)", "Satuan harga (opsional)"],
  ["e.g. per slide", "mis. per slide"],
  ["Short description", "Deskripsi singkat"],
  ["Timeline, revisions and warranty", "Pengerjaan, revisi, dan garansi"],
  ["e.g. Timeline", "mis. Pengerjaan"],
  ["e.g. 1–3 days", "mis. 1–3 hari"],
  ["Add detail", "Tambah rincian"],
  ["Checklist", "Daftar centang"],
  ["One point per line.", "Satu poin per baris."],
  ["Empty fields show the Indonesian text. If you change a text above, change it here too.", "Isian kosong memakai teks Indonesia. Kalau teks di atas diubah, ubah juga di sini."],
  ["Package name (English)", "Nama paket (Inggris)"],
  ["Price unit (English)", "Satuan harga (Inggris)"],
  ["Short description (English)", "Deskripsi singkat (Inggris)"],
  ["Checklist (English)", "Daftar centang (Inggris)"],
  ["Pages", "Halaman"],
  ["The FAQ, privacy policy and terms on your website. Changes appear there within a few seconds.", "Tanya jawab, kebijakan privasi, dan syarat layanan di website Anda. Perubahan tampil dalam beberapa detik."],
  ["Pages table not set up yet", "Tabel halaman belum disiapkan"],
  ["Run supabase/site-content.sql once in the Supabase SQL Editor, then refresh this page.", "Jalankan supabase/site-content.sql sekali di Supabase SQL Editor, lalu muat ulang halaman ini."],
  ["Could not load the pages", "Halaman gagal dimuat"],
  ["Choose a page", "Pilih halaman"],
  ["FAQ", "Tanya jawab (FAQ)"],
  ["Privacy policy", "Kebijakan privasi"],
  ["Terms of service", "Syarat layanan"],
  ["Shown on the home page and the services page.", "Tampil di beranda dan halaman Layanan."],
  ["Contact details are added at the end automatically.", "Kontak ditambahkan otomatis di bagian akhir."],
  ["Question", "Pertanyaan"],
  ["Answer", "Jawaban"],
  ["Add question", "Tambah pertanyaan"],
  ["Section title", "Judul bagian"],
  ["Section text", "Isi bagian"],
  ["Add section", "Tambah bagian"],
  ["Question (English)", "Pertanyaan (Inggris)"],
  ["Answer (English)", "Jawaban (Inggris)"],
  ["Section title (English)", "Judul bagian (Inggris)"],
  ["Section text (English)", "Isi bagian (Inggris)"],
  ["Leave an empty line to start a new paragraph.", "Kosongkan satu baris untuk memulai paragraf baru."],
  ["Not saved yet", "Belum disimpan"],
  ["Save page", "Simpan halaman"],
  ["English version (optional)", "Versi Inggris (opsional)"],
  ["Title", "Judul"],
  ["Title (English)", "Judul (Inggris)"],
  ["Description (English)", "Deskripsi (Inggris)"],
  ["Project story", "Cerita proyek"],
  ["Shown on the project page. Leave a field empty to hide it.", "Tampil di halaman proyek. Kosongkan isian yang tidak ingin ditampilkan."],
  ["Project type", "Jenis"],
  ["Project users", "Pengguna"],
  ["Technologies", "Teknologi"],
  ["e.g. Internal web app", "mis. Aplikasi web internal"],
  ["e.g. Admin, cashier", "mis. Admin, kasir"],
  ["Other technologies, separated by commas", "Teknologi lain, pisahkan dengan koma"],
  ["e.g. Prisma, Midtrans", "mis. Prisma, Midtrans"],
  ["What we built", "Yang kami kerjakan"],
  ["Add point", "Tambah poin"],
  ["Project Name (English)", "Nama Proyek (Inggris)"],
  ["Project type (English)", "Jenis (Inggris)"],
  ["Project users (English)", "Pengguna (Inggris)"],
  [
    "Previous",
    "Sebelumnya"
  ],
  [
    "Next",
    "Berikutnya"
  ],
  [
    "Every visit and click in this period, newest first",
    "Semua kunjungan dan klik di periode ini, terbaru di atas"
  ],
  [
    "Could not load recent activity. Refresh to try again.",
    "Aktivitas terbaru gagal dimuat. Muat ulang untuk mencoba lagi."
  ],
  [
    "7 days",
    "7 hari"
  ],
  [
    "30 days",
    "30 hari"
  ],
  [
    "90 days",
    "90 hari"
  ],
  [
    "Clicks per platform",
    "Klik per platform"
  ],
  [
    "How often each link was clicked in this period. Pick a platform to see its clicks per day.",
    "Berapa kali tiap link diklik di periode ini. Pilih platform untuk melihat kliknya per hari."
  ],
  [
    "All platforms",
    "Semua platform"
  ],
  [
    "Platform",
    "Platform"
  ],
  [
    "Share",
    "Porsi"
  ],
  [
    "Previous period",
    "Periode sebelumnya"
  ],
  [
    "Change",
    "Perubahan"
  ],
  [
    "Per 100 visits",
    "Per 100 kunjungan"
  ],
  [
    "Total",
    "Total"
  ],
  [
    "Show in the chart",
    "Tampilkan di grafik"
  ],
  [
    "Manage Links",
    "Kelola Link"
  ],
  [
    "Manage links",
    "Kelola link"
  ],
  [
    "The links on your public /links page. Changes appear there within a few seconds.",
    "Link di halaman publik /links. Perubahan tampil di sana dalam beberapa detik."
  ],
  [
    "View page",
    "Lihat halaman"
  ],
  [
    "Analytics",
    "Analitik"
  ],
  [
    "Add link",
    "Tambah link"
  ],
  [
    "Edit link",
    "Ubah link"
  ],
  [
    "Shown on the public /links page.",
    "Ditampilkan di halaman publik /links."
  ],
  [
    "Name",
    "Nama"
  ],
  [
    "Address (URL)",
    "Alamat (URL)"
  ],
  [
    "https:// for websites, mailto: for email, tel: for phone.",
    "https:// untuk website, mailto: untuk email, tel: untuk telepon."
  ],
  [
    "Icon",
    "Ikon"
  ],
  [
    "Analytics key",
    "Kunci analitik"
  ],
  [
    "Fixed, so past clicks stay counted.",
    "Tetap, agar klik lama tetap terhitung."
  ],
  [
    "Cannot be changed later.",
    "Tidak bisa diubah nanti."
  ],
  [
    "Subtitle (Indonesian)",
    "Subjudul (Indonesia)"
  ],
  [
    "Subtitle (English)",
    "Subjudul (Inggris)"
  ],
  [
    "Show on the /links page",
    "Tampilkan di halaman /links"
  ],
  [
    "Save changes",
    "Simpan perubahan"
  ],
  [
    "Hidden",
    "Disembunyikan"
  ],
  [
    "Deleted",
    "Dihapus"
  ],
  [
    "Hide",
    "Sembunyikan"
  ],
  [
    "Show",
    "Tampilkan"
  ],
  [
    "Move up",
    "Naikkan"
  ],
  [
    "Move down",
    "Turunkan"
  ],
  [
    "Delete this link?",
    "Hapus link ini?"
  ],
  [
    "Links table not set up yet",
    "Tabel link belum dibuat"
  ],
  [
    "Run supabase/link-hub.sql once in the Supabase SQL Editor, then refresh this page.",
    "Jalankan supabase/link-hub.sql sekali di Supabase SQL Editor, lalu muat ulang halaman ini."
  ],
  [
    "Could not load links",
    "Link gagal dimuat"
  ],
  [
    "No links yet. The page shows the built-in list until you add one.",
    "Belum ada link. Halaman memakai daftar bawaan sampai Anda menambahkan link."
  ],
  [
    "Name is required.",
    "Nama wajib diisi."
  ],
  [
    "Use lowercase letters, numbers and dashes only.",
    "Gunakan huruf kecil, angka, dan tanda hubung saja."
  ],
  [
    "Another link already uses this key.",
    "Kunci ini sudah dipakai link lain."
  ],
  [
    "Start with https://, mailto: or tel:.",
    "Awali dengan https://, mailto:, atau tel:."
  ],
  [
    "How many people open your /links page, which links they click, and when.",
    "Berapa orang membuka halaman /links, link mana yang diklik, dan kapan."
  ],
  [
    "Period",
    "Periode"
  ],
  [
    "1 year",
    "1 tahun"
  ],
  [
    "Export CSV",
    "Ekspor CSV"
  ],
  [
    "Analytics update not installed yet",
    "Pembaruan analitik belum dipasang"
  ],
  [
    "Unique visitors",
    "Pengunjung unik"
  ],
  [
    "Times /links was opened",
    "Jumlah /links dibuka"
  ],
  [
    "Different browser sessions",
    "Sesi browser yang berbeda"
  ],
  [
    "Link clicks \u00f7 page visits",
    "Klik link ÷ kunjungan halaman"
  ],
  [
    "Visitors who clicked",
    "Pengunjung yang mengklik"
  ],
  [
    "Visitors who clicked at least one link",
    "Pengunjung yang mengklik minimal satu link"
  ],
  [
    "vs previous period",
    "dibanding periode sebelumnya"
  ],
  [
    "New this period",
    "Baru di periode ini"
  ],
  [
    "No data before",
    "Belum ada data sebelumnya"
  ],
  [
    "Visits and clicks per day",
    "Kunjungan dan klik per hari"
  ],
  [
    "Hover or use the arrow keys to read a day (Jakarta time).",
    "Arahkan kursor atau pakai tombol panah untuk membaca tiap hari (waktu Jakarta)."
  ],
  [
    "Show as table",
    "Tampilkan sebagai tabel"
  ],
  [
    "Hide table",
    "Sembunyikan tabel"
  ],
  [
    "Share of all clicks, and the change against the previous period",
    "Porsi dari semua klik, dan perubahannya dibanding periode sebelumnya"
  ],
  [
    "No link clicks in this period.",
    "Belum ada klik link di periode ini."
  ],
  [
    "Busy hours",
    "Jam ramai"
  ],
  [
    "Visits and clicks by hour of the day",
    "Kunjungan dan klik per jam"
  ],
  [
    "Busiest hour:",
    "Jam paling ramai:"
  ],
  [
    "No activity yet in this period.",
    "Belum ada aktivitas di periode ini."
  ],
  [
    "Devices",
    "Perangkat"
  ],
  [
    "Page visits by screen size",
    "Kunjungan halaman menurut ukuran layar"
  ],
  [
    "No visits in this period.",
    "Belum ada kunjungan di periode ini."
  ],
  [
    "Where visitors come from",
    "Asal pengunjung"
  ],
  [
    "The site that sent them; \u201cdirect\u201d means typed, bookmarked or opened from an app",
    "Situs yang mengirim mereka; “langsung” berarti diketik, dari bookmark, atau dibuka dari aplikasi"
  ],
  [
    "Direct / app",
    "Langsung / aplikasi"
  ],
  [
    "Recent activity",
    "Aktivitas terbaru"
  ],
  [
    "Time",
    "Waktu"
  ],
  [
    "Event",
    "Kejadian"
  ],
  [
    "Link",
    "Link"
  ],
  [
    "Device",
    "Perangkat"
  ],
  [
    "Source",
    "Sumber"
  ],
  [
    "Click",
    "Klik"
  ],
  [
    "Visit",
    "Kunjungan"
  ],
  [
    "Loading\u2026",
    "Memuat…"
  ],
  [
    "No activity in this period.",
    "Belum ada aktivitas di periode ini."
  ],
  [
    "Mobile",
    "HP"
  ],
  [
    "Desktop",
    "Desktop"
  ],
  [
    "Tablet",
    "Tablet"
  ],
  [
    "Unknown",
    "Tidak diketahui"
  ],
  [
    "Link Analytics",
    "Analitik Link"
  ],
  [
    "Page visits",
    "Kunjungan halaman"
  ],
  [
    "Link clicks",
    "Klik link"
  ],
  [
    "Clicks on all links",
    "Klik pada semua link"
  ],
  [
    "Clicks per visit",
    "Klik per kunjungan"
  ],
  [
    "Per day",
    "Per hari"
  ],
  [
    "Visits",
    "Kunjungan"
  ],
  [
    "Clicks",
    "Klik"
  ],
  [
    "Refresh",
    "Muat ulang"
  ],
  [
    "Could not load analytics",
    "Analitik gagal dimuat"
  ],
  [
    "Check your connection and admin access, then refresh.",
    "Periksa koneksi dan akses admin, lalu muat ulang."
  ],
  [
    "Dashboard Overview",
    "Ringkasan Dasbor"
  ],
  [
    "Dashboard",
    "Dasbor"
  ],
  [
    "Admin Dashboard",
    "Dasbor Admin"
  ],
  [
    "Welcome back to DigiJockeys CMS",
    "Selamat datang kembali di CMS DigiJockeys"
  ],
  [
    "Monitor your business performance and manage your content.",
    "Pantau performa bisnis dan kelola konten Anda."
  ],
  [
    "Total Services",
    "Total Layanan"
  ],
  [
    "Available business services",
    "Layanan bisnis yang tersedia"
  ],
  [
    "Portfolio Projects",
    "Proyek Portofolio"
  ],
  [
    "Projects in your portfolio",
    "Proyek dalam portofolio Anda"
  ],
  [
    "Testimonials",
    "Testimoni"
  ],
  [
    "Customer testimonials",
    "Testimoni pelanggan"
  ],
  [
    "Recent Projects",
    "Proyek Terbaru"
  ],
  [
    "Overview of your latest portfolio projects.",
    "Ringkasan proyek portofolio terbaru Anda."
  ],
  [
    "View All",
    "Lihat Semua"
  ],
  [
    "Project Name",
    "Nama Proyek"
  ],
  [
    "Category",
    "Kategori"
  ],
  [
    "Status",
    "Status"
  ],
  [
    "Last Updated",
    "Terakhir Diperbarui"
  ],
  [
    "Services",
    "Layanan"
  ],
  [
    "Manage the services displayed on your DigiJockeys website.",
    "Kelola layanan yang ditampilkan di situs DigiJockeys Anda."
  ],
  [
    "Add Service",
    "Tambah Layanan"
  ],
  [
    "All Services",
    "Semua Layanan"
  ],
  [
    "Manage and monitor your business services.",
    "Kelola dan pantau layanan bisnis Anda."
  ],
  [
    "Search services...",
    "Cari layanan..."
  ],
  [
    "Service Name",
    "Nama Layanan"
  ],
  [
    "Last Updated",
    "Terakhir Diperbarui"
  ],
  [
    "Actions",
    "Tindakan"
  ],
  [
    "Edit Service",
    "Ubah Layanan"
  ],
  [
    "Add New Service",
    "Tambah Layanan Baru"
  ],
  [
    "Update your service information.",
    "Perbarui informasi layanan Anda."
  ],
  [
    "Add a new service to your DigiJockeys website.",
    "Tambahkan layanan baru ke situs DigiJockeys Anda."
  ],
  [
    "e.g. Web Development",
    "mis. Pengembangan Web"
  ],
  [
    "Describe your service...",
    "Jelaskan layanan Anda..."
  ],
  [
    "Save Changes",
    "Simpan Perubahan"
  ],
  [
    "Save Service",
    "Simpan Layanan"
  ],
  [
    "Delete Service?",
    "Hapus Layanan?"
  ],
  [
    "Are you sure you want to delete this service?",
    "Yakin ingin menghapus layanan ini?"
  ],
  [
    "Portfolio",
    "Portofolio"
  ],
  [
    "Manage and showcase your completed projects.",
    "Kelola dan tampilkan proyek yang telah selesai."
  ],
  [
    "Add Project",
    "Tambah Proyek"
  ],
  [
    "Total Projects",
    "Total Proyek"
  ],
  [
    "All portfolio projects",
    "Semua proyek portofolio"
  ],
  [
    "Published",
    "Dipublikasikan"
  ],
  [
    "Draft",
    "Draf"
  ],
  [
    "All Categories",
    "Semua Kategori"
  ],
  [
    "All Status",
    "Semua Status"
  ],
  [
    "Search projects...",
    "Cari proyek..."
  ],
  [
    "Filter by category",
    "Filter berdasarkan kategori"
  ],
  [
    "Filter by status",
    "Filter berdasarkan status"
  ],
  [
    "Edit Portfolio Project",
    "Ubah Proyek Portofolio"
  ],
  [
    "Add New Project",
    "Tambah Proyek Baru"
  ],
  [
    "Update your portfolio project information.",
    "Perbarui informasi proyek portofolio Anda."
  ],
  [
    "Add a new project to your DigiJockeys portfolio.",
    "Tambahkan proyek baru ke portofolio DigiJockeys Anda."
  ],
  [
    "Project Name",
    "Nama Proyek"
  ],
  [
    "Thumbnail URL",
    "URL Gambar Mini"
  ],
  [
    "Description",
    "Deskripsi"
  ],
  [
    "Describe this project...",
    "Jelaskan proyek ini..."
  ],
  [
    "Project URL",
    "URL Proyek"
  ],
  [
    "Save Project",
    "Simpan Proyek"
  ],
  [
    "Showing",
    "Menampilkan"
  ],
  [
    "of",
    "dari"
  ],
  [
    "projects",
    "proyek"
  ],
  [
    "No projects found",
    "Proyek tidak ditemukan"
  ],
  [
    "Try adjusting your search or filters.",
    "Coba ubah pencarian atau filter Anda."
  ],
  [
    "Customer Reviews",
    "Ulasan Pelanggan"
  ],
  [
    "Manage customer feedback, ratings, and written testimonials.",
    "Kelola masukan, penilaian, dan testimoni tertulis pelanggan."
  ],
  [
    "Add Review",
    "Tambah Ulasan"
  ],
  [
    "Total Reviews",
    "Total Ulasan"
  ],
  [
    "All customer reviews",
    "Semua ulasan pelanggan"
  ],
  [
    "Average Rating",
    "Nilai Rata-rata"
  ],
  [
    "Search reviews...",
    "Cari ulasan..."
  ],
  [
    "Customer Name",
    "Nama Pelanggan"
  ],
  [
    "Rating",
    "Penilaian"
  ],
  [
    "Review",
    "Ulasan"
  ],
  [
    "Date",
    "Tanggal"
  ],
  [
    "Add New Testimonial",
    "Tambah Testimoni Baru"
  ],
  [
    "Edit Testimonial",
    "Ubah Testimoni"
  ],
  [
    "Add a customer testimonial to your DigiJockeys website.",
    "Tambahkan testimoni pelanggan ke situs DigiJockeys Anda."
  ],
  [
    "Update your customer testimonial information.",
    "Perbarui informasi testimoni pelanggan Anda."
  ],
  [
    "Service Category",
    "Kategori Layanan"
  ],
  [
    "Testimonial Message",
    "Pesan Testimoni"
  ],
  [
    "Write the customer's testimonial...",
    "Tuliskan testimoni pelanggan..."
  ],
  [
    "Publication Status",
    "Status Publikasi"
  ],
  [
    "Select a rating between 1 and 5 stars.",
    "Pilih nilai antara 1 hingga 5 bintang."
  ],
  [
    "Save Testimonial",
    "Simpan Testimoni"
  ],
  [
    "Customer Proofs",
    "Bukti Pelanggan"
  ],
  [
    "Manage customer proofs",
    "Kelola bukti pelanggan"
  ],
  [
    "Upload and manage customer transaction and project evidence.",
    "Unggah dan kelola bukti transaksi serta proyek pelanggan."
  ],
  [
    "Upload Proof",
    "Unggah Bukti"
  ],
  [
    "Total Proofs",
    "Total Bukti"
  ],
  [
    "All uploaded evidence",
    "Semua bukti yang diunggah"
  ],
  [
    "Search proofs...",
    "Cari bukti..."
  ],
  [
    "Upload Customer Proof",
    "Unggah Bukti Pelanggan"
  ],
  [
    "Edit Customer Proof",
    "Ubah Bukti Pelanggan"
  ],
  [
    "Proof Date",
    "Tanggal Bukti"
  ],
  [
    "Proof Screenshot",
    "Gambar Bukti"
  ],
  [
    "Upload a screenshot of customer transactions, conversations, or completed projects.",
    "Unggah gambar transaksi, percakapan, atau proyek yang telah selesai."
  ],
  [
    "Update customer proof information and screenshot.",
    "Perbarui informasi dan gambar bukti pelanggan."
  ],
  [
    "Drag and drop your screenshot here",
    "Seret dan letakkan gambar bukti di sini"
  ],
  [
    "Or browse an image from your device",
    "Atau pilih gambar dari perangkat Anda"
  ],
  [
    "Select Image",
    "Pilih Gambar"
  ],
  [
    "Change Image",
    "Ganti Gambar"
  ],
  [
    "Maximum file size: 5MB",
    "Ukuran maksimum berkas: 5 MB"
  ],
  [
    "Only JPG, PNG, and WEBP images are allowed.",
    "Hanya gambar JPG, PNG, dan WEBP yang diperbolehkan."
  ],
  [
    "Image size must not exceed 5MB.",
    "Ukuran gambar tidak boleh lebih dari 5 MB."
  ],
  [
    "Please upload a customer proof image.",
    "Silakan unggah gambar bukti pelanggan."
  ],
  [
    "Save Proof",
    "Simpan Bukti"
  ],
  [
    "Settings",
    "Pengaturan"
  ],
  [
    "Manage your website configuration and business information.",
    "Kelola konfigurasi situs dan informasi bisnis Anda."
  ],
  [
    "General Information",
    "Informasi Umum"
  ],
  [
    "Manage your business identity and website information.",
    "Kelola identitas bisnis dan informasi situs Anda."
  ],
  [
    "Business Name",
    "Nama Bisnis"
  ],
  [
    "Tagline",
    "Slogan"
  ],
  [
    "Business Description",
    "Deskripsi Bisnis"
  ],
  [
    "Contact Information",
    "Informasi Kontak"
  ],
  [
    "Manage the contact details displayed on your website.",
    "Kelola informasi kontak yang ditampilkan di situs."
  ],
  [
    "Email Address",
    "Alamat Email"
  ],
  [
    "Phone Number",
    "Nomor Telepon"
  ],
  [
    "WhatsApp Number",
    "Nomor WhatsApp"
  ],
  [
    "Use international format without the + sign.",
    "Gunakan format internasional tanpa tanda +."
  ],
  [
    "Social Media",
    "Media Sosial"
  ],
  [
    "Connect your social media profiles.",
    "Hubungkan profil media sosial Anda."
  ],
  [
    "Instagram",
    "Instagram"
  ],
  [
    "SEO Settings",
    "Pengaturan SEO"
  ],
  [
    "Optimize your website for search engines.",
    "Optimalkan situs Anda untuk mesin pencari."
  ],
  [
    "Meta Title",
    "Judul Meta"
  ],
  [
    "Meta Description",
    "Deskripsi Meta"
  ],
  [
    "Keywords",
    "Kata Kunci"
  ],
  [
    "Separate keywords with commas.",
    "Pisahkan kata kunci dengan koma."
  ],
  [
    "Search Engine Preview",
    "Pratinjau Mesin Pencari"
  ],
  [
    "Website Configuration",
    "Konfigurasi Situs"
  ],
  [
    "Manage your website availability and maintenance settings.",
    "Kelola ketersediaan situs dan pengaturan pemeliharaan."
  ],
  [
    "Website Published",
    "Situs Dipublikasikan"
  ],
  [
    "Control whether your website is publicly available.",
    "Atur apakah situs Anda tersedia untuk publik."
  ],
  [
    "Maintenance Mode",
    "Mode Pemeliharaan"
  ],
  [
    "Save Changes",
    "Simpan Perubahan"
  ],
  [
    "Reset",
    "Atur Ulang"
  ],
  [
    "Settings saved to the website configuration.",
    "Pengaturan berhasil disimpan."
  ],
  [
    "My Profile",
    "Profil Saya"
  ],
  [
    "Manage your personal information and account security.",
    "Kelola informasi pribadi dan keamanan akun Anda."
  ],
  [
    "Personal Information",
    "Informasi Pribadi"
  ],
  [
    "Update your personal details and contact information.",
    "Perbarui data pribadi dan informasi kontak Anda."
  ],
  [
    "Full Name",
    "Nama Lengkap"
  ],
  [
    "Account Role",
    "Peran Akun"
  ],
  [
    "Administrator",
    "Administrator"
  ],
  [
    "Active Account",
    "Akun Aktif"
  ],
  [
    "Profile information has been saved.",
    "Informasi profil berhasil disimpan."
  ],
  [
    "Change Password",
    "Ubah Kata Sandi"
  ],
  [
    "Update your password to keep your account secure.",
    "Perbarui kata sandi untuk menjaga keamanan akun."
  ],
  [
    "Current Password",
    "Kata Sandi Saat Ini"
  ],
  [
    "New Password",
    "Kata Sandi Baru"
  ],
  [
    "Confirm New Password",
    "Konfirmasi Kata Sandi Baru"
  ],
  [
    "Password updated successfully.",
    "Kata sandi berhasil diperbarui."
  ],
  [
    "Password updated successfully",
    "Kata sandi berhasil diperbarui"
  ],
  [
    "Temporary Account Management",
    "Pengelolaan Akun"
  ],
  [
    "Profile details are stored in your administrator profile, and password changes are handled by Supabase Auth.",
    "Detail profil disimpan pada profil administrator, dan perubahan kata sandi ditangani oleh Supabase Auth."
  ],
  [
    "Dashboard",
    "Dasbor"
  ],
  [
    "Services",
    "Layanan"
  ],
  [
    "Testimonials",
    "Testimoni"
  ],
  [
    "Profile",
    "Profil"
  ],
  [
    "Workspace",
    "Ruang Kerja"
  ],
  [
    "Admin Dashboard",
    "Dasbor Admin"
  ],
  [
    "Welcome Back",
    "Selamat Datang Kembali"
  ],
  [
    "Sign in to your workspace and manage your DigiJockeys website.",
    "Masuk ke ruang kerja untuk mengelola situs DigiJockeys Anda."
  ],
  [
    "Admin Login",
    "Login Admin"
  ],
  [
    "Enter your credentials to continue.",
    "Masukkan kredensial untuk melanjutkan."
  ],
  [
    "Email Address",
    "Alamat Email"
  ],
  [
    "Password",
    "Kata Sandi"
  ],
  [
    "Forgot password?",
    "Lupa kata sandi?"
  ],
  [
    "Sign In",
    "Masuk"
  ],
  [
    "Signing in...",
    "Sedang masuk..."
  ],
  [
    "Back to website",
    "Kembali ke situs"
  ],
  [
    "Secure access for authorized administrators",
    "Akses aman untuk administrator yang berwenang"
  ],
  [
    "Notifications",
    "Notifikasi"
  ],
  [
    "Mark all as read",
    "Tandai semua telah dibaca"
  ],
  [
    "All caught up!",
    "Semua sudah terbaca!"
  ],
  [
    "You don't have any notifications.",
    "Tidak ada notifikasi."
  ],
  [
    "My Profile",
    "Profil Saya"
  ],
  [
    "Account Settings",
    "Pengaturan Akun"
  ],
  [
    "Logout",
    "Keluar"
  ],
  [
    "Logging out…",
    "Sedang keluar…"
  ],
  [
    "Cancel",
    "Batal"
  ],
  [
    "Save",
    "Simpan"
  ],
  [
    "Delete",
    "Hapus"
  ],
  [
    "Edit",
    "Ubah"
  ],
  [
    "Search",
    "Cari"
  ],
  [
    "Loading...",
    "Memuat..."
  ],
  [
    "No results found.",
    "Tidak ada hasil."
  ],
  [
    "Try again",
    "Coba lagi"
  ],
  [
    "Welcome to DigiJockeys CMS.",
    "Selamat datang di CMS DigiJockeys."
  ],
  [
    "New portfolio project",
    "Proyek portofolio baru"
  ],
  [
    "A new project has been added to your portfolio.",
    "Proyek baru telah ditambahkan ke portofolio."
  ],
  [
    "New testimonial",
    "Testimoni baru"
  ],
  [
    "A new customer testimonial is waiting for review.",
    "Testimoni pelanggan baru menunggu peninjauan."
  ],
  [
    "Service updated",
    "Layanan diperbarui"
  ],
  [
    "System information",
    "Informasi sistem"
  ],
  [
    "Yesterday",
    "Kemarin"
  ],
  [
    "5 minutes ago",
    "5 menit lalu"
  ],
  [
    "1 hour ago",
    "1 jam lalu"
  ],
  [
    "3 hours ago",
    "3 jam lalu"
  ],
  [
    "This field is required",
    "Bagian ini wajib diisi"
  ],
  [
    "Invalid email address",
    "Alamat email tidak valid"
  ],
  [
    "Image ready to upload",
    "Gambar siap diunggah"
  ],
  [
    "Remove proof image",
    "Hapus gambar bukti"
  ],
  [
    "Publication Status",
    "Status Publikasi"
  ],
  [
    "Published proofs can be displayed on your public website.",
    "Bukti yang dipublikasikan dapat ditampilkan di situs publik Anda."
  ],
  [
    "Loading, please wait...",
    "Memuat, harap tunggu..."
  ],
  [
    "DigiJockeys CMS",
    "CMS DigiJockeys"
  ],
  [
    "DigiJockeys CMS Notifications",
    "Notifikasi CMS DigiJockeys"
  ],
  [
    "Version 1.0.0",
    "Versi 1.0.0"
  ],
  [
    "Admin Navigation",
    "Navigasi Admin"
  ],
  [
    "Navigate between DigiJockeys admin pages.",
    "Navigasi halaman admin DigiJockeys."
  ],
  [
    "Admin",
    "Admin"
  ],
  [
    "Visible on public website",
    "Tampil di situs publik"
  ],
  [
    "Drafts",
    "Draf"
  ],
  [
    "Unpublished projects",
    "Proyek yang belum dipublikasikan"
  ],
  [
    "Unpublished reviews",
    "Ulasan yang belum dipublikasikan"
  ],
  [
    "Unpublished evidence",
    "Bukti yang belum dipublikasikan"
  ],
  [
    "All Projects",
    "Semua Proyek"
  ],
  [
    "Manage your portfolio projects and publication status.",
    "Kelola proyek portofolio dan status publikasinya."
  ],
  [
    "Project",
    "Proyek"
  ],
  [
    "Preview",
    "Pratinjau"
  ],
  [
    "All Customer Reviews",
    "Semua Ulasan Pelanggan"
  ],
  [
    "Search, filter, and manage customer feedback.",
    "Cari, saring, dan kelola masukan pelanggan."
  ],
  [
    "Customer",
    "Pelanggan"
  ],
  [
    "Service",
    "Layanan"
  ],
  [
    "Testimonial",
    "Testimoni"
  ],
  [
    "Based on all reviews",
    "Berdasarkan semua ulasan"
  ],
  [
    "All Customer Proofs",
    "Semua Bukti Pelanggan"
  ],
  [
    "Manage uploaded screenshots and customer evidence.",
    "Kelola gambar dan bukti pelanggan yang diunggah."
  ],
  [
    "Payment Proofs",
    "Bukti Pembayaran"
  ],
  [
    "Payment evidence uploaded",
    "Bukti pembayaran yang diunggah"
  ],
  [
    "Manage customer feedback, ratings, and written testimonials displayed on your website.",
    "Kelola masukan, penilaian, dan testimoni tertulis yang ditampilkan di situs."
  ],
  [
    "Written Reviews",
    "Ulasan Tertulis"
  ],
  [
    "Upload and manage customer chat screenshots, payment confirmations, and completed project evidence.",
    "Unggah dan kelola tangkapan layar percakapan, konfirmasi pembayaran, dan bukti proyek selesai."
  ],
  [
    "Chat Screenshots",
    "Tangkapan Layar Percakapan"
  ],
  [
    "Build Customer Trust",
    "Bangun Kepercayaan Pelanggan"
  ],
  [
    "Customer Reviews display feedback and ratings, while Customer Proofs showcase real project interactions and transaction evidence. Both can be managed independently.",
    "Ulasan Pelanggan menampilkan masukan dan penilaian, sedangkan Bukti Pelanggan menunjukkan interaksi proyek dan transaksi nyata. Keduanya dapat dikelola secara terpisah."
  ],
  [
    "Paste a publicly accessible image URL to preview the thumbnail.",
    "Tempel URL gambar publik untuk melihat pratinjau."
  ],
  [
    "Logo URL",
    "URL Logo"
  ],
  [
    "Public image URL for your business logo.",
    "URL publik untuk logo bisnis Anda."
  ],
  [
    "Favicon URL",
    "URL Favicon"
  ],
  [
    "Logo Preview",
    "Pratinjau Logo"
  ],
  [
    "Your business logo.",
    "Logo bisnis Anda."
  ],
  [
    "Temporarily display a maintenance page to visitors.",
    "Tampilkan halaman pemeliharaan kepada pengunjung untuk sementara."
  ],
  [
    "Enabled",
    "Aktif"
  ],
  [
    "Account role cannot be changed from this page.",
    "Peran akun tidak dapat diubah dari halaman ini."
  ],
  [
    "Password Requirements",
    "Persyaratan Kata Sandi"
  ],
  [
    "Use at least 8 characters. Choose a password that is difficult to guess.",
    "Gunakan minimal 8 karakter. Pilih kata sandi yang sulit ditebak."
  ],
  [
    "Account Information",
    "Informasi Akun"
  ],
  [
    "Overview of your administrator account.",
    "Ringkasan akun administrator Anda."
  ],
  [
    "Account Status",
    "Status Akun"
  ],
  [
    "Account Created",
    "Akun Dibuat"
  ],
  [
    "Last Login",
    "Login Terakhir"
  ],
  [
    "Not available yet",
    "Belum tersedia"
  ],
  [
    "Search projects...",
    "Cari proyek..."
  ],
  [
    "Search reviews...",
    "Cari ulasan..."
  ],
  [
    "Search proofs...",
    "Cari bukti..."
  ],
  [
    "e.g. Corporate Website",
    "mis. Situs Perusahaan"
  ],
  [
    "https://example.com/image.jpg",
    "https://contoh.com/gambar.jpg"
  ],
  [
    "https://example.com",
    "https://contoh.com"
  ],
  [
    "Describe your business...",
    "Jelaskan bisnis Anda..."
  ],
  [
    "Your business tagline",
    "Slogan bisnis Anda"
  ],
  [
    "Your website title",
    "Judul situs Anda"
  ],
  [
    "Describe your website for search engines...",
    "Jelaskan situs Anda untuk mesin pencari..."
  ],
  [
    "keyword one, keyword two, keyword three",
    "kata kunci satu, kata kunci dua, kata kunci tiga"
  ],
  [
    "All portfolio projects",
    "Semua proyek portofolio"
  ],
  [
    "All customer reviews",
    "Semua ulasan pelanggan"
  ],
  [
    "All uploaded evidence",
    "Semua bukti yang diunggah"
  ],
  [
    "Save Settings",
    "Simpan Pengaturan"
  ],
  [
    "Changes saved successfully.",
    "Perubahan berhasil disimpan."
  ],
  [
    "Failed to read the selected image.",
    "Gagal membaca gambar yang dipilih."
  ],
  [
    "Please select a valid image file.",
    "Pilih berkas gambar yang valid."
  ],
  [
    "Image size must be less than 2MB.",
    "Ukuran gambar harus kurang dari 2 MB."
  ],
  [
    "New password must contain at least 8 characters.",
    "Kata sandi baru harus terdiri dari minimal 8 karakter."
  ],
  [
    "New passwords do not match.",
    "Kata sandi baru tidak cocok."
  ],
  [
    "Please complete all password fields.",
    "Lengkapi semua bagian kata sandi."
  ],
  [
    "Full name is required.",
    "Nama lengkap wajib diisi."
  ],
  [
    "Email address is required.",
    "Alamat email wajib diisi."
  ],
  [
    "Password updated successfully.",
    "Kata sandi berhasil diperbarui."
  ],
  [
    "This account is not authorized as an administrator.",
    "Akun ini tidak memiliki izin administrator."
  ],
  ["Active", "Aktif"], ["Inactive", "Nonaktif"], ["Visible on public website", "Tampil di situs publik"], ["Unpublished projects", "Proyek yang belum dipublikasikan"], ["Unpublished reviews", "Ulasan yang belum dipublikasikan"], ["Unpublished evidence", "Bukti yang belum dipublikasikan"], ["All Projects", "Semua Proyek"], ["Manage your portfolio projects and publication status.", "Kelola proyek portofolio dan status publikasinya."], ["Project", "Proyek"], ["Preview", "Pratinjau"], ["All Customer Reviews", "Semua Ulasan Pelanggan"], ["Search, filter, and manage customer feedback.", "Cari, saring, dan kelola masukan pelanggan."], ["Customer", "Pelanggan"], ["Based on all reviews", "Berdasarkan semua ulasan"], ["All Customer Proofs", "Semua Bukti Pelanggan"], ["Manage uploaded screenshots and customer evidence.", "Kelola tangkapan layar dan bukti pelanggan yang diunggah."], ["Payment evidence uploaded", "Bukti pembayaran yang diunggah"], ["Written Reviews", "Ulasan Tertulis"], ["Chat Screenshots", "Tangkapan Layar Percakapan"], ["Build Customer Trust", "Bangun Kepercayaan Pelanggan"], ["Account Created", "Akun Dibuat"], ["November 1, 2026", "1 November 2026"], ["Last Login", "Login Terakhir"], ["Not available yet", "Belum tersedia"], ["Use at least 8 characters. Choose a password that is difficult to guess.", "Gunakan minimal 8 karakter. Pilih kata sandi yang sulit ditebak."], ["Temporarily display a maintenance page to visitors.", "Tampilkan halaman pemeliharaan kepada pengunjung untuk sementara."], ["JPG / PNG / WEBP", "JPG / PNG / WEBP"], ["Optional", "Opsional"], ["No portfolio projects yet.", "Belum ada proyek portofolio."], ["No services found.", "Layanan tidak ditemukan."], ["No reviews found.", "Ulasan tidak ditemukan."], ["No proofs found.", "Bukti tidak ditemukan."], ["No services yet", "Belum ada layanan"], ["No projects yet", "Belum ada proyek"], ["No reviews yet", "Belum ada ulasan"], ["No proofs yet", "Belum ada bukti"], ["Are you sure?", "Apakah Anda yakin?"], ["This action cannot be undone.", "Tindakan ini tidak dapat dibatalkan."], ["Delete Project?", "Hapus Proyek?"], ["Delete Review?", "Hapus Ulasan?"], ["Delete Proof?", "Hapus Bukti?"], ["Confirm", "Konfirmasi"], ["Close", "Tutup"], ["Remove", "Hapus"], ["Enter your full name", "Masukkan nama lengkap Anda"], ["Enter current password", "Masukkan kata sandi saat ini"], ["admin@example.com", "admin@contoh.com"]
  ]
);

export function translateText(value: string, language: 'en' | 'id'): string {
  if (language === 'en') return value;
  const trimmed = value.trim();
  const translated = idTranslations[trimmed];
  if (translated) return value.replace(trimmed, translated);
  const showing = trimmed.match(/^Showing (\d+) of (\d+) (.+)$/);
  if (showing) return `Menampilkan ${showing[1]} dari ${showing[2]} ${translateText(showing[3], 'id')}`;
  const rows = trimmed.match(/^Showing (\d+–\d+) of (\d+)$/);
  if (rows) return `Menampilkan ${rows[1]} dari ${rows[2]}`;
  const pages = trimmed.match(/^Page (\d+) of (\d+)$/);
  if (pages) return `Halaman ${pages[1]} dari ${pages[2]}`;
  const item = trimmed.match(/^(Move|Delete) item (\d+)( up| down)?$/);
  if (item) return `${item[1] === 'Move' ? 'Pindahkan' : 'Hapus'} poin ${item[2]}${item[3] === ' up' ? ' ke atas' : item[3] ? ' ke bawah' : ''}`;
  const unread = trimmed.match(/^You have (\d+) unread notifications$/);
  if (unread) return `Ada ${unread[1]} notifikasi belum dibaca`;
  return value;
}
