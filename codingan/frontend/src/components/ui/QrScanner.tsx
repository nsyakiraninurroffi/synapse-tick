'use client';

import jsQR from 'jsqr';
import { useEffect, useRef, useState } from 'react';

/** Pemindai QR dari kamera. Kode yang sama tidak dilaporkan dua kali dalam 5 detik. */
export function QrScanner({ onCode }: { onCode: (code: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const handler = useRef(onCode);
  handler.current = onCode;
  const [error, setError] = useState('');

  useEffect(() => {
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setInterval>;
    let stopped = false;
    const last = { code: '', at: 0 };
    const canvas = document.createElement('canvas');

    const scan = () => {
      const video = videoRef.current;
      if (!video?.videoWidth) return;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      context.drawImage(video, 0, 0);
      const image = context.getImageData(0, 0, canvas.width, canvas.height);
      const found = jsQR(image.data, image.width, image.height)?.data;
      if (!found || (found === last.code && Date.now() - last.at < 5000)) return;
      last.code = found;
      last.at = Date.now();
      handler.current(found);
    };

    if (!navigator.mediaDevices) {
      setError('Kamera hanya bisa dipakai lewat localhost atau https. Tempel kodenya secara manual.');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((media) => {
        if (stopped) return media.getTracks().forEach((t) => t.stop());
        stream = media;
        if (videoRef.current) videoRef.current.srcObject = media;
        timer = setInterval(scan, 250);
      })
      .catch(() => setError('Kamera tidak bisa dibuka. Izinkan akses kamera atau tempel kodenya.'));

    return () => {
      stopped = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return error ? (
    <p className="rounded-lg bg-brick-soft p-3 text-sm">{error}</p>
  ) : (
    <video ref={videoRef} autoPlay playsInline muted className="aspect-square w-full rounded-xl bg-black object-cover" />
  );
}

/** Kamera plus isian manual, dipakai di gate dan kasir. */
export function CodeInput({ onCode, label, disabled }: { onCode: (code: string) => void; label: string; disabled?: boolean }) {
  const [camera, setCamera] = useState(false);
  const [manual, setManual] = useState('');
  return (
    <div className="space-y-3">
      <button type="button" className="btn-secondary w-full" onClick={() => setCamera(!camera)}>{camera ? 'Matikan kamera' : 'Pindai dengan kamera'}</button>
      {camera && <QrScanner onCode={(code) => !disabled && onCode(code)} />}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (manual.trim()) onCode(manual.trim());
          setManual('');
        }}
      >
        <input className="input" aria-label={label} placeholder={label} value={manual} onChange={(e) => setManual(e.target.value)} />
        <button className="btn-primary" disabled={disabled || !manual.trim()}>Periksa</button>
      </form>
    </div>
  );
}
