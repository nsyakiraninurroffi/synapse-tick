import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page text-center">
      <h1 className="text-2xl font-bold">Halaman tidak ditemukan</h1>
      <Link href="/" className="btn-primary mt-4">Lihat daftar event</Link>
    </div>
  );
}
