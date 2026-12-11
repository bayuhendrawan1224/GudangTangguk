import React, { useState } from 'react';
import {
  Calculator,
  Camera,
  Check,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
  ArrowLeft,
} from 'lucide-react';
import { Category, Product, ProductVariant } from '@/types';
import { formatRupiah } from '@/utils/format';
import { compressImageFile } from '@/utils/image';

interface OwnerProductsScreenProps {
  products: Product[];
  showCalculatorInitial?: boolean;
  openAddInitial?: boolean;
  onToggleActive: (productId: string) => void;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (productId: string, updates: Partial<Product>) => void;
  onDeleteProduct: (productId: string) => void;
  onBack: () => void;
}

type ProductSection = 'list' | 'calculator';
type ProductCategory = Exclude<Category, 'Semua'>;
type SizePriceKey =
  | 'priceM'
  | 'priceL'
  | 'priceXL'
  | 'priceK2'
  | 'priceK3'
  | 'priceK4'
  | 'priceK5';
type SizePriceField = { key: SizePriceKey; label: string; variantLabel: string };

interface CalculatorSizeOption {
  label: string;
  estimatedCapital: number;
}

interface CalculatorProductPreset {
  name: string;
  sizes: CalculatorSizeOption[];
}

// Data perkiraan modal awal per produk dan ukuran (mudah diperbarui sewaktu-waktu)
const CALCULATOR_PRODUCTS: CalculatorProductPreset[] = [
  {
    name: 'Keranjang Ikan Bambu Rotan',
    sizes: [
      { label: 'M', estimatedCapital: 4000 },
      { label: 'L', estimatedCapital: 6000 },
      { label: 'XL', estimatedCapital: 11000 },
    ],
  },
  {
    name: 'Kerontong K3 Super / Jumbo',
    sizes: [
      { label: 'K2', estimatedCapital: 12000 },
      { label: 'K3', estimatedCapital: 15000 },
      { label: 'K4', estimatedCapital: 19000 },
      { label: 'K5', estimatedCapital: 26000 },
    ],
  },
  {
    name: 'Tangguk',
    sizes: [
      { label: 'M', estimatedCapital: 12000 },
      { label: 'L', estimatedCapital: 14000 },
      { label: 'XL', estimatedCapital: 18000 },
    ],
  },
  {
    name: 'Tangguk Aquarium Organdi 10 cm',
    sizes: [
      { label: 'Kecil', estimatedCapital: 15000 },
      { label: 'Sedang', estimatedCapital: 20000 },
      { label: 'Besar', estimatedCapital: 25000 },
    ],
  },
];

const categories: Category[] = ['Semua', 'Tangguk', 'Tangguk Aquarium', 'Keranjang Ikan', 'Kerontong'];
const sizeFields: Record<ProductCategory, SizePriceField[]> = {
  Tangguk: [
    { key: 'priceM', label: 'M', variantLabel: 'M' },
    { key: 'priceL', label: 'L', variantLabel: 'L' },
    { key: 'priceXL', label: 'XL', variantLabel: 'XL' },
  ],
  'Tangguk Aquarium': [
    { key: 'priceM', label: 'M', variantLabel: 'M' },
    { key: 'priceL', label: 'L', variantLabel: 'L' },
    { key: 'priceXL', label: 'XL', variantLabel: 'XL' },
  ],
  'Keranjang Ikan': [
    { key: 'priceM', label: 'M', variantLabel: 'M' },
    { key: 'priceL', label: 'L', variantLabel: 'L' },
    { key: 'priceXL', label: 'XL (Besar)', variantLabel: 'XL (Besar)' },
  ],
  Kerontong: [
    { key: 'priceK2', label: 'K2 (Ukuran M)', variantLabel: 'K2' },
    { key: 'priceK3', label: 'K3 (Ukuran L)', variantLabel: 'K3' },
    { key: 'priceK4', label: 'K4 (Ukuran XL)', variantLabel: 'K4' },
    { key: 'priceK5', label: 'K5 (Ukuran Jumbo)', variantLabel: 'K5' },
  ],
};

