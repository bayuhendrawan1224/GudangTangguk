import React, { useEffect, useState, useCallback, useRef } from 'react';
import { ArrowLeft, Heart, Minus, Plus, ShoppingCart, Check, MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Product } from '../../types';
import { formatRupiah } from '../../utils/format';

interface ProductDetailScreenProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  onBack: () => void;
  onAddToCart: (product: Product, variantLabel: string, unitPrice: number, quantity: number) => void;
  onBuyNow: (product: Product, variantLabel: string, unitPrice: number, quantity: number) => void;
  onChatOwner: () => void;
}

const priceForVariant = (product: Product, label: string) => {
  const variantCode = label.match(/K[2-5]/i)?.[0].toUpperCase();
  if (variantCode) {
    return product[`price${variantCode}` as 'priceK2' | 'priceK3' | 'priceK4' | 'priceK5'];
  }
  const standardSize = label.match(/XL|M|L/i)?.[0].toUpperCase();
  return standardSize
    ? product[`price${standardSize}` as 'priceM' | 'priceL' | 'priceXL']
    : undefined;
};

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  product,
  isFavorite,
  onToggleFavorite,
  onBack,
  onAddToCart,
  onBuyNow,
  onChatOwner,
}) => {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [quantityError, setQuantityError] = useState('');
  const [selectedShape, setSelectedShape] = useState(product.shapes?.[0] ?? '');
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0] ?? '');
  const [selectedMesh, setSelectedMesh] = useState(product.meshOptions?.[0] ?? '');
  const [photoIndex, setPhotoIndex] = useState(0);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  const photoUrls = product.images ? [...product.images] : [product.image];
  const hasMultiplePhotos = photoUrls.length > 1;

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '') {
      setQuantity(0);
      setQuantityError('');
      return;
    }
    const num = Number(val);
    if (!Number.isFinite(num)) {
      setQuantityError('Masukkan angka yang valid.');
      return;
    }
    if (num < 1) {
      setQuantityError('Minimal pembelian 1.');
      return;
    }
    if (num > product.stock) {
      setQuantityError(`Stok hanya tersisa ${product.stock}.`);
      return;
    }
    setQuantityError('');
    setQuantity(num);
  };

  const handleQuantityBlur = () => {
    if (quantity < 1) {
      setQuantity(1);
      setQuantityError('Minimal pembelian 1.');
    } else if (quantity > product.stock) {
      setQuantity(product.stock);
      setQuantityError(`Stok hanya tersisa ${product.stock}.`);
    } else {
      setQuantityError('');
    }
  };

  useEffect(() => {
    setSelectedVariantIdx(0);
    setSelectedShape(product.shapes?.[0] ?? '');
    setSelectedColor(product.colors?.[0] ?? '');
    setSelectedMesh(product.meshOptions?.[0] ?? '');
    setPhotoIndex(0);
  }, [product.id, product.shapes, product.colors, product.meshOptions]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    touchEndX.current = e.changedTouches[0].clientX;
    handleSwipe();
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    touchStartX.current = e.clientX;
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    touchEndX.current = e.clientX;
    handleSwipe();
  };

  const handleSwipe = useCallback(() => {
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) < 50) return;
    if (diff > 0) {
      setPhotoIndex((prev) => (prev + 1) % photoUrls.length);
    } else {
      setPhotoIndex((prev) => (prev - 1 + photoUrls.length) % photoUrls.length);
    }
  }, [photoUrls.length]);

  const activeVariant = product.variants[selectedVariantIdx] ?? {
    label: product.sizeSpec,
    sizeSpec: product.sizeSpec,
    priceDelta: 0,
  };

  const sizePrice = priceForVariant(product, activeVariant.label);
  const unitPrice = sizePrice ?? product.price + activeVariant.priceDelta;
  const variantLabel = [
    selectedShape,
    selectedColor,
    selectedMesh,
    `Ukuran ${activeVariant.label}`,
  ]
    .filter(Boolean)
    .join(' • ');
  const saleUnitLabel =
    product.saleUnit === 'Per gulung'
      ? `per gulung (${product.packCount ?? 10} pcs)`
      : 'per pcs';

  const renderChoices = (
    title: string,
    options: string[] | undefined,
    selected: string,
    onSelect: (value: string) => void
  ) =>
    options && options.length > 0 ? (
      <div>
        <h2 className="text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-2">
          {title}
        </h2>
        <div className="flex flex-wrap gap-2">
          {options.map((option) => (
            <button
              key={option}
              onClick={() => onSelect(option)}
              className={`px-3 py-2 rounded-xl border text-xs font-bold transition ${
                selected === option
                  ? 'bg-emerald-50 border-emerald-600 text-emerald-800 shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-300'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    ) : null;

  return (
    <div className="flex-1 flex flex-col bg-[#F4F9F4] min-h-full">
      {/* Curved Green Backdrop with Circular Photo */}
      <div className="relative pb-16">
        <div className="bg-pakujang-header h-44 rounded-b-[44px] px-5 pt-5 flex items-start justify-between text-white">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-white text-emerald-900 flex items-center justify-center shadow-md hover:scale-105 transition"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <span className="text-xs font-bold bg-white/15 border border-white/25 px-3 py-1.5 rounded-full mt-1">
            {product.category}
          </span>

          <button
            onClick={() => onToggleFavorite(product.id)}
            className="w-10 h-10 rounded-full bg-white text-emerald-900 flex items-center justify-center shadow-md hover:scale-105 transition"
            aria-label="Favorit"
          >
            <Heart
              className={`w-5 h-5 ${
                isFavorite ? 'fill-red-500 text-red-500' : 'text-slate-600'
              }`}
            />
          </button>
        </div>

        {/* Swipeable Product Photo Gallery */}
        <div
          className="relative pb-16"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
        >
          <div className="absolute left-1/2 -translate-x-1/2 bottom-0 w-44 h-44 rounded-full bg-white p-2 shadow-xl border-4 border-white">
            <img
              src={photoUrls[photoIndex]}
              alt={product.name}
              className="w-full h-full object-cover rounded-full"
            />
          </div>

          {hasMultiplePhotos && (
            <>
              <button
                type="button"
                onClick={() => setPhotoIndex((prev) => (prev - 1 + photoUrls.length) % photoUrls.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-emerald-900 flex items-center justify-center shadow-md hover:bg-emerald-50 transition"
                aria-label="Foto sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPhotoIndex((prev) => (prev + 1) % photoUrls.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-emerald-900 flex items-center justify-center shadow-md hover:bg-emerald-50 transition"
                aria-label="Foto berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="absolute bottom-14 left-1/2 -translate-x-1/2 flex gap-1.5">
                {photoUrls.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPhotoIndex(idx)}
                    className={`w-2 h-2 rounded-full transition ${photoIndex === idx ? 'bg-emerald-700' : 'bg-emerald-200'}`} aria-label={`Foto ${idx + 1}`} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="px-5 pt-4 pb-28 space-y-4 flex-1">
        <div className="flex items-center justify-between">
          <button onClick={onChatOwner} className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-900 px-3 py-1.5 rounded-full text-xs font-bold">
            <MessageCircle className="w-3.5 h-3.5" />
            Chat Pemilik
          </button>
          <span className="text-xs font-bold text-emerald-700">
            Stok: {product.stock} {product.saleUnit === 'Per gulung' ? 'gulung' : 'pcs'}
          </span>
        </div>

        <div className="flex items-start justify-between gap-3">
          <h1 className="text-xl font-extrabold text-[#1E293B] leading-snug flex-1">
            {product.name}
          </h1>
          <div className="text-right shrink-0">
            <div className="bg-pakujang-btn text-white font-extrabold text-sm px-3.5 py-2 rounded-2xl shadow-sm">
              {formatRupiah(unitPrice)}
            </div>
            <p className="text-[10px] font-semibold text-slate-500 mt-1">{saleUnitLabel}</p>
          </div>
        </div>

        {/* Quantity Input */}
        <div className="bg-white rounded-2xl p-3.5 card-shadow flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-slate-700">Jumlah Pembelian</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1 || product.stock <= 0}
              className="w-8 h-8 rounded-xl bg-[#F4F9F4] border border-emerald-200 text-emerald-800 flex items-center justify-center font-bold hover:bg-emerald-100 disabled:opacity-50"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="number"
              value={quantity === 0 ? '' : quantity}
              min={1}
              max={product.stock}
              onChange={handleQuantityChange}
              onBlur={handleQuantityBlur}
              className="w-16 px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-extrabold text-[#1E293B] text-center focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              onClick={() =>
                setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))
              }
              disabled={quantity >= product.stock || product.stock <= 0}
              className="w-8 h-8 rounded-xl bg-pakujang-btn text-white flex items-center justify-center font-bold shadow-sm disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          {quantityError && (
            <span className="text-[10px] font-semibold text-red-600">{quantityError}</span>
          )}
        </div>

        {renderChoices('Pilih Bentuk', product.shapes, selectedShape, setSelectedShape)}
        {renderChoices('Pilih Warna', product.colors, selectedColor, setSelectedColor)}
        {renderChoices(
          'Pilih Lubang Jaring / Bahan',
          product.meshOptions,
          selectedMesh,
          setSelectedMesh
        )}

        {/* Size Selector */}
        <div>
          <h2 className="text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-2">
            Pilih Ukuran
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {product.variants.map((v, idx) => {
              const selected = idx === selectedVariantIdx;
              return (
                <button
                  key={v.label}
                  onClick={() => setSelectedVariantIdx(idx)}
                  className={`p-2 rounded-2xl border text-left transition relative ${
                    selected
                      ? 'bg-emerald-50 border-emerald-600 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <img
                      src={product.image}
                      alt={v.label}
                      className="w-7 h-7 rounded-lg object-cover border border-emerald-100"
                    />
                    {selected && (
                      <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center ml-auto">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-bold text-[#1E293B] leading-tight">
                    {v.label}
                  </div>
                  <div className="text-[10px] font-semibold text-emerald-700 mt-0.5">
                    {formatRupiah(
                      priceForVariant(product, v.label) ?? product.price + v.priceDelta
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detailed Specifications */}
        <div className="bg-white rounded-[20px] p-4 card-shadow space-y-2.5">
          <h2 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
            Spesifikasi Produk
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-[#F4F9F4] rounded-xl p-2.5">
              <div className="text-[10px] text-slate-500">Ukuran</div>
              <div className="font-bold text-slate-800 mt-0.5">{activeVariant.sizeSpec}</div>
            </div>
            <div className="bg-[#F4F9F4] rounded-xl p-2.5">
              <div className="text-[10px] text-slate-500">Mata Jaring / Mesh</div>
              <div className="font-bold text-slate-800 mt-0.5">
                {selectedMesh || product.meshSpec || '—'}
              </div>
            </div>
          </div>
          <div className="bg-[#F4F9F4] rounded-xl p-2.5 text-xs">
            <div className="text-[10px] text-slate-500">Bahan & Konstruksi</div>
            <div className="font-bold text-slate-800 mt-0.5">{product.material}</div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed pt-1">{product.description}</p>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-emerald-100 px-5 py-3.5 flex items-center gap-3 shadow-[0_-6px_20px_rgba(20,83,45,0.08)]">
        <button
          disabled={product.stock <= 0}
          onClick={() => onAddToCart(product, variantLabel, unitPrice, quantity)}
          className="flex-1 py-3.5 rounded-2xl border-2 border-emerald-700 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-emerald-50 active:scale-[0.99] transition disabled:opacity-50"
        >
          <ShoppingCart className="w-4 h-4" />
          {product.stock <= 0 ? 'Stok Habis' : 'Tambah ke Keranjang'}
        </button>
        <button
          disabled={product.stock <= 0}
          onClick={() => onBuyNow(product, variantLabel, unitPrice, quantity)}
          className="flex-1 py-3.5 rounded-2xl bg-pakujang-btn text-white font-bold text-xs shadow-lg active:scale-[0.99] transition disabled:opacity-50"
        >
          Beli Sekarang
        </button>
      </div>
    </div>
  );
};
