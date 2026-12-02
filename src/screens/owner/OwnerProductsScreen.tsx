import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Camera,
  Check,
  Edit3,
  PackagePlus,
  Plus,
  Search,
  X,
  ArrowLeft,
} from 'lucide-react';
import { Category, Product } from '../../types';
import { formatRupiah } from '../../utils/format';

interface OwnerProductsScreenProps {
  products: Product[];
  showCalculatorInitial?: boolean;
  openAddInitial?: boolean;
  onToggleActive: (productId: string) => void;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (productId: string, updates: Partial<Product>) => void;
  onBack: () => void;
}

type ProductSection = 'list' | 'calculator';
const categories: Category[] = ['Semua', 'Tangguk', 'Tangguk Aquarium', 'Keranjang Ikan', 'Kerontong', 'Jaring'];

export const OwnerProductsScreen: React.FC<OwnerProductsScreenProps> = ({
  products,
  showCalculatorInitial = false,
  openAddInitial = false,
  onToggleActive,
  onAddProduct,
  onUpdateProduct,
  onBack,
}) => {
  const [section, setSection] = useState<ProductSection>(showCalculatorInitial ? 'calculator' : 'list');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category>('Semua');
  const [showForm, setShowForm] = useState(openAddInitial);
  const [editing, setEditing] = useState<Product | null>(null);
  const [photo, setPhoto] = useState('');
  const [name, setName] = useState('');
  const [formCategory, setFormCategory] = useState<Exclude<Category, 'Semua'>>('Tangguk');
  const [mesh, setMesh] = useState('Mata Jaring 1 Inci');
  const [size, setSize] = useState('Diameter 45 cm');
  const [unit, setUnit] = useState<Product['unit']>('Unit');
  const [agentPrice, setAgentPrice] = useState('38000');
  const [storePrice, setStorePrice] = useState('42000');
  const [retailPrice, setRetailPrice] = useState('45000');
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
    Jaring: '/images/jaring.jpg',
  };

  const resetForm = () => {
    setEditing(null);
    setPhoto('');
    setName('');
    setFormCategory('Tangguk');
    setMesh('Mata Jaring 1 Inci');
    setSize('Diameter 45 cm');
    setUnit('Unit');
    setAgentPrice('38000');
    setStorePrice('42000');
    setRetailPrice('45000');
    setStock('20');
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setPhoto(product.image);
    setName(product.name);
    setFormCategory(product.category);
    setMesh(product.meshSpec);
    setSize(product.sizeSpec);
    setUnit(product.unit || 'Unit');
    setAgentPrice(String(product.agentPrice || Math.round(product.price * 0.84)));
    setStorePrice(String(product.storePrice || Math.round(product.price * 0.92)));
    setRetailPrice(String(product.retailPrice || product.price));
    setStock(String(product.stock));
    setShowForm(true);
  };

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' && setPhoto(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const retail = Number(retailPrice) || 45000;
    const common = {
      name: name.trim(),
      category: formCategory,
      sizeSpec: size.trim(),
      meshSpec: mesh.trim(),
      price: retail,
      stock: Number(stock) || 0,
      image: photo || imageByCategory[formCategory],
      unit,
      agentPrice: Number(agentPrice) || retail,
      storePrice: Number(storePrice) || retail,
      retailPrice: retail,
    };
    if (editing) {
      onUpdateProduct(editing.id, common);
    } else {
      onAddProduct({
        id: `prod-${Date.now()}`,
        ...common,
        material: 'Bahan pilihan Pak Ujang',
        description: `${name.trim()} produksi UMKM Pak Ujang dengan bahan kuat dan rapi.`,
        variants: [{ label: size.trim(), sizeSpec: size.trim(), priceDelta: 0 }],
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
              <button onClick={() => openEdit(product)} className="w-full mt-2.5 py-2 rounded-xl border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5" /> Edit Produk
              </button>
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
            <select value={formCategory} onChange={(e) => setFormCategory(e.target.value as Exclude<Category, 'Semua'>)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold">
              {categories.slice(1).map((c) => <option key={c}>{c}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input value={mesh} onChange={(e) => setMesh(e.target.value)} placeholder="Spesifikasi Mesh" className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
              <input value={size} onChange={(e) => setSize(e.target.value)} placeholder="Ukuran" className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={unit} onChange={(e) => setUnit(e.target.value as Product['unit'])} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold">
                {['Unit', 'Gulung', 'Meter', 'Kilo', 'Rol'].map((u) => <option key={u}>{u}</option>)}
              </select>
              <input type="number" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="Stok" className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
            </div>
            <p className="text-[11px] font-bold text-slate-600">Harga Bertingkat</p>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={agentPrice} onChange={(e) => setAgentPrice(e.target.value)} placeholder="Agen" className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 text-[11px]" />
              <input type="number" value={storePrice} onChange={(e) => setStorePrice(e.target.value)} placeholder="Toko" className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 text-[11px]" />
              <input type="number" value={retailPrice} onChange={(e) => setRetailPrice(e.target.value)} placeholder="Eceran" className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 text-[11px]" />
            </div>
            <button type="submit" className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white text-sm font-bold flex items-center justify-center gap-2">
              <Check className="w-4 h-4" /> Simpan Produk
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
