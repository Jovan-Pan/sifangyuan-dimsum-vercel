"use client";
import { menuData as menu } from "@/data/menuData";


export default function GalleryPage() {
  const items: Array<{
    category: string;
    categoryCn: string;
    categoryEn: string;
    imgKey: string;
    name: string;
    nameCn: string;
    nameEn: string;
    price: string;
  }> = [];
  for (const cat of menu) {
    for (const it of cat.items) {
      const img = (it as any).img;
      if (!img) continue;
      items.push({
        category: cat.label || "",
        categoryCn: (cat as any).labelCn || "",
        categoryEn: (cat as any).labelEn || "",
        imgKey: img,
        name: (it as any).name || "",
        nameCn: (it as any).nameCn || "",
        nameEn: (it as any).nameEn || "",
        price: (it as any).price || "",
      });
    }
  }

  // Group by category
  const byCat = new Map<string, typeof items>();
  for (const it of items) {
    if (!byCat.has(it.category)) byCat.set(it.category, []);
    byCat.get(it.category)!.push(it);
  }

  return (
    <div style={{ background: "#1a1a1a", color: "#fff", padding: 20, fontFamily: 'system-ui, -apple-system, sans-serif', minHeight: '100vh' }}>
      <h1 style={{ textAlign: 'center', fontSize: '2rem', marginBottom: 8, color: '#C9A84C' }}>
        Si Fang Yuan - Menu Images Gallery
      </h1>
      <p style={{ textAlign: 'center', color: '#aaa', marginBottom: 32, fontSize: '0.9rem' }}>
        Total {items.length} items · Click any image to enlarge
      </p>
      {menu.map((cat: any) => {
        const catItems = byCat.get(cat.label || "") || [];
        if (catItems.length === 0) return null;
        return (
          <div key={cat.id} style={{
            marginBottom: 40,
            background: '#2a2a2a',
            borderRadius: 12,
            padding: 20,
            borderLeft: '4px solid #C9A84C'
          }}>
            <h2 style={{ color: '#C9A84C', marginBottom: 4, fontSize: '1.4rem' }}>{cat.label}</h2>
            <div style={{ color: '#888', fontSize: '0.85rem', marginBottom: 16 }}>
              {cat.labelCn} · {cat.labelEn} · {catItems.length} items
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 16
            }}>
              {catItems.map((item) => {
                const isMulti = item.price.includes('|');
                return (
                  <div key={item.imgKey + item.name} style={{
                    background: '#333',
                    borderRadius: 8,
                    overflow: 'hidden',
                    cursor: 'default',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = '0 8px 20px rgba(201, 168, 76, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = '';
                    e.currentTarget.style.boxShadow = '';
                  }}
                  >
                    <img
                      src={`/images/menu/${item.imgKey}.webp`}
                      alt={item.name}
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                      style={{
                        width: '100%',
                        height: 280,
                        objectFit: 'contain',
                        display: 'block',
                        background: '#F2E8CD'
                      }}
                    />
                    <div style={{ padding: '10px 12px' }}>
                      <div style={{ color: '#C9A84C', fontSize: '0.75rem', fontWeight: 'bold', wordBreak: 'break-all', marginBottom: 4 }}>
                        {item.imgKey}
                      </div>
                      <div style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 600, marginBottom: 2 }}>
                        {item.name}
                      </div>
                      <div style={{ color: '#aaa', fontSize: '0.85rem', marginBottom: 4 }}>
                        {item.nameCn}
                      </div>
                      <div style={{ color: '#888', fontSize: '0.8rem', fontStyle: 'italic', marginBottom: 6 }}>
                        {item.nameEn}
                      </div>
                      {isMulti ? (
                        <div style={{ color: '#C9A84C', fontSize: '0.75rem', lineHeight: 1.3, fontWeight: 'bold' }}>
                          {item.price.split('|').map((l, i) => (
                            <div key={i}>{l.trim()}</div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ color: '#C9A84C', fontSize: '0.9rem', fontWeight: 'bold' }}>
                          {item.price}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
