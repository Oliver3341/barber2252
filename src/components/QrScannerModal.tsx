'use client';

import { useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera } from 'lucide-react';

interface QrScannerModalProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

export default function QrScannerModal({ onScanSuccess, onClose }: QrScannerModalProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannedLock = useRef(false);

  useEffect(() => {
    const html5QrCode = new Html5Qrcode('qr-reader-container');
    scannerRef.current = html5QrCode;

    html5QrCode
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          if (scannedLock.current) return;
          scannedLock.current = true;
          html5QrCode.stop().catch(() => {});
          onScanSuccess(decodedText);
        },
        () => {}
      )
      .catch((err) => {
        console.error('Error iniciando cámara:', err);
      });

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [onScanSuccess]);

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-amber-400 font-bold">
          <Camera className="w-5 h-5" />
          <span>Escaneando Tarjeta...</span>
        </div>
        <button onClick={onClose} className="p-2 rounded-full bg-zinc-800 text-zinc-300 hover:text-white">
          <X className="w-6 h-6" />
        </button>
      </div>
      <div className="my-auto flex flex-col items-center">
        <div id="qr-reader-container" className="w-full max-w-xs aspect-square overflow-hidden rounded-3xl border-2 border-amber-500 shadow-[0_0_30px_rgba(245,158,11,0.3)] bg-zinc-900" />
        <p className="text-zinc-400 text-xs mt-4 text-center">Apunta la cámara trasera al código QR en el celular del cliente</p>
      </div>
      <button onClick={onClose} className="w-full py-3.5 rounded-xl bg-zinc-800 text-white font-semibold">Cancelar</button>
    </div>
  );
}
