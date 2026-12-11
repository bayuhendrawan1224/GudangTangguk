import React from 'react';
import { BrandWordmark } from './BrandWordmark';

export const AppSplash: React.FC = () => (
  <div
    className="app-splash flex flex-1 items-center justify-center bg-[#F4F9F4] px-8"
    role="status"
    aria-label="Menyiapkan aplikasi F★TIH TANGGOK"
  >
    <div className="flex flex-col items-center">
      <div className="app-splash-mark relative flex h-36 w-60 items-center justify-center rounded-[28px] border border-emerald-200 bg-white shadow-xl">
        <div className="app-splash-orbit absolute inset-0 rounded-full border border-emerald-300/70" />
        <BrandWordmark className="relative z-10" />
      </div>
      <div className="app-splash-copy mt-5 text-center">
        <h1 className="sr-only">FATIH TANGGOK</h1>
        <p className="mt-1 text-xs font-semibold tracking-[0.18em] text-emerald-700">
          ALAT TANGKAP IKAN
        </p>
      </div>
      <div className="mt-8 flex items-center gap-1.5" aria-hidden="true">
        <span className="app-splash-dot h-1.5 w-1.5 rounded-full bg-emerald-700" />
        <span className="app-splash-dot h-1.5 w-1.5 rounded-full bg-emerald-700" />
        <span className="app-splash-dot h-1.5 w-1.5 rounded-full bg-emerald-700" />
      </div>
    </div>
  </div>
);
