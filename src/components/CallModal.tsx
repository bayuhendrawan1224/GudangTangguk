import React, { useEffect, useState } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Volume2, MessageCircle, X, Send } from 'lucide-react';

export interface CallTarget {
  name: string;
  phone: string;
  roleLabel: string;
  mode: 'call' | 'whatsapp';
}

interface CallModalProps {
  target: CallTarget | null;
  onClose: () => void;
}

export const CallModal: React.FC<CallModalProps> = ({ target, onClose }) => {
  const [seconds, setSeconds] = useState(0);
  const [connected, setConnected] = useState(false);
  const [muted, setMuted] = useState(false);
  const [waMessage, setWaMessage] = useState('Halo Pak, posisi pengantaran sudah sampai mana ya?');
  const [waSent, setWaSent] = useState(false);

  useEffect(() => {
    if (!target || target.mode !== 'call') return;
    setSeconds(0);
    setConnected(false);
    setMuted(false);
    const connectTimer = setTimeout(() => setConnected(true), 1600);
    return () => clearTimeout(connectTimer);
  }, [target]);

  useEffect(() => {
    if (!target || target.mode !== 'call' || !connected) return;
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [target, connected]);

  useEffect(() => {
    if (target?.mode === 'whatsapp') {
      setWaSent(false);
      setWaMessage(
        target.roleLabel.includes('Pemilik') || target.roleLabel.includes('Tanya')
          ? 'Halo F★TIH TANGGOK, saya ingin bertanya mengenai produk atau pesanan saya.'
          : 'Halo Pak, posisi pengantaran sudah sampai mana ya?'
      );
    }
  }, [target]);

  if (!target) return null;

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60)
      .toString()
      .padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  if (target.mode === 'whatsapp') {
    return (
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
        <div className="w-full max-w-[390px] bg-white rounded-3xl overflow-hidden shadow-2xl">
          <div className="bg-pakujang-header px-5 py-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm">{target.name}</div>
                <div className="text-xs text-lime-100">{target.phone} • WhatsApp</div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-5 space-y-4 bg-[#F4F9F4]">
            <div className="bg-white rounded-2xl p-3.5 text-xs text-slate-600 border border-emerald-100">
              <span className="font-semibold text-emerald-800 block mb-1">{target.roleLabel}</span>
              Kirim pesan langsung ke pengantar untuk konfirmasi titik antar atau jadwal tiba.
            </div>
            {waSent ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center space-y-2">
                <div className="text-sm font-bold text-emerald-800">Pesan Terkirim via WhatsApp</div>
                <p className="text-xs text-emerald-700">"{waMessage}"</p>
                <button
                  onClick={onClose}
                  className="mt-2 w-full py-2.5 rounded-xl bg-pakujang-btn text-white text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <textarea
                  rows={3}
                  value={waMessage}
                  onChange={(e) => setWaMessage(e.target.value)}
                  className="w-full rounded-2xl border border-emerald-200 bg-white p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  onClick={() => setWaSent(true)}
                  className="w-full py-3 rounded-2xl bg-pakujang-btn text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md"
                >
                  <Send className="w-4 h-4" />
                  Kirim Pesan WhatsApp
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] rounded-[32px] bg-pakujang-header text-white p-7 shadow-2xl flex flex-col items-center text-center relative overflow-hidden">
        <div className="w-24 h-24 rounded-full bg-white/15 border-4 border-lime-300/40 flex items-center justify-center mb-4 animate-pulse">
          <Phone className="w-10 h-10 text-white" />
        </div>
        <span className="text-xs uppercase tracking-wider font-semibold text-lime-200 bg-white/10 px-3 py-1 rounded-full mb-2">
          {target.roleLabel}
        </span>
        <h3 className="text-xl font-extrabold">{target.name}</h3>
        <p className="text-sm text-lime-100 mt-0.5">{target.phone}</p>
        <div className="mt-4 text-sm font-semibold text-lime-200">
          {connected ? `Terhubung • ${formatDuration(seconds)}` : 'Memanggil pengantar...'}
        </div>

        <div className="mt-8 flex items-center gap-6">
          <button
            onClick={() => setMuted((m) => !m)}
            className={`w-13 h-13 rounded-full flex items-center justify-center transition ${
              muted ? 'bg-white text-emerald-900' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
            title="Bisukan"
          >
            {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            onClick={onClose}
            className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg transition active:scale-95"
            title="Tutup Telepon"
          >
            <PhoneOff className="w-7 h-7" />
          </button>

          <button
            className="w-13 h-13 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center transition"
            title="Speaker"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
