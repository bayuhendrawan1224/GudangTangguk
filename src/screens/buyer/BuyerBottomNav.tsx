import React from 'react';
import { Home, ShoppingCart, PackageCheck, User } from 'lucide-react';

export type BuyerTab = 'home' | 'cart' | 'orders' | 'profile';

interface BuyerBottomNavProps {
  activeTab: BuyerTab;
  onChange: (tab: BuyerTab) => void;
  cartCount: number;
  activeOrderCount: number;
}

export const BuyerBottomNav: React.FC<BuyerBottomNavProps> = ({
  activeTab,
  onChange,
  cartCount,
  activeOrderCount,
}) => {
  const items: { id: BuyerTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: 'Beranda', icon: <Home className="w-5 h-5" /> },
    {
      id: 'cart',
      label: 'Keranjang',
      icon: <ShoppingCart className="w-5 h-5" />,
      badge: cartCount,
    },
    {
      id: 'orders',
      label: 'Pesanan',
      icon: <PackageCheck className="w-5 h-5" />,
      badge: activeOrderCount,
    },
    { id: 'profile', label: 'Profil', icon: <User className="w-5 h-5" /> },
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
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </div>
            {active && <span className="text-xs font-bold">{item.label}</span>}
            {!active && (
              <span className="sr-only">{item.label}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
