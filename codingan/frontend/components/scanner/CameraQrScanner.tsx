'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera,
  CameraOff,
  FlipHorizontal,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Volume2,
  VolumeX,
  Sparkles,
  Upload,
  Zap
} from 'lucide-react';
import { toast } from 'sonner';

// Optional dynamic import of jsQR to ensure no SSR issues
let jsQRModule: any = null;
if (typeof window !== 'undefined') {
  import('jsqr').then((m) => {
    jsQRModule = m.default || m;
  }).catch(() => {});
}

interface CameraQrScannerProps {
  onScan: (decodedText: string) => void;
  isActive?: boolean;
  title?: string;
  subtitle?: string;
  placeholderHint?: string;
  cooldownMs?: number;
}

export default function CameraQrScanner({
  onScan,
  isActive = true,
  title = 'Kamera Scanner QR Real-time',
  subtitle = 'Arahkan kamera ke QR Code tiket atau e-wallet pengunjung',
  placeholderHint = 'Pastikan QR Code berada di dalam kotak pemindai',
  cooldownMs = 1800,
}: CameraQrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  // Default to 'user' which is standard for laptop built-in webcams
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('user');
  const [hasSound, setHasSound] = useState(true);
  const [lastScannedTime, setLastScannedTime] = useState<number>(0);
  const [lastDecodedText, setLastDecodedText] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [hasCameraSupport, setHasCameraSupport] = useState(true);
  const [availableDevices, setAvailableDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

  // Enumerate available video devices (laptop camera, external webcams)
  useEffect(() => {
    if (typeof window !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices()
        .then((devices) => {
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          setAvailableDevices(videoInputs);
          if (videoInputs.length > 0 && !selectedDeviceId) {
            setSelectedDeviceId(videoInputs[0].deviceId);
          }
        })
        .catch(() => {});
    }
  }, [selectedDeviceId]);

  // Play synthesized crisp beep on successful QR detection
  const playBeep = useCallback(() => {
    if (!hasSound) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12); // E6 note

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch {
      // AudioContext could be blocked by autoplay policies
    }
  }, [hasSound]);

  // Start Camera Stream with laptop webcam resilience & fallback
  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setHasCameraSupport(false);
      setCameraError('Browser ini tidak mendukung akses kamera langsung (getUserMedia).');
      return;
    }

    try {
      // Stop previous stream if running
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      let mediaStream: MediaStream | null = null;

      // First attempt: use selected deviceId or facingMode
      try {
        const videoConstraints: MediaTrackConstraints = selectedDeviceId
          ? { deviceId: { exact: selectedDeviceId } }
          : {
              facingMode: facingMode,
              width: { ideal: 1280 },
              height: { ideal: 720 },
            };

        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });
      } catch (firstErr: any) {
        // Fallback for laptop cameras: generic video constraint without strict facingMode
        console.info('Attempting fallback to standard video stream for laptop camera...', firstErr);
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      if (!mediaStream) {
        throw new Error('Tidak dapat memperoleh stream video.');
      }

      streamRef.current = mediaStream;
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
      }
      setIsScanning(true);
    } catch (err: any) {
      console.warn('Camera access error:', err);
      let msg = 'Gagal mengakses kamera laptop.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Izin kamera ditolak. Berikan izin akses kamera di pengaturan browser Anda.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'Tidak ada perangkat webcam/kamera yang terdeteksi pada laptop ini.';
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        msg = 'Kamera laptop sedang digunakan oleh aplikasi lain.';
      }
      setCameraError(msg);
      setIsScanning(false);
    }
  }, [facingMode, selectedDeviceId]);

  // Stop Camera Stream
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
    setIsScanning(false);
  }, []);

  // Toggle Camera Facing Mode (Front / Back)
  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Trigger Instant Simulation Scan (for testing & demo purposes)
  const triggerSimulation = (mockData: string) => {
    playBeep();
    setLastDecodedText(mockData);
    onScan(mockData);
  };

  // Main QR Detection Loop
  useEffect(() => {
    if (!isActive) {
      stopCamera();
      return;
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [isActive, startCamera, stopCamera]);

  useEffect(() => {
    let animationFrameId: number;
    let isMounted = true;

    // Check BarcodeDetector native API
    const hasBarcodeDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window;
    let barcodeDetector: any = null;
    if (hasBarcodeDetector) {
      try {
        barcodeDetector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
      } catch {}
    }

    const scanFrame = async () => {
      if (!isMounted) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && video.readyState === video.HAVE_ENOUGH_DATA) {
        const now = Date.now();
        const canScan = now - lastScannedTime > cooldownMs;

        if (canScan) {
          let detectedValue: string | null = null;

          // 1. Try Native BarcodeDetector first (faster hardware acceleration)
          if (barcodeDetector) {
            try {
              const barcodes = await barcodeDetector.detect(video);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                detectedValue = barcodes[0].rawValue;
              }
            } catch {}
          }

          // 2. Fallback to jsQR canvas processing
          if (!detectedValue && canvas) {
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

              if (jsQRModule) {
                try {
                  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                  const code = jsQRModule(imageData.data, imageData.width, imageData.height, {
                    inversionAttempts: 'dontInvert',
                  });
                  if (code && code.data) {
                    detectedValue = code.data;
                  }
                } catch {}
              }
            }
          }

          // If QR was successfully detected
          if (detectedValue && detectedValue.trim() !== '') {
            setLastScannedTime(now);
            setLastDecodedText(detectedValue);
            playBeep();
            onScan(detectedValue);
          }
        }
      }

      animationFrameId = requestAnimationFrame(scanFrame);
    };

    animationFrameId = requestAnimationFrame(scanFrame);

    return () => {
      isMounted = false;
      cancelAnimationFrame(animationFrameId);
    };
  }, [cooldownMs, lastScannedTime, onScan, playBeep]);

  // Handle manual file upload QR scan
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          if (jsQRModule) {
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQRModule(imageData.data, imageData.width, imageData.height);
            if (code && code.data) {
              playBeep();
              setLastDecodedText(code.data);
              onScan(code.data);
              toast.success('QR Code dari gambar berhasil dipindai!');
              return;
            }
          }
        }
        toast.error('Tidak dapat menemukan QR Code valid pada gambar ini.');
      };
      img.src = URL.createObjectURL(file);
    } catch {
      toast.error('Gagal membaca file gambar.');
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[hsl(var(--border-subtle))] bg-black/40 backdrop-blur-xl shadow-2xl p-4 sm:p-6 space-y-4">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Camera className="w-4 h-4 text-brand-400 animate-pulse" />
            {title}
          </h3>
          <p className="text-xs text-[hsl(var(--text-muted))] mt-0.5">
            {subtitle}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Camera Device Selector if multiple webcams found */}
          {availableDevices.length > 1 && (
            <select
              value={selectedDeviceId}
              onChange={(e) => {
                setSelectedDeviceId(e.target.value);
                startCamera();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold border border-white/10 focus:outline-none cursor-pointer max-w-[150px] truncate"
            >
              {availableDevices.map((dev, idx) => (
                <option key={dev.deviceId || idx} value={dev.deviceId} className="bg-zinc-900 text-white">
                  {dev.label || `Kamera Laptop ${idx + 1}`}
                </option>
              ))}
            </select>
          )}

          {/* Audio Beep Toggle */}
          <button
            type="button"
            onClick={() => setHasSound(!hasSound)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title={hasSound ? 'Matikan Suara Beep' : 'Aktifkan Suara Beep'}
          >
            {hasSound ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-zinc-400" />}
          </button>

          {/* Flip Camera Toggle */}
          <button
            type="button"
            onClick={toggleFacingMode}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1 text-xs"
            title="Ganti Kamera (Depan / Belakang)"
          >
            <FlipHorizontal className="w-4 h-4 text-brand-400" />
            <span className="hidden sm:inline text-[11px] font-medium">
              {facingMode === 'environment' ? 'Kamera Belakang' : 'Kamera Laptop'}
            </span>
          </button>

          {/* Restart Camera */}
          <button
            type="button"
            onClick={startCamera}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Muat Ulang Kamera"
          >
            <RefreshCw className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* Main Video Viewport & Scanning Overlay */}
      <div className="relative w-full aspect-[4/3] max-h-[380px] sm:max-h-[440px] rounded-2xl overflow-hidden bg-zinc-950 border border-white/10 flex items-center justify-center">
        {/* Real-time Video Stream */}
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover"
          muted
          playsInline
        />

        {/* Hidden Canvas for Frame Processing */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Scanner Active Holographic Overlay */}
        {isScanning && !cameraError && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {/* Dark Vignette Mask */}
            <div className="absolute inset-0 bg-black/30" />

            {/* Target Reticle Box */}
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-2xl border-2 border-brand-400/60 shadow-[0_0_30px_rgba(60,215,240,0.3)] flex items-center justify-center">
              {/* Four Corner Accents */}
              <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-brand-400 rounded-tl-lg" />
              <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-brand-400 rounded-tr-lg" />
              <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-brand-400 rounded-bl-lg" />
              <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-brand-400 rounded-br-lg" />

              {/* Animated Laser Scanline */}
              <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-brand-400 to-transparent shadow-[0_0_12px_#52DCF3] animate-bounce"
                   style={{ animationDuration: '2s' }} />

              {/* Center Crosshair Hint */}
              <div className="absolute inset-0 flex items-center justify-center opacity-30">
                <div className="w-8 h-8 border border-white/40 rounded-full" />
              </div>
            </div>

            {/* Live Indicator Pill */}
            <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Kamera Real-time Aktif</span>
            </div>

            {/* Last Scanned Code Indicator */}
            {lastDecodedText && (
              <div className="absolute bottom-4 inset-x-4 max-w-sm mx-auto px-3 py-1.5 rounded-xl bg-emerald-500/20 backdrop-blur-md border border-emerald-500/40 text-center text-xs font-mono text-emerald-300 truncate">
                ✓ Terbaca: {lastDecodedText}
              </div>
            )}
          </div>
        )}

        {/* Error / Permission Guidance Overlay */}
        {cameraError && (
          <div className="absolute inset-0 z-10 p-6 flex flex-col items-center justify-center text-center bg-zinc-900/95 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <CameraOff className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white mb-1">
                Kamera Tidak Tersedia
              </h4>
              <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
                {cameraError}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={startCamera}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-[#03141A] text-xs font-bold transition-all shadow-lg flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Coba Sambungkan Lagi
              </button>
              <label className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer transition-all flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-brand-300" />
                <span>Upload Foto QR</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Quick Test / Demo Simulation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-300 font-medium">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>Simulasi Cepat (Demo):</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => triggerSimulation('TKT-VIP-SYNAPSE-001')}
            className="px-2.5 py-1 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/30 text-indigo-300 text-[10px] font-bold transition-all active:scale-95"
          >
            Tiket VIP
          </button>
          <button
            type="button"
            onClick={() => triggerSimulation('TKT-FESTIVAL-SYNAPSE-002')}
            className="px-2.5 py-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold transition-all active:scale-95"
          >
            Tiket Festival
          </button>
          <button
            type="button"
            onClick={() => triggerSimulation(JSON.stringify({ walletId: 'WLT-SYNAPSE-9912', nama: 'Nesya Kirani', saldo: 500000 }))}
            className="px-2.5 py-1 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 text-purple-300 text-[10px] font-bold transition-all active:scale-95"
          >
            E-Wallet 500K
          </button>
        </div>
      </div>

      {/* Footer Info & Upload QR Fallback */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1 text-xs text-[hsl(var(--text-muted))]">
        <p className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-brand-400 shrink-0" />
          <span>{placeholderHint}</span>
        </p>

        <label className="inline-flex items-center gap-1.5 text-brand-400 hover:text-brand-300 font-semibold cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5" />
          <span>Scan dari file gambar</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
}
