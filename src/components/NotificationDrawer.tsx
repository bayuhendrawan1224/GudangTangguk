import React, { useEffect, useState } from 'react';
import { Bell, X, CheckCheck } from 'lucide-react';
import { AppNotification } from '../types';
import { formatRelativeTime } from '../utils/format';

interface NotificationDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelect: (notification: AppNotification) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onSelect,
}) => {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!open) return;
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(interval);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-[400px] bg-white rounded-3xl overflow-hidden shadow-2xl max-h-[80vh] flex flex-col">
        <div className="bg-pakujang-header px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5" />
            <h3 className="font-bold text-base">Notifikasi</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onMarkAllRead}
              className="text-xs font-semibold bg-white/15 hover:bg-white/25 px-2.5 py-1.5 rounded-xl flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Tandai Dibaca
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-2.5 overflow-y-auto bg-[#F4F9F4]">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500">
              Belum ada notifikasi baru.
            </div>
          ) : (
            notifications.map((n) => (
              <button
                type="button"
                key={n.id}
                onClick={() => onSelect(n)}
                className={`p-3.5 rounded-2xl border transition ${
                  n.read
                    ? 'bg-white border-slate-100'
                    : 'bg-emerald-50/90 border-emerald-200'
                } w-full text-left hover:border-emerald-400 active:scale-[0.99]`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-xs text-[#1E293B]">{n.title}</div>
                  <span className="text-[10px] font-medium text-emerald-700 shrink-0">
                    {typeof n.createdAt === 'number'
                      ? formatRelativeTime(n.createdAt, now)
                      : n.time}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
