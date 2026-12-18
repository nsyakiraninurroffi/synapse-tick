'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="page text-center">
      <h1 className="text-2xl font-bold">Halaman gagal dimuat</h1>
      <button className="btn-primary mt-4" onClick={reset}>Muat ulang</button>
    </div>
  );
}
