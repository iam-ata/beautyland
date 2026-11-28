import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Droplets,
  ExternalLink,
  Palette,
  Search,
  Sparkles,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { formatToman, toFa } from '@/utils/formatters';
import { AdminPanel, EmptyState, StatusBadge } from '../AdminPrimitives';

type AttrTab = 'shades' | 'volumes' | 'skinTypes' | 'fragranceNotes';

export const AdminAttributesPanel: React.FC = () => {
  const { products } = useStorefrontStore();
  const { navigate } = useRouter();

  const [activeTab, setActiveTab] = useState<AttrTab>('shades');
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const shadeRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: {
      productId: string;
      productTitle: string;
      shadeId: string;
      code: string;
      name: string;
      hex: string;
      undertone: string;
      stock: number;
    }[] = [];

    for (const p of products) {
      for (const sh of p.shades || []) {
        if (lowStockOnly && sh.stock > 5) continue;
        if (
          q &&
          !`${p.title} ${sh.name} ${sh.code} ${sh.undertone}`
            .toLowerCase()
            .includes(q)
        ) {
          continue;
        }
        list.push({
          productId: p.id,
          productTitle: p.title,
          shadeId: sh.id,
          code: sh.code,
          name: sh.name,
          hex: sh.hex,
          undertone: sh.undertone,
          stock: sh.stock,
        });
      }
    }
    return list;
  }, [products, search, lowStockOnly]);

  const volumeRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: {
      productId: string;
      productTitle: string;
      volId: string;
      size: string;
      price: number;
      stock: number;
    }[] = [];

    for (const p of products) {
      for (const vol of p.volumes || []) {
        if (lowStockOnly && vol.stock > 5) continue;
        if (q && !`${p.title} ${vol.size}`.toLowerCase().includes(q)) continue;
        list.push({
          productId: p.id,
          productTitle: p.title,
          volId: vol.id,
          size: vol.size,
          price: vol.price,
          stock: vol.stock,
        });
      }
    }
    return list;
  }, [products, search, lowStockOnly]);

  const skinTypeGroups = useMemo(() => {
    const map = new Map<string, { id: string; title: string; stock: number }[]>();
    for (const p of products) {
      for (const st of p.skinTypes || []) {
        const arr = map.get(st) || [];
        arr.push({ id: p.id, title: p.title, stock: p.stockCount });
        map.set(st, arr);
      }
    }
    const q = search.trim().toLowerCase();
    return Array.from(map.entries()).filter(
      ([key]) => !q || key.toLowerCase().includes(q)
    );
  }, [products, search]);

  const fragranceGroups = useMemo(() => {
    const map = new Map<string, { id: string; title: string; stock: number }[]>();
    for (const p of products) {
      for (const note of p.fragranceNotes || []) {
        const arr = map.get(note) || [];
        arr.push({ id: p.id, title: p.title, stock: p.stockCount });
        map.set(note, arr);
      }
    }
    const q = search.trim().toLowerCase();
    return Array.from(map.entries()).filter(
      ([key]) => !q || key.toLowerCase().includes(q)
    );
  }, [products, search]);

  const lowShadeCount = products.reduce(
    (s, p) => s + (p.shades?.filter((sh) => sh.stock <= 5).length || 0),
    0
  );

  return (
    <div className="space-y-5">
      <AdminPanel
        title="مدیریت ویژگی‌ها، شیدهای رنگی و حجم‌های کاتالوگ (Attributes & Stock Matrix)"
        subtitle="مشاهده یکپارچه تمام شیدها، حجم‌ها، انواع پوست و نت‌های رایحه متصل به محصولات با پایش موجودی انبار"
        actions={
          lowShadeCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                setActiveTab('shades');
                setLowStockOnly((prev) => !prev);
              }}
              className={`min-h-[38px] px-3.5 rounded-[8px] border text-xs font-extrabold inline-flex items-center gap-1.5 ${
                lowStockOnly
                  ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                  : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
              <span>
                {lowStockOnly
                  ? 'نمایش همه موجودی‌ها'
                  : `${toFa(lowShadeCount)} شید رو به اتمام`}
              </span>
            </button>
          ) : undefined
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'shades', label: 'شیدهای رنگی و آندرتون', Icon: Palette },
                { id: 'volumes', label: 'حجم‌ها (Volume / ml)', Icon: Droplets },
                { id: 'skinTypes', label: 'انواع پوست', Icon: Sparkles },
                { id: 'fragranceNotes', label: 'طبع و نت رایحه', Icon: Sparkles },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`min-h-[38px] px-3.5 rounded-[8px] border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                  activeTab === id
                    ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                    : 'bg-white border-[#E5DDE1] text-[#595452] hover:border-[#9E1E5D]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px]">
            <Search
              className="w-4 h-4 text-[#6D666A] absolute right-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو نام شید، محصول یا ویژگی..."
              className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-9 pl-3 text-xs"
            />
          </div>
        </div>
      </AdminPanel>

      {activeTab === 'shades' && (
        <AdminPanel
          title={`جدول شیدهای رنگی کاتالوگ (${toFa(shadeRows.length)} شید)`}
          subtitle="برای تغییر موجودی یا رنگ هر شید روی «ویرایش محصول» کلیک کنید"
        >
          {shadeRows.length === 0 ? (
            <EmptyState
              title="شیدی با این فیلتر یافت نشد"
              description="عبارت جستجو را تغییر دهید یا فیلتر کم‌موجودی را بردارید."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {shadeRows.map((row) => (
                <div
                  key={`${row.productId}-${row.shadeId}`}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-full border border-[#D4CACD] flex-shrink-0 shadow-2xs"
                      style={{ backgroundColor: row.hex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-extrabold text-[#171517] truncate">
                        {row.name} ({row.code})
                      </p>
                      <p className="text-[11px] text-[#595452] truncate">
                        {row.productTitle}
                      </p>
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <StatusBadge
                          tone={row.stock <= 5 ? 'warning' : 'success'}
                          label={`موجودی: ${toFa(row.stock)}`}
                          hideIcon
                        />
                        <span className="text-[10px] text-[#6D666A]">
                          {row.undertone}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/catalog/product/${row.productId}`)}
                    className="min-h-[32px] px-2.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[11px] font-bold inline-flex items-center gap-1 flex-shrink-0"
                  >
                    <span>ویرایش</span>
                    <ExternalLink className="w-3 h-3 text-[#9E1E5D]" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </AdminPanel>
      )}

      {activeTab === 'volumes' && (
        <AdminPanel
          title={`جدول حجم‌ها و گزینه‌های میلی‌لیتر (${toFa(volumeRows.length)} گزینه)`}
          subtitle="تمامی حجم‌های تعریف‌شده برای عطرها و محصولات مراقبتی"
        >
          {volumeRows.length === 0 ? (
            <EmptyState
              title="حجمی ثبت نشده است"
              description="از ویرایشگر محصول بخش متغیرها، حجم جدید به کالا اضافه کنید."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {volumeRows.map((row) => (
                <div
                  key={`${row.productId}-${row.volId}`}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span dir="ltr" className="font-black text-[#9E1E5D]">
                        {row.size}
                      </span>
                      <StatusBadge
                        tone={row.stock <= 5 ? 'warning' : 'success'}
                        label={`موجودی: ${toFa(row.stock)}`}
                        hideIcon
                      />
                    </div>
                    <p className="font-bold text-[#171517] truncate">{row.productTitle}</p>
                    <p className="text-[11px] text-[#595452]">
                      قیمت این حجم: {formatToman(row.price)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/catalog/product/${row.productId}`)}
                    className="min-h-[32px] px-2.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[11px] font-bold inline-flex items-center gap-1 flex-shrink-0"
                  >
                    <span>ویرایش</span>
                    <ExternalLink className="w-3 h-3 text-[#9E1E5D]" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </AdminPanel>
      )}

      {(activeTab === 'skinTypes' || activeTab === 'fragranceNotes') && (
        <AdminPanel
          title={
            activeTab === 'skinTypes'
              ? 'فهرست گروه‌های نوع پوست متصل به فیلتر فروشگاه'
              : 'فهرست طبع‌ها و نت‌های بویایی متصل به فیلتر فروشگاه'
          }
          subtitle="برچسب‌هایی که در نوار فیلتر کناری صفحه فروشگاه نمایش داده می‌شوند"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(activeTab === 'skinTypes' ? skinTypeGroups : fragranceGroups).map(
              ([attrValue, prods]) => (
                <div
                  key={attrValue}
                  className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-sm font-black text-[#171517]">
                      {attrValue}
                    </strong>
                    <StatusBadge
                      tone="brand"
                      label={`${toFa(prods.length)} محصول`}
                      hideIcon
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {prods.slice(0, 6).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => navigate(`/admin/catalog/product/${p.id}`)}
                        className="px-2.5 py-1 rounded-md bg-white border border-[#E5DDE1] hover:border-[#9E1E5D] text-[11px] font-bold text-[#171517]"
                      >
                        {p.title}
                      </button>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        </AdminPanel>
      )}
    </div>
  );
};
