import { useEffect, useRef, useState } from 'react';
import { inputClass, Button } from '../ui';

interface Props {
  onCode: (code: string) => void;
}

/** Live camera barcode reader, with a manual entry fallback. */
export default function BarcodeScanner({ onCode }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<'starting' | 'scanning' | 'error'>('starting');
  const [error, setError] = useState('');
  const [manual, setManual] = useState('');
  const onCodeRef = useRef(onCode);
  useEffect(() => {
    onCodeRef.current = onCode;
  });

  useEffect(() => {
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        const [{ createDetector }, media] = await Promise.all([
          import('../../lib/barcode'),
          navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          }),
        ]);
        stream = media;
        if (stopped) return;
        const video = videoRef.current!;
        video.srcObject = media;
        await video.play();
        const detector = createDetector();
        setStatus('scanning');

        const tick = async () => {
          if (stopped) return;
          try {
            if (video.readyState >= 2) {
              const codes = await detector.detect(video);
              const code = codes[0]?.rawValue;
              if (code && !stopped) {
                stopped = true;
                navigator.vibrate?.(50);
                onCodeRef.current(code);
                return;
              }
            }
          } catch {
            // A frame that can't be read: try the next one.
          }
          timer = setTimeout(tick, 150);
        };
        void tick();
      } catch (e) {
        if (stopped) return;
        const name = (e as Error).name;
        setStatus('error');
        setError(
          name === 'NotAllowedError'
            ? 'No hay permiso para usar la cámara. Puedes darlo en Ajustes del iPhone › Safari › Cámara, o escribir el código abajo.'
            : 'No se pudo abrir la cámara. Escribe el código de barras abajo.',
        );
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const digits = manual.replace(/\D/g, '');

  return (
    <div className="flex flex-col gap-4">
      {status !== 'error' ? (
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-black">
          <video ref={videoRef} className="size-full object-cover" playsInline muted autoPlay />
          <div className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-xl border-2 border-white/80" />
          <p className="absolute inset-x-0 bottom-2 text-center text-sm text-white/90">
            {status === 'starting' ? 'Abriendo la cámara…' : 'Apunta al código de barras'}
          </p>
        </div>
      ) : (
        <p role="alert" className="rounded-2xl bg-white/[0.05] p-3 text-sm text-neutral-300">
          {error}
        </p>
      )}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (digits.length >= 8) onCode(digits);
        }}
      >
        <input
          className={inputClass}
          inputMode="numeric"
          autoComplete="off"
          placeholder="O escribe el código"
          aria-label="Código de barras"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
        />
        <Button type="submit" disabled={digits.length < 8}>
          Buscar
        </Button>
      </form>
    </div>
  );
}
