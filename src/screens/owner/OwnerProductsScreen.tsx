import React, { useMemo, useState } from 'react';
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
import { Category, Product } from '../../types';
import { formatRupiah } from '../../utils/format';
import { compressImageFile } from '../../utils/image';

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
        : 'Bahan pilihan Pak Ujang';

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
  const [photo, setPhoto] = useState('');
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

  const [calcProductId, setCalcProductId] = useState(products[0]?.id || '');
  const [buyerScheme, setBuyerScheme] = useState('Agen Jemput');
  const [calcUnit, setCalcUnit] = useState('Unit');
  const [quantity, setQuantity] = useState(10);

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    return (category === 'Semua' || p.category === category) &&
      (p.name.toLowerCase().includes(q) || p.meshSpec.toLowerCase().includes(q));
  });

  const selectedCalcProduct = products.find((p) => p.id === calcProductId) || products[0];
  const unitPrice = useMemo(() => {
    if (!selectedCalcProduct) return 0;
    const retail = selectedCalcProduct.retailPrice || selectedCalcProduct.price;
    const store = selectedCalcProduct.storePrice || Math.round(retail * 0.92);
    const agent = selectedCalcProduct.agentPrice || Math.round(retail * 0.84);
    if (buyerScheme === 'Agen Jemput') return agent;
    if (buyerScheme === 'Agen Antar') return agent + 3000;
    if (buyerScheme === 'Toko') return store;
    return retail;
  }, [selectedCalcProduct, buyerScheme]);

  const imageByCategory: Record<Exclude<Category, 'Semua'>, string> = {
    Tangguk: '/images/tangguk.jpg',
    'Tangguk Aquarium': '/images/tangguk-aquarium.jpg',
    'Keranjang Ikan': '/images/keranjang-ikan.jpg',
    Kerontong: '/images/kerontong.jpg',
  };

  const resetForm = () => {
    setEditing(null);
    setPhoto('');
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
    setPhoto(product.image);
    setName(product.name);
    setFormCategory(product.category);
    setShapes(product.shapes ?? shapesForCategory(product.category));
    setColors(product.colors ?? colorsForCategory(product.category));
    setMeshOptions(product.meshOptions ?? meshOptionsForCategory(product.category));
    setMaterial(product.material);
    const savedSpecs = { priceM: '', priceL: '', priceXL: '', priceK2: '', priceK3: '', priceK4: '', priceK5: '' };
    const savedPrices = { ...savedSpecs };
    for (const [index, field] of sizeFields[product.category].entries()) {
      const variant = product.variants.find((item) => item.label.toUpperCase().startsWith(field.variantLabel.toUpperCase()));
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

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setPhoto(compressed);
    } catch {
      // ignore invalid image file
    }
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
      image: photo || imageByCategory[formCategory],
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
        description: `${name.trim()} produksi UMKM Pak Ujang dengan bahan kuat dan rapi.`,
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
          <div className="bg-white rounded-[22px] p-4 card-shadow space-y-3.5">
            <div className="flex items-center gap-2 text-emerald-800">
              <Calculator className="w-5 h-5" />
              <h2 className="text-sm font-extrabold">Kalkulasi Harga Multi-Skema</h2>
            </div>
            <label className="block">
              <span className="text-[11px] font-bold text-slate-600 block mb-1">Pilih Produk</span>
              <select value={calcProductId} onChange={(e) => setCalcProductId(e.target.value)} className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-xs font-bold">
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <div>
              <span className="text-[11px] font-bold text-slate-600 block mb-1.5">Kategori Pembeli</span>
              <div className="grid grid-cols-2 gap-2">
                {['Agen Jemput', 'Agen Antar', 'Toko', 'Eceran'].map((scheme) => (
                  <button key={scheme} onClick={() => setBuyerScheme(scheme)} className={`py-2.5 rounded-xl text-xs font-bold border ${buyerScheme === scheme ? 'bg-emerald-50 border-emerald-600 text-emerald-800' : 'border-slate-200 text-slate-600'}`}>{scheme}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label>
                <span className="text-[11px] font-bold text-slate-600 block mb-1">Satuan</span>
                <select value={calcUnit} onChange={(e) => setCalcUnit(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold">
                  {['Gulung', 'Meter', 'Kilo', 'Rol', 'Unit'].map((u) => <option key={u}>{u}</option>)}
                </select>
              </label>
              <label>
                <span className="text-[11px] font-bold text-slate-600 block mb-1">Jumlah</span>
                <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold" />
              </label>
            </div>
          </div>

          <div className="bg-[#14532D] text-white rounded-[24px] p-5 shadow-lg">
            <p className="text-xs text-lime-100">Total Kalkulasi</p>
            <p className="text-3xl font-extrabold mt-1">{formatRupiah(unitPrice * quantity)}</p>
            <div className="border-t border-white/15 mt-3 pt-3 flex justify-between text-xs">
              <span>{quantity} {calcUnit} × {formatRupiah(unitPrice)}</span>
              <span className="font-bold">{buyerScheme}</span>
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
            <label className="border-2 border-dashed border-emerald-300 bg-[#F4F9F4] rounded-2xl min-h-28 flex items-center justify-center cursor-pointer overflow-hidden">
              {photo ? <img src={photo} alt="Foto produk" className="w-full h-32 object-cover" /> : <div className="text-center py-5"><Camera className="w-7 h-7 text-emerald-700 mx-auto" /><p className="text-xs font-bold mt-1">Upload Foto Produk</p></div>}
              <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
            </label>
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
                  if (calcProductId === deletingProduct.id) {
                    setCalcProductId(products.find((product) => product.id !== deletingProduct.id)?.id || '');
                  }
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
