'use client';

import React, { useState, useRef, useEffect } from 'react';
import { DeliveryOrder } from '../lib/types';
import { useFurniRoute } from '../context/FurniRouteContext';
import {
  CheckCircle2,
  X,
  Camera,
  PenTool,
  ShieldCheck,
} from 'lucide-react';

interface ProofOfDeliveryModalProps {
  isOpen: boolean;
  order: DeliveryOrder;
  onClose: () => void;
  onDelivered: () => void;
}

export function ProofOfDeliveryModal({
  isOpen,
  order,
  onClose,
  onDelivered,
}: ProofOfDeliveryModalProps) {
  const { attachProofOfDelivery } = useFurniRoute();

  const [recipientName, setRecipientName] = useState(order.customerName);
  const [notes, setNotes] = useState('Delivered in mint condition, unboxed in living room. Verified with customer.');
  const [photoUrl, setPhotoUrl] = useState(
    'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80'
  );
  const [signatureDrawn, setSignatureDrawn] = useState(false);
  const [rating, setRating] = useState(5);
  const [isSuccessConfirmationOpen, setIsSuccessConfirmationOpen] = useState(false);
  const [deliveredTimestamp, setDeliveredTimestamp] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    if (isOpen && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    setSignatureDrawn(true);

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const handleClearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignatureDrawn(false);
  };

  const handleAutoSign = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'italic 28px "Brush Script MT", cursive, sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(recipientName || 'Customer Signature', 40, 65);
    setSignatureDrawn(true);
  };

  const handleConfirmDelivery = () => {
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setDeliveredTimestamp(timeNow);

    attachProofOfDelivery(order.id, {
      recipientName,
      notes,
      timestamp: timeNow,
      signatureUrl: 'verified_signature',
      photoUrl,
      receiverRating: rating,
    });

    setIsSuccessConfirmationOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Record Proof of Delivery (POD)
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                Order: {order.id} · {order.customerName}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccessConfirmationOpen ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-teal-500/20 text-teal-500 border border-teal-500/30 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <span className="text-xs uppercase font-extrabold tracking-widest text-teal-600 dark:text-teal-400">
                DELIVERY CONFIRMED & VERIFIED
              </span>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                Order {order.id} Delivered!
              </h3>
              <p className="text-xs text-slate-500">
                Customer: <strong>{recipientName}</strong> · Delivered at <strong>{deliveredTimestamp}</strong>
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Destination:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{order.area} ({order.deliveryAddress})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Item:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{order.itemDescription}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Retailer:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{order.shopName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer Rating:</span>
                <span className="font-semibold text-amber-500">★★★★★ 5.0 (Delighted)</span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/30 rounded-xl text-xs text-emerald-800 dark:text-emerald-300">
              Proof-of-delivery photos and digital signature automatically dispatched to shop owner and customer via SMS!
            </div>

            <button
              onClick={() => {
                setIsSuccessConfirmationOpen(false);
                onDelivered();
              }}
              className="w-full py-2.5 rounded-xl font-extrabold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md transition"
            >
              Continue Route
            </button>
          </div>
        ) : (
          <div className="p-5 overflow-y-auto space-y-4 text-xs">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Recipient / Receiver Name *
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-slate-500" />
                  <span>Delivery Photo Proof (Condition & Placement)</span>
                </label>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                  Photo Attached
                </span>
              </div>

              <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 h-32 bg-slate-100 dark:bg-slate-800">
                <img
                  src={photoUrl}
                  alt="Delivery Proof"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 to-transparent flex items-end p-2.5 justify-between">
                  <span className="text-[11px] text-white font-medium">
                    📍 {order.area} · Unboxing verified
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPhotoUrl(
                          'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=600&q=80'
                        )
                      }
                      className="px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900/80 text-[10px] font-semibold text-slate-800 dark:text-white hover:bg-white"
                    >
                      Living Room
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotoUrl(
                          'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80'
                        )
                      }
                      className="px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900/80 text-[10px] font-semibold text-slate-800 dark:text-white hover:bg-white"
                    >
                      Sofa Set
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5 text-slate-500" />
                  <span>Customer Digital Signature (Sign with finger / mouse)</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAutoSign}
                    className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold hover:underline"
                  >
                    Quick Sign
                  </button>
                  <button
                    type="button"
                    onClick={handleClearSignature}
                    className="text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-950 overflow-hidden relative">
                <canvas
                  ref={canvasRef}
                  width={460}
                  height={100}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-24 cursor-crosshair touch-none"
                />
                {!signatureDrawn && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-slate-400 text-xs italic">
                    Draw signature here or click Quick Sign
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Driver Delivery Remarks
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelivery}
                className="px-5 py-2.5 rounded-xl font-extrabold bg-teal-600 hover:bg-teal-500 text-white shadow-md transition active:scale-95 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Submit Proof of Delivery</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

