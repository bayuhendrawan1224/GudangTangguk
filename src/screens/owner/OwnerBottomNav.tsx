import React from 'react';
import { LayoutDashboard, Package, ClipboardList, BarChart3, BadgeCheck } from 'lucide-react';

export type OwnerTab = 'dashboard' | 'products' | 'orders' | 'returns' | 'reports';

interface OwnerBottomNavProps {
  activeTab: OwnerTab;
  onChange: (tab: OwnerTab) => void;
  pendingCount: number;
  pendingReturnCount: number;
}

export const OwnerBottomNav: React.FC<OwnerBottomNavProps> = ({
  activeTab,
  onChange,
  pendingCount,
  pendingReturnCount,
}) => {
  const items: { id: OwnerTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', label: 'Ringkasan', icon: <LayoutDashboard className="w-5 h-5" /> },
    {
      id: 'orders',
      label: 'Pesanan',
      icon: <ClipboardList className="w-5 h-5" />,
      badge: pendingCount,
    },
    {
      id: 'returns',
      label: 'ACC Retur',
      icon: <BadgeCheck className="w-5 h-5" />,
      badge: pendingReturnCount,
    },
    { id: 'products', label: 'Produk', icon: <Package className="w-5 h-5" /> },
    { id: 'reports', label: 'Laporan', icon: <BarChart3 className="w-5 h-5" /> },
  ];

  return (
    <nav className="bg-white/95 backdrop-blur-md border-t border-emerald-100 px-3 py-2 flex items-center justify-around shadow-[0_-4px_20px_rgba(20,83,45,0.06)]">
      {items.map((item) => {
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onChange(item.id)}
            className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-2xl transition-all ${
              active
                ? 'bg-pakujang-btn text-white shadow-md'
                : 'text-slate-500 hover:text-emerald-800'
            }`}
          >
            <div className="relative">
              {item.icon}
              {!active && item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </div>
            {active && <span className="text-xs font-bold">{item.label}</span>}
          </button>
        );
      })}
    </nav>
  );
};
