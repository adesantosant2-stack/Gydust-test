import { useState } from "react";
import { Button, Chip, EmptyState, ErrorState, PosterCard, ProgressBar } from "../components/ui";
import { toast } from "../lib/toast";

const SAMPLE = [
  { id: 1, title: "Contoh judul panjang untuk menguji dua baris teks kartu poster", cover: "", score: 84 },
  { id: 2, title: "Contoh kedua", cover: "", score: 91 },
];

export default function DesignScreen() {
  const [picked, setPicked] = useState(true);
  return (
    <div>
      <h1 className="page-title">Sistem desain Gydust</h1>
      <p className="page-sub">Komponen dasar dengan token dari replica/design/tokens.json.</p>

      <section className="design-block" aria-label="Tombol">
        <h2>Button</h2>
        <div className="row">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
        </div>
        <div className="row">
          <Button size="sm">Kecil</Button>
          <Button size="lg">Besar</Button>
          <Button disabled>Nonaktif</Button>
          <Button loading>Memuat</Button>
        </div>
      </section>

      <section className="design-block" aria-label="Chip">
        <h2>Chip</h2>
        <div className="row">
          <Chip pressed={picked} onClick={() => setPicked(true)}>
            Dipilih
          </Chip>
          <Chip pressed={!picked} onClick={() => setPicked(false)}>
            Tidak dipilih
          </Chip>
        </div>
      </section>

      <section className="design-block" aria-label="Kartu poster">
        <h2>PosterCard</h2>
        <div className="poster-grid" style={{ gridTemplateColumns: "repeat(2, 132px)" }}>
          {SAMPLE.map((a) => (
            <PosterCard key={a.id} anime={a} />
          ))}
        </div>
        <p className="hint">Kartu tanpa gambar memakai huruf awal judul sebagai cadangan.</p>
      </section>

      <section className="design-block" aria-label="Kemajuan">
        <h2>ProgressBar dan Skeleton</h2>
        <ProgressBar value={40} label="Contoh kemajuan 40 persen" />
        <div className="skeleton" style={{ height: 16, width: "70%" }} aria-hidden="true" />
        <div className="skeleton" style={{ height: 96 }} aria-hidden="true" />
      </section>

      <section className="design-block" aria-label="Keadaan kosong dan galat">
        <h2>EmptyState dan ErrorState</h2>
        <EmptyState title="Belum ada apa-apa" body="Ini contoh keadaan kosong dengan satu kalimat penjelas." />
        <ErrorState message="Contoh pesan galat yang ramah." onRetry={() => toast("Coba lagi ditekan", "info")} />
      </section>

      <section className="design-block" aria-label="Toast">
        <h2>Toast</h2>
        <div className="row">
          <Button variant="secondary" onClick={() => toast("Contoh pemberitahuan", "info")}>
            Info
          </Button>
          <Button variant="secondary" onClick={() => toast("Tersimpan", "success")}>
            Sukses
          </Button>
          <Button variant="secondary" onClick={() => toast("Gagal menyimpan", "error")}>
            Galat
          </Button>
        </div>
      </section>
    </div>
  );
}
