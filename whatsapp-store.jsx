import React, { useState, useEffect, useRef } from "react";
import { ShoppingBag, Plus, Minus, X, Lock, Unlock, Trash2, Tag, Phone, MapPin, User, Check, ImagePlus, Layers } from "lucide-react";

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap');`;

const CATEGORIES = ["Shirts", "T-Shirts", "Jeans", "Ethnic Wear", "Casual Wear"];

const DEFAULT_PRODUCTS = [
  { id: "p1", name: "Slim Fit Oxford Shirt", price: 899, size: "M / L / XL", img: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&q=80", category: "Shirts" },
  { id: "p2", name: "Straight Fit Denim", price: 1299, size: "30 / 32 / 34", img: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&q=80", category: "Jeans" },
  { id: "p3", name: "Bomber Jacket", price: 1899, size: "M / L / XL", img: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&q=80", category: "Casual Wear" },
  { id: "p4", name: "Cotton Polo Tee", price: 599, size: "M / L / XL", img: "https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=600&q=80", category: "T-Shirts" },
  { id: "p5", name: "Kurta Set", price: 1499, size: "M / L / XL", img: "https://images.unsplash.com/photo-1610189844502-42e6e6e4a5c8?w=600&q=80", category: "Ethnic Wear" },
];

const DEFAULT_SETTINGS = {
  storeName: "Urban Thread Co.",
  whatsapp: "919999999999",
  bannerImg: "https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=1400&q=80",
  bannerTitle: "New Season, Sharper Fits",
  bannerSubtitle: "Prepaid orders, confirmed straight on WhatsApp",
};

const ADMIN_PIN = "1234";

function currency(n) {
  return "₹" + Number(n).toLocaleString("en-IN");
}

export default function WhatsAppStore() {
  const [products, setProducts] = useState(DEFAULT_PRODUCTS);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [cart, setCart] = useState({});
  const [cartOpen, setCartOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved | error
  const [activeCategory, setActiveCategory] = useState("All");
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [placed, setPlaced] = useState(false);
  const [newProd, setNewProd] = useState({ name: "", price: "", size: "", img: "", category: CATEGORIES[0] });

  useEffect(() => {
    (async () => {
      try {
        const p = await window.storage.get("products", true);
        if (p && p.value) setProducts(JSON.parse(p.value));
      } catch (e) {}
      try {
        const s = await window.storage.get("settings", true);
        if (s && s.value) setSettings((prev) => ({ ...prev, ...JSON.parse(s.value) }));
      } catch (e) {}
      setLoaded(true);
    })();
  }, []);

  async function persist(key, value, setter) {
    setter(value);
    setSaveState("saving");
    try {
      const res = await window.storage.set(key, JSON.stringify(value), true);
      setSaveState(res ? "saved" : "error");
    } catch (e) {
      setSaveState("error");
    }
    setTimeout(() => setSaveState("idle"), 1500);
  }

  function saveProducts(next) {
    persist("products", next, setProducts);
  }
  function saveSettings(next) {
    persist("settings", next, setSettings);
  }

  function addToCart(id) {
    setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
  }
  function changeQty(id, delta) {
    setCart((c) => {
      const next = { ...c, [id]: (c[id] || 0) + delta };
      if (next[id] <= 0) delete next[id];
      return next;
    });
  }
  function removeFromCart(id) {
    setCart((c) => {
      const next = { ...c };
      delete next[id];
      return next;
    });
  }

  const cartItems = Object.entries(cart)
    .map(([id, qty]) => ({ ...products.find((p) => p.id === id), qty }))
    .filter((i) => i.id);
  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cartItems.reduce((s, i) => s + i.price * i.qty, 0);

  const visibleProducts = activeCategory === "All" ? products : products.filter((p) => p.category === activeCategory);
  const usedCategories = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));

  function tryAdminUnlock() {
    if (pinInput === ADMIN_PIN) {
      setIsAdmin(true);
      setPinError(false);
      setPinInput("");
    } else {
      setPinError(true);
    }
  }

  function addProduct() {
    if (!newProd.name || !newProd.price) return;
    const id = "p" + Date.now();
    const next = [
      ...products,
      {
        id,
        name: newProd.name,
        price: Number(newProd.price),
        size: newProd.size || "Free Size",
        img: newProd.img || "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&q=80",
        category: newProd.category || "Casual Wear",
      },
    ];
    saveProducts(next);
    setNewProd({ name: "", price: "", size: "", img: "", category: CATEGORIES[0] });
  }

  function removeProduct(id) {
    saveProducts(products.filter((p) => p.id !== id));
  }

  function sendWhatsAppOrder() {
    const lines = [
      `*New Prepaid Order — ${settings.storeName}*`,
      "",
      ...cartItems.map((i) => `• ${i.name} (${i.size}) x${i.qty} — ${currency(i.price * i.qty)}`),
      "",
      `*Total: ${currency(cartTotal)}*`,
      `Payment: Prepaid`,
      "",
      `Name: ${form.name}`,
      `Phone: ${form.phone}`,
      `Address: ${form.address}`,
      "",
      `Please share payment link / QR to confirm this order.`,
    ];
    const text = encodeURIComponent(lines.join("\n"));
    window.open(`https://wa.me/${settings.whatsapp}?text=${text}`, "_blank");
    setPlaced(true);
  }

  function resetOrder() {
    setCart({});
    setForm({ name: "", phone: "", address: "" });
    setPlaced(false);
    setCheckoutOpen(false);
    setCartOpen(false);
  }

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", background: "#F1EDE6", minHeight: "100vh", color: "#1C1A17" }}>
      <style>{`
        ${FONT_IMPORT}
        .display-font { font-family: 'Oswald', sans-serif; text-transform: uppercase; letter-spacing: 0.02em; }
        .mono-font { font-family: 'JetBrains Mono', monospace; }
        .tag-card { position: relative; }
        .tag-hole { position: absolute; top: 12px; left: 12px; width: 14px; height: 14px; border-radius: 50%; background: #F1EDE6; border: 2px solid #1C1A1722; z-index: 2; }
        .scale-tap { transition: transform 0.15s ease; }
        .scale-tap:active { transform: scale(0.96); }
        .cat-pill { transition: background 0.15s ease, color 0.15s ease; white-space: nowrap; }
        @media (prefers-reduced-motion: reduce) { .scale-tap { transition: none; } }
      `}</style>

      {/* Header */}
      <header style={{ background: "#17150F" }} className="sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag size={22} color="#C1552E" />
            <h1 className="display-font text-lg md:text-xl font-semibold" style={{ color: "#F1EDE6" }}>
              {settings.storeName}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAdminOpen(true)}
              className="scale-tap flex items-center gap-1 px-3 py-2 rounded-full text-sm font-semibold"
              style={{ background: "#F1EDE614", color: "#F1EDE6", border: "1px solid #C1552E55" }}
            >
              {isAdmin ? <Unlock size={16} /> : <Lock size={16} />}
              <span className="hidden sm:inline">Admin</span>
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="scale-tap relative flex items-center gap-1 px-3 py-2 rounded-full font-semibold"
              style={{ background: "#C1552E", color: "#fff" }}
            >
              <ShoppingBag size={18} />
              {cartCount > 0 && (
                <span
                  className="mono-font absolute -top-2 -right-2 text-xs w-5 h-5 rounded-full flex items-center justify-center"
                  style={{ background: "#8A8054", color: "#fff" }}
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Banner */}
      <section className="relative w-full" style={{ height: "clamp(160px, 32vw, 320px)", background: "#1C1A17" }}>
        <img src={settings.bannerImg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-70" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #17150F00 0%, #17150FE6 90%)" }} />
        <div className="relative h-full max-w-5xl mx-auto px-4 flex flex-col justify-end pb-6">
          <p className="mono-font text-xs tracking-widest uppercase mb-1" style={{ color: "#C1552E" }}>
            {settings.bannerSubtitle}
          </p>
          <h2 className="display-font text-2xl md:text-4xl font-semibold" style={{ color: "#F1EDE6" }}>
            {settings.bannerTitle}
          </h2>
        </div>
      </section>

      {/* Category Filter */}
      <div className="sticky top-[64px] z-20 py-3" style={{ background: "#F1EDE6", borderBottom: "1px solid #1C1A1714" }}>
        <div className="max-w-5xl mx-auto px-4 flex gap-2 overflow-x-auto">
          {["All", ...usedCategories].map((c) => (
            <button
              key={c}
              onClick={() => setActiveCategory(c)}
              className="cat-pill scale-tap px-4 py-1.5 rounded-full text-sm font-semibold"
              style={
                activeCategory === c
                  ? { background: "#17150F", color: "#F1EDE6" }
                  : { background: "#1C1A170D", color: "#1C1A1799" }
              }
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      <main className="max-w-5xl mx-auto px-4 py-6 pb-24">
        {!loaded ? (
          <p className="text-center py-16" style={{ color: "#1C1A1766" }}>Loading catalogue…</p>
        ) : visibleProducts.length === 0 ? (
          <p className="text-center py-16" style={{ color: "#1C1A1766" }}>No products in this category yet.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {visibleProducts.map((p) => (
              <div
                key={p.id}
                className="tag-card rounded-2xl overflow-hidden bg-white"
                style={{ border: "1px solid #1C1A1714", boxShadow: "0 2px 10px #1C1A170d" }}
              >
                <span className="tag-hole" />
                <div className="w-full aspect-square overflow-hidden" style={{ background: "#17150F10" }}>
                  <img src={p.img} alt={p.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-3">
                  <p className="mono-font text-[10px] uppercase tracking-wide mb-1" style={{ color: "#8A8054" }}>
                    {p.category}
                  </p>
                  <p className="display-font font-semibold text-sm leading-tight" style={{ color: "#1C1A17" }}>
                    {p.name}
                  </p>
                  <p className="mono-font text-xs mt-1" style={{ color: "#1C1A1777" }}>
                    {p.size}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="mono-font font-bold text-sm" style={{ color: "#C1552E" }}>
                      {currency(p.price)}
                    </span>
                    {isAdmin ? (
                      <button onClick={() => removeProduct(p.id)} className="scale-tap p-1.5 rounded-full" style={{ background: "#C1552E20" }}>
                        <Trash2 size={14} color="#C1552E" />
                      </button>
                    ) : (
                      <button
                        onClick={() => addToCart(p.id)}
                        className="scale-tap px-2.5 py-1.5 rounded-full text-xs font-semibold"
                        style={{ background: "#17150F", color: "#F1EDE6" }}
                      >
                        Add
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 flex justify-end" style={{ background: "#1C1A1766" }} onClick={() => setCartOpen(false)}>
          <div className="w-full max-w-sm h-full bg-white p-5 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="display-font text-lg font-semibold" style={{ color: "#17150F" }}>Your Bag</h3>
              <button onClick={() => setCartOpen(false)} className="scale-tap"><X size={20} /></button>
            </div>
            {cartItems.length === 0 ? (
              <p className="text-sm" style={{ color: "#1C1A1777" }}>Bag is empty. Add something sharp!</p>
            ) : (
              <>
                <div className="space-y-3">
                  {cartItems.map((i) => (
                    <div key={i.id} className="flex gap-3 items-center pb-3" style={{ borderBottom: "1px solid #1C1A1714" }}>
                      <img src={i.img} alt={i.name} className="w-14 h-14 rounded-lg object-cover" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{i.name}</p>
                        <p className="mono-font text-xs" style={{ color: "#C1552E" }}>{currency(i.price)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => changeQty(i.id, -1)} className="scale-tap w-6 h-6 rounded-full flex items-center justify-center" style={{ background: "#17150F15" }}>
                          <Minus size={12} />
                        </button>
                        <span className="mono-font text-sm w-4 text-center">{i.qty}</span>
                        <button onClick={() => changeQty(i.id, 1)} className="scale-tap w-6 h-6 rounded-full flex items-center justify-center" style={{ background: "#17150F15" }}>
                          <Plus size={12} />
                        </button>
                      </div>
                      <button onClick={() => removeFromCart(i.id)} className="scale-tap"><X size={16} color="#C1552E" /></button>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between mt-4 mb-4">
                  <span className="font-semibold">Total</span>
                  <span className="mono-font font-bold text-lg" style={{ color: "#C1552E" }}>{currency(cartTotal)}</span>
                </div>
                <button
                  onClick={() => {
                    setCartOpen(false);
                    setCheckoutOpen(true);
                  }}
                  className="scale-tap w-full py-3 rounded-full font-semibold"
                  style={{ background: "#17150F", color: "#F1EDE6" }}
                >
                  Checkout — Prepaid
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4" style={{ background: "#1C1A1766" }} onClick={() => !placed && setCheckoutOpen(false)}>
          <div className="w-full max-w-sm bg-white rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
            {!placed ? (
              <>
                <h3 className="display-font text-lg font-semibold mb-1" style={{ color: "#17150F" }}>Delivery details</h3>
                <p className="text-xs mb-4" style={{ color: "#1C1A1777" }}>All orders are prepaid — we'll share the payment link on WhatsApp to confirm.</p>
                <div className="space-y-3">
                  <label className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ background: "#17150F08" }}>
                    <User size={16} color="#1C1A1799" />
                    <input placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="flex-1 bg-transparent outline-none text-sm" />
                  </label>
                  <label className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ background: "#17150F08" }}>
                    <Phone size={16} color="#1C1A1799" />
                    <input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="flex-1 bg-transparent outline-none text-sm" />
                  </label>
                  <label className="flex items-start gap-2 rounded-xl px-3 py-2" style={{ background: "#17150F08" }}>
                    <MapPin size={16} color="#1C1A1799" className="mt-1" />
                    <textarea placeholder="Delivery address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} className="flex-1 bg-transparent outline-none text-sm resize-none" />
                  </label>
                </div>
                <button
                  disabled={!form.name || !form.phone || !form.address}
                  onClick={sendWhatsAppOrder}
                  className="scale-tap w-full mt-5 py-3 rounded-full font-semibold disabled:opacity-40"
                  style={{ background: "#25D366", color: "#fff" }}
                >
                  Send order on WhatsApp
                </button>
                <button onClick={() => setCheckoutOpen(false)} className="w-full mt-2 py-2 text-sm" style={{ color: "#1C1A1777" }}>
                  Back to bag
                </button>
              </>
            ) : (
              <div className="text-center py-4">
                <div className="w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-3" style={{ background: "#25D36622" }}>
                  <Check size={26} color="#25D366" />
                </div>
                <h3 className="display-font text-lg font-semibold mb-1">Order sent!</h3>
                <p className="text-sm mb-4" style={{ color: "#1C1A1777" }}>
                  Check WhatsApp — we'll send the payment link to confirm this order.
                </p>
                <button onClick={resetOrder} className="scale-tap w-full py-3 rounded-full font-semibold" style={{ background: "#17150F", color: "#F1EDE6" }}>
                  Continue shopping
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Admin Modal */}
      {adminOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4" style={{ background: "#1C1A1766" }} onClick={() => setAdminOpen(false)}>
          <div className="w-full max-w-sm bg-white rounded-2xl p-5 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="display-font text-lg font-semibold" style={{ color: "#17150F" }}>Admin</h3>
              <div className="flex items-center gap-2">
                {saveState === "saving" && <span className="text-xs" style={{ color: "#1C1A1777" }}>Saving…</span>}
                {saveState === "saved" && <span className="text-xs" style={{ color: "#25D366" }}>Saved ✓</span>}
                {saveState === "error" && <span className="text-xs" style={{ color: "#C1552E" }}>Save failed</span>}
                <button onClick={() => setAdminOpen(false)} className="scale-tap"><X size={20} /></button>
              </div>
            </div>

            {!isAdmin ? (
              <div>
                <p className="text-sm mb-2" style={{ color: "#1C1A1788" }}>Enter PIN to manage the store (demo PIN: 1234)</p>
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none mb-2"
                  style={{ background: "#17150F08" }}
                  placeholder="PIN"
                />
                {pinError && <p className="text-xs mb-2" style={{ color: "#C1552E" }}>Wrong PIN, try again.</p>}
                <button onClick={tryAdminUnlock} className="scale-tap w-full py-2.5 rounded-full font-semibold" style={{ background: "#17150F", color: "#F1EDE6" }}>
                  Unlock
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold mb-1.5 flex items-center gap-1" style={{ color: "#1C1A1799" }}>
                    <ImagePlus size={12} /> Banner
                  </p>
                  <input
                    value={settings.bannerImg}
                    onChange={(e) => saveSettings({ ...settings, bannerImg: e.target.value })}
                    placeholder="Banner image URL"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none mb-2"
                    style={{ background: "#17150F08" }}
                  />
                  <input
                    value={settings.bannerTitle}
                    onChange={(e) => saveSettings({ ...settings, bannerTitle: e.target.value })}
                    placeholder="Banner title"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none mb-2"
                    style={{ background: "#17150F08" }}
                  />
                  <input
                    value={settings.bannerSubtitle}
                    onChange={(e) => saveSettings({ ...settings, bannerSubtitle: e.target.value })}
                    placeholder="Banner subtitle"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: "#17150F08" }}
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold mb-1.5" style={{ color: "#1C1A1799" }}>Store settings</p>
                  <input
                    value={settings.storeName}
                    onChange={(e) => saveSettings({ ...settings, storeName: e.target.value })}
                    placeholder="Store name"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none mb-2"
                    style={{ background: "#17150F08" }}
                  />
                  <input
                    value={settings.whatsapp}
                    onChange={(e) => saveSettings({ ...settings, whatsapp: e.target.value.replace(/[^0-9]/g, "") })}
                    placeholder="WhatsApp number, country code + number"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: "#17150F08" }}
                  />
                  <p className="text-xs mt-1" style={{ color: "#1C1A1766" }}>e.g. 91XXXXXXXXXX — orders will open a WhatsApp chat to this number.</p>
                </div>

                <div>
                  <p className="text-xs font-semibold mb-1.5 flex items-center gap-1" style={{ color: "#1C1A1799" }}>
                    <Layers size={12} /> Add product
                  </p>
                  <div className="space-y-2">
                    <input value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} placeholder="Product name" className="w-full rounded-xl px-3 py-2 text-sm outline-none" style={{ background: "#17150F08" }} />
                    <input value={newProd.price} onChange={(e) => setNewProd({ ...newProd, price: e.target.value })} placeholder="Price (₹)" type="number" className="w-full rounded-xl px-3 py-2 text-sm outline-none" style={{ background: "#17150F08" }} />
                    <input value={newProd.size} onChange={(e) => setNewProd({ ...newProd, size: e.target.value })} placeholder="Size" className="w-full rounded-xl px-3 py-2 text-sm outline-none" style={{ background: "#17150F08" }} />
                    <input value={newProd.img} onChange={(e) => setNewProd({ ...newProd, img: e.target.value })} placeholder="Image URL" className="w-full rounded-xl px-3 py-2 text-sm outline-none" style={{ background: "#17150F08" }} />
                    <select
                      value={newProd.category}
                      onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                      className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                      style={{ background: "#17150F08" }}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <button onClick={addProduct} className="scale-tap w-full py-2.5 rounded-full font-semibold" style={{ background: "#C1552E", color: "#fff" }}>
                      Add product
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold mb-1.5" style={{ color: "#1C1A1799" }}>Manage catalogue ({products.length})</p>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {products.map((p) => (
                      <div key={p.id} className="flex items-center gap-2 rounded-xl p-2" style={{ background: "#17150F08" }}>
                        <img src={p.img} className="w-9 h-9 rounded-lg object-cover" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold truncate">{p.name}</p>
                          <p className="mono-font text-xs" style={{ color: "#1C1A1777" }}>{currency(p.price)} · {p.category}</p>
                        </div>
                        <button onClick={() => removeProduct(p.id)} className="scale-tap p-1.5 rounded-full" style={{ background: "#C1552E20" }}>
                          <Trash2 size={14} color="#C1552E" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