const shapesForCategory = (category: ProductCategory) =>
  category === 'Tangguk' || category === 'Tangguk Aquarium' ? ['Bulat', 'Petak'] : [];
const colorsForCategory = (category: ProductCategory) =>
  category === 'Tangguk Aquarium'
    ? ['Hitam', 'Biru', 'Kuning', 'Merah', 'Putih']
    : category === 'Tangguk' || category === 'Keranjang Ikan'
      ? ['Hitam', 'Biru']
      : [];
const meshOptionsForCategory = (category: ProductCategory) =>
  category === 'Tangguk Aquarium'
    ? ['Organdi']
    : category === 'Tangguk' || category === 'Keranjang Ikan'
      ? ['1 inci', '1/4 inci']
      : [];
const defaultMaterialForCategory = (category: ProductCategory) =>
  category === 'Tangguk'
    ? 'Jaring, batang besi, kawat, dan tali'
    : category === 'Tangguk Aquarium'
      ? 'Jaring organdi yang lebih rapat dan kecil'
      : category === 'Keranjang Ikan'
        ? 'Jaring dan tali'
        : 'Bahan pilihan F★TIH TANGGOK';

export const OwnerProductsScreen: React.FC<OwnerProductsScreenProps> = ({
  products,
  showCalculatorInitial = false,
  openAddInitial = false,
  onToggleActive,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onBack,
}) => {
  const [section, setSection] = useState<ProductSection>(showCalculatorInitial ? 'calculator' : 'list');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category>('Semua');
  const [showForm, setShowForm] = useState(openAddInitial);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [formCategory, setFormCategory] = useState<ProductCategory>('Tangguk');
  const [shapes, setShapes] = useState<string[]>(shapesForCategory('Tangguk'));
  const [colors, setColors] = useState<string[]>(colorsForCategory('Tangguk'));
  const [meshOptions, setMeshOptions] = useState<string[]>(meshOptionsForCategory('Tangguk'));
  const [material, setMaterial] = useState(defaultMaterialForCategory('Tangguk'));
  const [sizeSpecs, setSizeSpecs] = useState<Record<SizePriceKey, string>>({
    priceM: '',
    priceL: '',
    priceXL: '',
    priceK2: '',
    priceK3: '',
    priceK4: '',
    priceK5: '',
  });
  const [sizePrices, setSizePrices] = useState<Record<SizePriceKey, string>>({
    priceM: '',
    priceL: '',
    priceXL: '',
    priceK2: '',
    priceK3: '',
    priceK4: '',
    priceK5: '',
  });
  const [saleUnit, setSaleUnit] = useState<'Per gulung' | 'Satuan'>('Per gulung');
  const [stock, setStock] = useState('20');

  const defaultCalcProduct = CALCULATOR_PRODUCTS[0];
  const defaultCalcSize = defaultCalcProduct.sizes[0];
  const [calcProductName, setCalcProductName] = useState(defaultCalcProduct.name);
  const [calcSizeLabel, setCalcSizeLabel] = useState(defaultCalcSize.label);
  const [hargaProdukInput, setHargaProdukInput] = useState(String(defaultCalcSize.estimatedCapital));
  const [modalAwalInput, setModalAwalInput] = useState('0');
  const [jumlahProdukInput, setJumlahProdukInput] = useState('1');
  const [calcResult, setCalcResult] = useState({
    productName: defaultCalcProduct.name,
    sizeLabel: defaultCalcSize.label,
    hargaProduk: defaultCalcSize.estimatedCapital,
    modalAwal: 0,
    jumlah: 1,
    total: defaultCalcSize.estimatedCapital,
  });

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    return (category === 'Semua' || p.category === category) &&
      (p.name.toLowerCase().includes(q) || p.meshSpec.toLowerCase().includes(q));
  });

  const selectedCalcProduct =
    CALCULATOR_PRODUCTS.find((p) => p.name === calcProductName) || defaultCalcProduct;
  const selectedCalcSize =
    selectedCalcProduct.sizes.find((s) => s.label === calcSizeLabel) ||
    selectedCalcProduct.sizes[0];

  const handleSelectCalcProduct = (nextProductName: string) => {
    const nextProduct =
      CALCULATOR_PRODUCTS.find((p) => p.name === nextProductName) || defaultCalcProduct;
    const firstSize = nextProduct.sizes[0];
    setCalcProductName(nextProduct.name);
    setCalcSizeLabel(firstSize.label);
    setHargaProdukInput(String(firstSize.estimatedCapital));
  };

  const handleSelectCalcSize = (size: CalculatorSizeOption) => {
    setCalcSizeLabel(size.label);
    setHargaProdukInput(String(size.estimatedCapital));
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    const hargaProduk = Math.max(0, Number(hargaProdukInput) || 0);
    const jumlah = Math.max(0, Math.floor(Number(jumlahProdukInput) || 0));
    const modalAwal = Math.max(0, Number(modalAwalInput) || 0);
    const total = Math.max(0, hargaProduk * jumlah - modalAwal);
    setCalcResult({
      productName: selectedCalcProduct.name,
      sizeLabel: selectedCalcSize.label,
      hargaProduk,
      modalAwal,
      jumlah,
      total,
    });
  };

  const imageByCategory: Record<Exclude<Category, 'Semua'>, string> = {
    Tangguk: '/images/tangguk.jpg',
    'Tangguk Aquarium': '/images/tangguk-aquarium.jpg',
    'Keranjang Ikan': '/images/keranjang-ikan.jpg',
    Kerontong: '/images/kerontong.jpg',
  };

  const resetForm = () => {
    setEditing(null);
    setPhotos([]);
    setName('');
    setFormCategory('Tangguk');
    setShapes(shapesForCategory('Tangguk'));
    setColors(colorsForCategory('Tangguk'));
    setMeshOptions(meshOptionsForCategory('Tangguk'));
    setMaterial(defaultMaterialForCategory('Tangguk'));
    setSizeSpecs({ priceM: '', priceL: '', priceXL: '', priceK2: '', priceK3: '', priceK4: '', priceK5: '' });
    setSizePrices({ priceM: '', priceL: '', priceXL: '', priceK2: '', priceK3: '', priceK4: '', priceK5: '' });
    setSaleUnit('Per gulung');
    setStock('20');
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setPhotos(product.images ? [...product.images] : [product.image]);
    setName(product.name);
    setFormCategory(product.category);
    setShapes(product.shapes ?? shapesForCategory(product.category));
    setColors(product.colors ?? colorsForCategory(product.category));
    setMeshOptions(product.meshOptions ?? meshOptionsForCategory(product.category));
    setMaterial(product.material);
    const savedSpecs = { priceM: '', priceL: '', priceXL: '', priceK2: '', priceK3: '', priceK4: '', priceK5: '' };
    const savedPrices = { ...savedSpecs };
    for (const [index, field] of sizeFields[product.category].entries()) {
      const variant = product.variants.find((item: ProductVariant) => item.label.toUpperCase().startsWith(field.variantLabel.toUpperCase()));
      savedSpecs[field.key] = variant?.sizeSpec ?? (index === 0 ? product.sizeSpec : '');
      const price = product[field.key];
      savedPrices[field.key] = String(price ?? (index === 0 ? product.price : ''));
    }
    setSizeSpecs(savedSpecs);
    setSizePrices(savedPrices);
    setSaleUnit(
      product.saleUnit === 'Per gulung' || product.unit === 'Gulung'
        ? 'Per gulung'
        : 'Satuan'
    );
    setStock(String(product.stock));
    setShowForm(true);
  };

  const handlePhotoChange = async (slotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setPhotos((current) => {
        const next = [...current];
        next[slotIndex] = compressed;
        // Pastikan array memiliki setidaknya slotIndex+1 elemen
        while (next.length <= slotIndex) next.push('');
        return next;
      });
    } catch {
      // ignore invalid image file
    }
  };

  const handleRemovePhoto = (slotIndex: number) => {
    setPhotos((current) => {
      const next = [...current];
      next[slotIndex] = '';
      return next;
    });
  };

  const getPhotoUrl = (slotIndex: number): string => {
    if (photos[slotIndex]) return photos[slotIndex];
    // Fallback ke foto asli produk saat diedit (slot 0)
    if (slotIndex === 0 && editing) return editing.image;
    return imageByCategory[formCategory];
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const fields = sizeFields[formCategory];
    const prices = Object.fromEntries(
      fields.map(({ key }) => [key, Number(sizePrices[key])])
    ) as Partial<Record<SizePriceKey, number>>;
    const firstPrice = prices[fields[0].key] ?? 0;
    const firstSpec = sizeSpecs[fields[0].key].trim();
    const productUnit: Product['unit'] = saleUnit === 'Per gulung' ? 'Gulung' : 'Unit';
    const variants = fields.map(({ key, variantLabel }) => ({
      label: variantLabel,
      sizeSpec: sizeSpecs[key].trim() || variantLabel,
      priceDelta: 0,
    }));
    const meshSpec = meshOptions.join(' / ');
    const retail = firstPrice;
    const common = {
      name: name.trim(),
      category: formCategory,
      sizeSpec: firstSpec || variants[0].sizeSpec,
      meshSpec,
      material: material.trim(),
      price: retail,
      stock: Number(stock) || 0,
      image: photos[0] || imageByCategory[formCategory],
      images: photos.slice(1).filter(Boolean),
      unit: productUnit,
      saleUnit,
      packCount: saleUnit === 'Per gulung' ? 10 : undefined,
      shapes,
      colors,
      meshOptions,
      variants,
      ...prices,
      agentPrice: Math.round(retail * 0.84),
      storePrice: Math.round(retail * 0.92),
      retailPrice: retail,
    };
    if (editing) {
      onUpdateProduct(editing.id, common);
    } else {
      onAddProduct({
        id: `prod-${Date.now()}`,
        ...common,
        description: `${name.trim()} produksi UMKM F★TIH TANGGOK dengan bahan kuat dan rapi.`,
        isActive: true,
        rating: 5,
        soldCount: 0,
      });
    }
    setShowForm(false);
    resetForm();
  };

  return (
    <div className="flex-1 flex flex-col pb-8">
      <div className="bg-pakujang-header px-5 pt-5 pb-7 rounded-b-[32px] text-white">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button>
          <div><h1 className="text-xl font-extrabold">Produk & Harga</h1><p className="text-xs text-lime-100 mt-0.5">Kelola katalog dan hitung harga multi-skema</p></div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 mt-4 p-1 bg-white/10 rounded-2xl">
          <button onClick={() => setSection('list')} className={`py-2 rounded-xl text-xs font-bold ${section === 'list' ? 'bg-white text-emerald-900 shadow-sm' : 'text-white'}`}>Daftar Produk</button>
          <button onClick={() => setSection('calculator')} className={`py-2 rounded-xl text-xs font-bold ${section === 'calculator' ? 'bg-white text-emerald-900 shadow-sm' : 'text-white'}`}>Kalkulasi Harga</button>
        </div>
      </div>

      {section === 'list' ? (
        <div className="px-5 mt-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-emerald-700 absolute left-4 top-3.5" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama, mesh, atau ukuran..." className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-emerald-100 text-xs card-shadow focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {categories.map((c) => (
              <button key={c} onClick={() => setCategory(c)} className={`shrink-0 px-3 py-2 rounded-xl text-[11px] font-bold border ${category === c ? 'bg-pakujang-btn text-white border-transparent' : 'bg-white border-emerald-100 text-slate-600'}`}>
                {c}
              </button>
            ))}
          </div>

          {filtered.map((product) => (
            <div key={product.id} className="bg-white rounded-[20px] p-3 card-shadow border border-emerald-50">
              <div className="flex gap-3">
                <img src={product.image} alt={product.name} className="w-17 h-17 rounded-2xl object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase font-bold text-emerald-700">{product.category}</p>
                  <p className="text-xs font-extrabold truncate">{product.name}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5 truncate">{product.meshSpec} • {product.sizeSpec}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[10px] text-slate-500">Stok {product.stock} {product.unit || 'Unit'}</span>
                    <button onClick={() => onToggleActive(product.id)} className={`relative w-9 h-5 rounded-full transition ${product.isActive ? 'bg-emerald-600' : 'bg-slate-300'}`}>
                      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition ${product.isActive ? 'left-4.5' : 'left-0.5'}`} />
                    </button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 mt-3 text-center">
                <div className="bg-[#F4F9F4] rounded-xl p-2"><p className="text-[9px] text-slate-500">Agen</p><p className="text-[10px] font-extrabold text-emerald-800">{formatRupiah(product.agentPrice || product.price * 0.84)}</p></div>
                <div className="bg-[#F4F9F4] rounded-xl p-2"><p className="text-[9px] text-slate-500">Toko</p><p className="text-[10px] font-extrabold text-emerald-800">{formatRupiah(product.storePrice || product.price * 0.92)}</p></div>
                <div className="bg-emerald-100 rounded-xl p-2"><p className="text-[9px] text-emerald-700">Eceran</p><p className="text-[10px] font-extrabold text-emerald-900">{formatRupiah(product.retailPrice || product.price)}</p></div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2.5">
                <button onClick={() => openEdit(product)} className="py-2 rounded-xl border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5">
                  <Edit3 className="w-3.5 h-3.5" /> Edit Produk
                </button>
                <button
                  onClick={() => setDeletingProduct(product)}
                  className="py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-5 mt-4 space-y-4">
          <form onSubmit={handleCalculate} className="bg-white rounded-[22px] p-4 card-shadow space-y-3.5">
            <div className="flex items-center gap-2 text-emerald-800">
              <Calculator className="w-5 h-5" />
              <h2 className="text-sm font-extrabold">Kalkulasi Modal Produk</h2>
            </div>

            <label className="block">
              <span className="text-[11px] font-bold text-slate-600 block mb-1">Pilih Produk</span>
              <select
                value={selectedCalcProduct.name}
                onChange={(e) => handleSelectCalcProduct(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {CALCULATOR_PRODUCTS.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="text-[11px] font-bold text-slate-600 block mb-1.5">
                Pilih Ukuran Produk
              </span>
              <div
                className={`grid gap-2 ${
                  selectedCalcProduct.sizes.length === 4 ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                {selectedCalcProduct.sizes.map((size) => {
                  const isSelected = selectedCalcSize.label === size.label;
                  return (
                    <button
                      type="button"
                      key={size.label}
                      onClick={() => handleSelectCalcSize(size)}
                      className={`py-2.5 px-2 rounded-xl border transition text-center ${
                        isSelected
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-800 shadow-xs'
                          : 'border-slate-200 text-slate-600 hover:border-emerald-300'
                      }`}
                    >
                      <span className="block text-xs font-extrabold">{size.label}</span>
                      <span
                        className={`block text-[10px] mt-0.5 ${
                          isSelected ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                        }`}
                      >
                        {formatRupiah(size.estimatedCapital)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-bold text-slate-600 block mb-1">
                  Harga Produk
                </span>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={hargaProdukInput}
                    onChange={(e) => setHargaProdukInput(e.target.value)}
                    placeholder="0"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-[11px] font-bold text-slate-600 block mb-1">
                  Jumlah Produk
                </span>
                <input
                  type="number"
                  min={1}
                  step="1"
                  value={jumlahProdukInput}
                  onChange={(e) => setJumlahProdukInput(e.target.value)}
                  placeholder="1"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] font-bold text-slate-600 block mb-1">
                Modal Awal (Opsional)
              </span>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={modalAwalInput}
                  onChange={(e) => setModalAwalInput(e.target.value)}
                  placeholder="0"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </label>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-pakujang-btn text-white text-xs font-bold shadow-md flex items-center justify-center gap-2 active:scale-[0.99] transition"
            >
              <Calculator className="w-4 h-4" />
              Jumlahkan
            </button>
          </form>

          <div className="bg-[#14532D] text-white rounded-[24px] p-5 shadow-lg">
            <p className="text-xs text-lime-100">Total Kalkulasi</p>
            <p className="text-3xl font-extrabold mt-1">{formatRupiah(calcResult.total)}</p>
            <div className="border-t border-white/15 mt-3 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-lime-50">
                {calcResult.productName} • Ukuran {calcResult.sizeLabel}
              </span>
              <span className="font-bold">
                {calcResult.jumlah} × {formatRupiah(calcResult.hargaProduk)}{calcResult.modalAwal > 0 ? ` - ${formatRupiah(calcResult.modalAwal)}` : ''}
              </span>
            </div>
          </div>
        </div>
      )}

      {section === 'list' && (
        <button onClick={() => { resetForm(); setShowForm(true); }} className="sticky bottom-4 self-center mt-4 py-3.5 px-7 rounded-2xl bg-pakujang-btn text-white text-sm font-bold shadow-xl flex items-center gap-2 z-20">
          <Plus className="w-4 h-4" /> Tambah Barang
        </button>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form onSubmit={handleSave} className="w-full max-w-[400px] max-h-[88vh] overflow-y-auto no-scrollbar bg-white rounded-[28px] p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">{editing ? 'Edit Produk' : 'Tambah Barang'}</h3>
                <p className="text-[10px] text-slate-500">Produk tersimpan langsung muncul di Beranda Pembeli</p>
              </div>
              <button type="button" onClick={() => setShowForm(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] font-bold text-slate-600 uppercase mb-1">Foto Produk (maks 4)</p>
              <div className="grid grid-cols-2 gap-2">
                {[0, 1, 2, 3].map((slotIndex) => (
                  <div
                    key={slotIndex}
                    className="relative border-2 border-dashed rounded-2xl bg-[#F4F9F4] min-h-[120px] flex flex-col items-center justify-center cursor-pointer overflow-hidden group hover:border-emerald-300"
                  >
                    {photos[slotIndex] ? (
                      <>
                        <img
                          src={photos[slotIndex]}
                          alt={`Foto ${slotIndex + 1}`}
                          className="w-full h-24 object-cover"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemovePhoto(slotIndex);
                          }}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center text-xs"
                          aria-label={`Hapus foto ${slotIndex + 1}`}
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoChange(slotIndex, e)}
                          className="hidden"
                        />
                        <p className="text-[10px] text-slate-500 mt-1">Ganti foto {slotIndex + 1}</p>
                      </>
                    ) : (
                      <>
                        <Camera className="w-5 h-5 text-emerald-600 mb-1" />
                        <p className="text-[10px] font-bold text-emerald-700">
                          Upload Foto {slotIndex + 1}
                        </p>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoChange(slotIndex, e)}
                          className="hidden"
                        />
                      </>
                    )}
                  </div>
                ))}
              </div>
              {photos.length > 0 && (
                <p className="text-[10px] text-slate-400 mt-1">
                  {photos.filter(Boolean).length} foto terpilih
                </p>
              )}
            </div>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama Produk" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold" />
            <select
              value={formCategory}
              onChange={(e) => {
                const nextCategory = e.target.value as ProductCategory;
                setFormCategory(nextCategory);
                setShapes(shapesForCategory(nextCategory));
                setColors(colorsForCategory(nextCategory));
                setMeshOptions(meshOptionsForCategory(nextCategory));
                setMaterial(defaultMaterialForCategory(nextCategory));
                setSizeSpecs({ priceM: '', priceL: '', priceXL: '', priceK2: '', priceK3: '', priceK4: '', priceK5: '' });
                setSizePrices({ priceM: '', priceL: '', priceXL: '', priceK2: '', priceK3: '', priceK4: '', priceK5: '' });
                setSaleUnit(
                  nextCategory === 'Tangguk' || nextCategory === 'Tangguk Aquarium'
                    ? 'Per gulung'
                    : 'Satuan'
                );
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
            >
              {categories.slice(1).map((c) => <option key={c}>{c}</option>)}
            </select>
            <label className="block">
              <span className="text-[11px] font-bold text-slate-600 block mb-1">Satuan Jual</span>
              <select
                value={saleUnit}
                onChange={(e) => setSaleUnit(e.target.value as 'Per gulung' | 'Satuan')}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
              >
                <option value="Per gulung">Gulung (10 pcs)</option>
                <option value="Satuan">Satuan (pcs)</option>
              </select>
            </label>

            {shapesForCategory(formCategory).length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-slate-600 mb-1.5">Pilihan Bentuk</p>
                <div className="flex flex-wrap gap-2">
                  {shapesForCategory(formCategory).map((shape) => (
                    <button
                      type="button"
                      key={shape}
                      onClick={() =>
                        setShapes((current) =>
                          current.includes(shape)
                            ? current.filter((value) => value !== shape)
                            : [...current, shape]
                        )
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                        shapes.includes(shape)
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {shape}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {colorsForCategory(formCategory).length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-slate-600 mb-1.5">Pilihan Warna</p>
                <div className="flex flex-wrap gap-2">
                  {colorsForCategory(formCategory).map((color) => (
                    <button
                      type="button"
                      key={color}
                      onClick={() =>
                        setColors((current) =>
                          current.includes(color)
                            ? current.filter((value) => value !== color)
                            : [...current, color]
                        )
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                        colors.includes(color)
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {meshOptionsForCategory(formCategory).length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-slate-600 mb-1.5">Lubang Jaring / Bahan</p>
                <div className="flex flex-wrap gap-2">
                  {meshOptionsForCategory(formCategory).map((option) => (
                    <button
                      type="button"
                      key={option}
                      onClick={() =>
                        setMeshOptions((current) =>
                          current.includes(option)
                            ? current.filter((value) => value !== option)
                            : [...current, option]
                        )
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                        meshOptions.includes(option)
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <input
              required
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              placeholder="Keterangan bahan baku"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] font-bold text-slate-600">
                Stok Produk
                <input
                  type="number"
                  min={0}
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  placeholder="Stok"
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-normal"
                />
              </label>
            </div>

            <p className="text-[11px] font-bold text-slate-600">Harga Tetap per Ukuran</p>
            {sizeFields[formCategory].map(({ key, label }) => (
              <div key={key} className="grid grid-cols-2 gap-2">
                <label className="text-[10px] font-bold text-slate-500">
                  Ukuran {label}
                  <input
                    value={sizeSpecs[key]}
                    onChange={(e) =>
                      setSizeSpecs((current) => ({ ...current, [key]: e.target.value }))
                    }
                    placeholder="Spesifikasi dimensi"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-[11px] font-normal"
                  />
                </label>
                <label className="text-[10px] font-bold text-slate-500">
                  Harga ukuran {label}
                  <input
                    type="number"
                    min={0}
                    required
                    value={sizePrices[key]}
                    onChange={(e) =>
                      setSizePrices((current) => ({ ...current, [key]: e.target.value }))
                    }
                    placeholder="Harga (Rp)"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-[11px] font-normal"
                  />
                </label>
              </div>
            ))}
            <button type="submit" className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white text-sm font-bold flex items-center justify-center gap-2">
              <Check className="w-4 h-4" /> Simpan Produk
            </button>
          </form>
        </div>
      )}

      {deletingProduct && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-center justify-center p-5"
          onClick={() => setDeletingProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
            className="w-full max-w-[360px] bg-white rounded-[24px] p-5 shadow-2xl space-y-3"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="w-11 h-11 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 id="delete-product-title" className="text-sm font-extrabold">Hapus produk?</h3>
              <p className="text-xs text-slate-600 mt-1">
                Produk “{deletingProduct.name}” akan dihapus dari katalog. Riwayat pesanan tetap tersimpan.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProduct(deletingProduct.id);
                  setDeletingProduct(null);
                }}
                className="py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};



