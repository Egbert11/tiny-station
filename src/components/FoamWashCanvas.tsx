import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';

interface FoamWashCanvasProps {
  onScrubProgress: (amount: number) => void;
}

export function FoamWashCanvas({ onScrubProgress }: FoamWashCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrubbingRef = useRef(false);
  const strokesRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Paint thick bubbly foam & brown mud blobs over windshield
    ctx.fillStyle = 'rgba(240, 249, 255, 0.86)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 42; i++) {
      const bx = Math.random() * canvas.width;
      const by = Math.random() * canvas.height;
      const br = 24 + Math.random() * 44;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(146, 64, 14, 0.6)' : 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  const wipeAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    strokesRef.current += 1;
    if (strokesRef.current % 4 === 0) {
      onScrubProgress(10);
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubbingRef.current = true;
    wipeAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!scrubbingRef.current) return;
    wipeAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    scrubbingRef.current = false;
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-10 flex flex-col items-center">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="h-full w-full touch-none cursor-pointer"
      />
      <div className="pointer-events-none absolute top-16 rounded-full bg-sky-500/95 px-6 py-2 text-lg font-black text-white shadow-xl">
        🫧 用手把玻璃上的泡泡擦干净！
      </div>
    </div>
  );
}
