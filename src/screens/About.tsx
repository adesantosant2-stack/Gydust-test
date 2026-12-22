import { Link } from "react-router-dom";

export default function AboutScreen() {
  return (
    <div>
      <header className="about-hero">
        <h1>Nonton anime dari sumbermu sendiri, tanpa iklan dan tanpa akun.</h1>
        <p>
          Gydust adalah aplikasi pribadi untuk Android. Katalognya rapi, pemutarnya sederhana, dan semua datamu tinggal di HP, dengan cadangan opsional ke Google Drive milikmu sendiri.
        </p>
        <Link to="/" className="btn btn-primary btn-lg">
          Buka Beranda
        </Link>
      </header>

      <section className="about-section" aria-label="Masalah yang dijawab">
        <h2>Kenapa Gydust ada</h2>
        <p>Aplikasi streaming anime gratis sering membuat pengalaman menonton terasa ramai dan rapuh.</p>
        <p>Iklan dan kunci episode memotong tontonan. Ganti email atau keluar akun, riwayat dan langganan bisa hilang. Lalu ada minigame, chat global, dan klan yang tidak ada hubungannya dengan menonton.</p>
      </section>

      <section className="about-section" aria-label="Cara kerja">
        <h2>Tiga langkah</h2>
        <ol className="steps">
          <li>Cari judul di katalog publik, lalu buka detailnya.</li>
          <li>Tekan Ikuti untuk menyimpannya di daftar tonton dan menerima info episode baru.</li>
          <li>Tambahkan tautan video milikmu (.m3u8 atau .mp4). Posisi tontonan tersimpan otomatis.</li>
        </ol>
      </section>

      <section className="about-section" aria-label="Fitur">
        <h2>Yang kamu dapat</h2>
        <div className="feature-grid">
          <div className="feature-card">
            <h3>Tanpa iklan dan tanpa akun</h3>
            <p>Tidak ada iklan, koin, atau langganan. Tidak perlu mendaftar.</p>
          </div>
          <div className="feature-card">
            <h3>Lanjut menonton</h3>
            <p>Posisi terakhir disimpan tiap beberapa detik. Pilih kartu di Beranda untuk melanjutkan.</p>
          </div>
          <div className="feature-card">
            <h3>Daftar tonton dan pembaruan</h3>
            <p>Ikuti judul, lalu lihat episode barunya di halaman Pembaruan.</p>
          </div>
          <div className="feature-card">
            <h3>Jadwal rilis lokal</h3>
            <p>Jadwal tujuh hari ke depan, dikelompokkan memakai zona waktu perangkatmu.</p>
          </div>
          <div className="feature-card">
            <h3>Rak offline</h3>
            <p>Tandai episode agar tautannya tersimpan di rak offline dan mudah dibuka lagi.</p>
          </div>
          <div className="feature-card">
            <h3>Cadangan data</h3>
            <p>Ekspor dan impor seluruh data sebagai satu file JSON, atau sinkronkan ke Google Drive milikmu.</p>
          </div>
        </div>
      </section>

      <section className="about-section" aria-label="Harga">
        <h2>Harga</h2>
        <p>Gratis. Gydust dibuat untuk pemakaian pribadi. Tidak ada langganan, koin, atau pembelian di dalam aplikasi.</p>
      </section>

      <section className="about-section faq" aria-label="Pertanyaan umum">
        <h2>Pertanyaan umum</h2>
        <details>
          <summary>Apakah Gydust menyediakan video anime?</summary>
          <p>Tidak. Gydust menampilkan data katalog publik dan memutar tautan video yang kamu tambahkan sendiri. Pakai sumber yang kamu punya hak untuk tonton.</p>
        </details>
        <details>
          <summary>Apakah dataku dikirim ke server?</summary>
          <p>Tidak. Daftar tonton, riwayat, sumber, dan pengaturan disimpan di perangkat ini. Jika kamu menyambungkan Google Drive, aplikasi menyimpan satu file gydust.json di Drive milikmu sendiri. Aplikasi hanya membaca katalog publik dari AniList.</p>
        </details>
        <details>
          <summary>Kenapa satu episode punya beberapa sumber?</summary>
          <p>Kamu bisa menyimpan lebih dari satu tautan per episode. Pindah sumber kalau tautan pertama tidak bisa diputar.</p>
        </details>
        <details>
          <summary>Apakah ada notifikasi push?</summary>
          <p>Belum. Episode baru dari judul yang kamu ikuti muncul di halaman Pembaruan, dengan penanda di ikon lonceng.</p>
        </details>
      </section>
    </div>
  );
}
