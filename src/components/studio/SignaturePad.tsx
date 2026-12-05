'use client';

import React, { useEffect, useRef, useState } from 'react';

interface SignaturePadProps {
  signatureDataUrl: string | null;
  onChange: (dataUrl: string | null) => void;
}

export function SignaturePad({ signatureDataUrl, onChange }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (signatureDataUrl) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = signatureDataUrl;
    }
  }, [signatureDataUrl]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    ctx.strokeStyle = '#2f3b2b';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawing) return;
    setDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      onChange(canvas.toDataURL('image/png'));
    }
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    onChange(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <label htmlFor="proposal-signature" className="text-xs font-medium uppercase tracking-[0.16em] text-ink-soft">
          Client sign-off
        </label>
        <button
          type="button"
          onClick={clearPad}
          className="text-xs text-ink-soft underline underline-offset-4 can-hover:hover:text-ink"
        >
          Clear signature
        </button>
      </div>
      <div className="mt-2 overflow-hidden rounded-[var(--radius)] border border-line bg-ivory">
        <canvas
          id="proposal-signature"
          ref={canvasRef}
          width={560}
          height={140}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label="Draw your signature here"
          className="h-28 w-full touch-none cursor-crosshair"
        />
      </div>
      <p className="mt-1.5 text-xs text-ink-soft">
        {signatureDataUrl ? 'Signature recorded on brief.' : 'Sign above with your mouse or finger.'}
      </p>
    </div>
  );
}
