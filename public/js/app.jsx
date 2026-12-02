const { useState, useEffect, useMemo, createContext, useContext } = React;
const Ctx = createContext();
const useApp = () => useContext(Ctx);
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const go = h => { location.hash = h; window.scrollTo(0, 0); };
const fmtTime = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function useHash() {
  const [h, setH] = useState(location.hash || '#/');
  useEffect(() => { const f = () => setH(location.hash || '#/'); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return h;
}

/* ---------- pricing ---------- */
function priceOf(cart, coupon) {
  const r = DB.restaurant(cart.rid);
  const lines = r ? Object.entries(cart.items).map(([id, qty]) => ({ item: r.menu.find(i => i.id === id), qty })).filter(l => l.item) : [];
  const subtotal = lines.reduce((s, l) => s + l.item.price * l.qty, 0);
  let delivery = subtotal === 0 ? 0 : subtotal >= 499 ? 0 : 40;
  let discount = 0;
  if (coupon) { discount = coupon.discount || 0; if (coupon.freeDelivery) delivery = 0; }
  const tax = Math.round((subtotal - discount) * 0.05);
  return { r, lines, subtotal, delivery, discount, tax, total: Math.max(0, subtotal - discount + delivery + tax) };
}

/* ---------- small components ---------- */
const VegDot = ({ veg }) => <span className={'veg-dot' + (veg ? '' : ' nv')} title={veg ? 'Veg' : 'Non-veg'} />;

function QtyBox({ qty, onAdd, onSub }) {
  return <div className="qty"><button onClick={onSub}>−</button><span>{qty}</span><button onClick={onAdd}>+</button></div>;
}

function Nav() {
  const { user, cartCount, logout } = useApp();
  return (
    <header className="nav"><div className="container">
      <div className="brand" onClick={() => go('#/')}>Quick<span>Bite</span></div>
      <nav className="nav-links">
        <a href="#/">Restaurants</a>
        {user && user.role === 'customer' && <><a href="#/orders">My Orders</a><a href="#/favorites">Favourites</a></>}
        {user && user.role === 'admin' && <a href="#/admin">Admin Panel</a>}
        {user ? <><a href="#/profile">👤 {user.name.split(' ')[0]}</a><button onClick={logout}>Logout</button></>
              : <><a href="#/login">Login</a><a href="#/register">Sign up</a></>}
        {(!user || user.role === 'customer') && <a href="#/cart" className="cart-pill">🛒 Cart ({cartCount})</a>}
      </nav>
    </div></header>
  );
}

/* ---------- Home ---------- */
function Home() {
  const { user, bump } = useApp();
  const [q, setQ] = useState('');
  const [cuisine, setCuisine] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [sort, setSort] = useState('rating');
  const all = DB.restaurants();
  const cuisines = ['All', ...new Set(all.map(r => r.cuisine))];
  const list = all.filter(r => {
    const t = q.toLowerCase();
    const match = !t || r.name.toLowerCase().includes(t) || r.cuisine.toLowerCase().includes(t) || r.menu.some(i => i.name.toLowerCase().includes(t));
    return match && (cuisine === 'All' || r.cuisine === cuisine) && (!vegOnly || r.menu.some(i => i.veg));
  }).sort((a, b) => sort === 'rating' ? b.rating - a.rating : sort === 'eta' ? a.eta - b.eta : a.name.localeCompare(b.name));
  return (<>
    <section className="hero"><div className="container">
      <h1>Hungry? <em>Hot food</em> at your door in minutes.</h1>
      <p>Order from the best kitchens around you. Try coupon <b>WELCOME50</b> on your first order.</p>
      <div className="search"><input placeholder="Search restaurants, cuisines or dishes…" value={q} onChange={e => setQ(e.target.value)} /></div>
    </div></section>
    <div className="container">
      <div className="chips">
        {cuisines.map(c => <button key={c} className={'chip' + (c === cuisine ? ' on' : '')} onClick={() => setCuisine(c)}>{c}</button>)}
        <button className={'chip' + (vegOnly ? ' on' : '')} onClick={() => setVegOnly(!vegOnly)}>🟢 Has veg options</button>
        <select className="chip" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="rating">Sort: Top rated</option><option value="eta">Sort: Fastest</option><option value="name">Sort: A–Z</option>
        </select>
      </div>
      {list.length === 0 ? <div className="empty"><div className="big">🔍</div><p>No restaurants match your search.</p></div> :
        <div className="grid">{list.map(r => {
          const fav = user && user.favorites.includes(r.id);
          return (
            <div key={r.id} className="card rcard" onClick={() => go('#/restaurant/' + r.id)}>
              <div className="cover" style={{ background: r.color + '22' }}>{r.emoji}
                {user && user.role === 'customer' && <button className="fav" onClick={e => { e.stopPropagation(); DB.toggleFavorite(user.id, r.id); bump(); }}>{fav ? '❤️' : '🤍'}</button>}
              </div>
              <div className="body">
                <div className="row between"><h3>{r.name}</h3><span className="rating">★ {r.rating}</span></div>
                <p className="muted">{r.cuisine} • {r.area}</p>
                <p className="muted">🕒 {r.eta} mins • {r.ratingCount} ratings</p>
              </div>
            </div>);
        })}</div>}
    </div>
  </>);
}

/* ---------- Restaurant + menu ---------- */
function RestaurantPage({ id }) {
  const { cart, addItem, subItem, toast } = useApp();
  const r = DB.restaurant(id);
  const [vegOnly, setVegOnly] = useState(false);
  if (!r) return <div className="empty container"><div className="big">😕</div><p>Restaurant not found.</p></div>;
  const cats = [...new Set(r.menu.map(i => i.cat || 'Others'))];
  const reviews = DB.orders().filter(o => o.rid === r.id && o.review).sort((a, b) => b.review.at - a.review.at).slice(0, 5);
  const p = priceOf(cart, null);
  return (
    <div className="container">
      <div className="rhead">
        <div className="row"><span style={{ fontSize: '3rem' }}>{r.emoji}</span>
          <div><h1>{r.name}</h1><p className="muted">{r.cuisine} • {r.area} • 🕒 {r.eta} mins • <span className="rating">★ {r.rating}</span> ({r.ratingCount})</p></div></div>
        <div className="chips"><button className={'chip' + (vegOnly ? ' on' : '')} onClick={() => setVegOnly(!vegOnly)}>🟢 Veg only</button></div>
      </div>
      <div className="layout">
        <div>
          <div className="card">
            {cats.map(c => { const items = r.menu.filter(i => (i.cat || 'Others') === c && (!vegOnly || i.veg)); if (!items.length) return null;
              return <div key={c}><h3 className="cat-title" style={{ padding: '0 16px' }}>{c}</h3>
                {items.map(i => { const qty = cart.rid === r.id ? (cart.items[i.id] || 0) : 0;
                  return <div key={i.id} className={'item' + (i.available ? '' : ' off')}>
                    <div className="emoji">{i.emoji}</div>
                    <div className="info"><div className="row"><VegDot veg={i.veg} /><b>{i.name}</b></div><p className="muted">{i.desc}</p><b>{inr(i.price)}</b></div>
                    {!i.available ? <span className="badge">Sold out</span> : qty ? <QtyBox qty={qty} onAdd={() => addItem(r.id, i.id)} onSub={() => subItem(i.id)} />
                      : <button className="btn ghost sm" onClick={() => addItem(r.id, i.id)}>ADD</button>}
                  </div>; })}</div>; })}
          </div>
          <h3 className="cat-title">Customer reviews</h3>
          {reviews.length === 0 ? <p className="muted">No written reviews yet.</p> : reviews.map(o => (
            <div key={o.id} className="card" style={{ padding: 14, marginBottom: 10 }}>
              <b>{'★'.repeat(o.review.rating)}{'☆'.repeat(5 - o.review.rating)}</b> <span className="muted">{o.address.name} • {fmtTime(o.review.at)}</span>
              <p>{o.review.comment || <i className="muted">No comment</i>}</p></div>))}
        </div>
        <aside className="card side">
          <h3>Your cart</h3>
          {p.lines.length === 0 ? <p className="muted" style={{ margin: '10px 0' }}>Your cart is empty. Add something tasty!</p> : <>
            <p className="muted">from {p.r.name}</p>
            {p.lines.map(l => <div className="line" key={l.item.id}><span>{l.item.name} × {l.qty}</span><b>{inr(l.item.price * l.qty)}</b></div>)}
            <div className="line total"><span>Subtotal</span><span>{inr(p.subtotal)}</span></div>
            <button className="btn" style={{ width: '100%', marginTop: 12 }} onClick={() => go('#/cart')}>View cart & checkout</button></>}
        </aside>
      </div>
    </div>);
}

/* ---------- Cart ---------- */
function CartPage() {
  const { cart, addItem, subItem, coupon, setCoupon, toast } = useApp();
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [coupons, setCoupons] = useState([]);
  useEffect(() => { fetch('/api/coupons').then(r => r.json()).then(setCoupons).catch(() => {}); }, []);
  const p = priceOf(cart, coupon);
  if (!p.lines.length) return <div className="empty container"><div className="big">🛒</div><h2>Your cart is empty</h2><p>Pick a restaurant and add a few dishes.</p><br /><button className="btn" onClick={() => go('#/')}>Browse restaurants</button></div>;
  async function apply(c) {
    const value = (c || code).trim(); if (!value) return;
    try {
      const res = await fetch('/api/coupons/validate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: value, subtotal: p.subtotal }) });
      const d = await res.json();
      if (d.valid) { setCoupon(d); setMsg('✅ ' + d.code + ' applied: ' + d.message); } else { setCoupon(null); setMsg('❌ ' + d.message); }
    } catch { setMsg('❌ Could not reach server to validate coupon'); }
  }
  return (
    <div className="container" style={{ paddingTop: 30 }}>
      <h2>Your cart – {p.r.name}</h2>
      <div className="layout" style={{ marginTop: 16 }}>
        <div className="card">{p.lines.map(l => (
          <div className="item" key={l.item.id}><div className="emoji">{l.item.emoji}</div>
            <div className="info"><div className="row"><VegDot veg={l.item.veg} /><b>{l.item.name}</b></div><p className="muted">{inr(l.item.price)} each</p></div>
            <QtyBox qty={l.qty} onAdd={() => addItem(p.r.id, l.item.id)} onSub={() => subItem(l.item.id)} /><b style={{ width: 70, textAlign: 'right' }}>{inr(l.item.price * l.qty)}</b></div>))}</div>
        <aside className="card side">
          <h3>Bill details</h3>
          <div className="field" style={{ marginTop: 10 }}><label>Coupon code</label>
            <div className="row"><input value={code} onChange={e => setCode(e.target.value)} placeholder="e.g. WELCOME50" /><button className="btn sm" onClick={() => apply()}>Apply</button></div>
            {msg && <p className="muted" style={{ marginTop: 6 }}>{msg}</p>}
            <p className="muted" style={{ marginTop: 6 }}>{coupons.map(c => <span key={c.code}><a href="#/cart" onClick={e => { e.preventDefault(); setCode(c.code); apply(c.code); }} style={{ color: 'var(--chili)', fontWeight: 700 }}>{c.code}</a> {c.desc}<br /></span>)}</p></div>
          <div className="line"><span>Item total</span><span>{inr(p.subtotal)}</span></div>
          {p.discount > 0 && <div className="line" style={{ color: 'var(--leaf)' }}><span>Discount</span><span>− {inr(p.discount)}</span></div>}
          <div className="line"><span>Delivery fee {p.subtotal >= 499 && '(free over ₹499)'}</span><span>{p.delivery ? inr(p.delivery) : 'FREE'}</span></div>
          <div className="line"><span>GST (5%)</span><span>{inr(p.tax)}</span></div>
          <div className="line total"><span>To pay</span><span>{inr(p.total)}</span></div>
          <button className="btn" style={{ width: '100%', marginTop: 14 }} onClick={() => go('#/checkout')}>Proceed to checkout</button>
        </aside>
      </div>
    </div>);
}

/* ---------- Checkout ---------- */
function Checkout() {
  const { user, cart, coupon, setCoupon, bump, toast } = useApp();
  const saved = user ? user.addresses : [];
  const [f, setF] = useState({ name: user ? user.name : '', phone: user ? user.phone : '', line: saved[0] ? saved[0].line : '', city: saved[0] ? saved[0].city : 'Kolkata', pin: saved[0] ? saved[0].pin : '', note: '' });
  const [pay, setPay] = useState('COD');
  const [upi, setUpi] = useState(''); const [card, setCard] = useState({ no: '', exp: '', cvv: '' });
  const [err, setErr] = useState('');
  const [saveAddr, setSaveAddr] = useState(true);
  useEffect(() => { if (!user) go('#/login'); }, []);
  if (!user) return null;
  const p = priceOf(cart, coupon);
  if (!p.lines.length) return <div className="empty container"><p>Nothing to checkout.</p></div>;
  const set = k => e => setF({ ...f, [k]: e.target.value });
  function place() {
    if (!f.name.trim() || !/^[6-9]\d{9}$/.test(f.phone)) return setErr('Enter a valid name and 10-digit Indian mobile number');
    if (!f.line.trim() || !/^\d{6}$/.test(f.pin)) return setErr('Enter a full address and a 6-digit PIN code');
    if (pay === 'UPI' && !/^[\w.\-]{2,}@[a-z]{2,}$/i.test(upi)) return setErr('Enter a valid UPI ID, e.g. name@okbank');
    if (pay === 'Card') {
      if (!/^\d{16}$/.test(card.no.replace(/\s/g, ''))) return setErr('Card number must be 16 digits');
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.exp)) return setErr('Expiry must be MM/YY');
      if (!/^\d{3}$/.test(card.cvv)) return setErr('CVV must be 3 digits');
    }
    if (saveAddr && !saved.some(a => a.line === f.line)) DB.updateUser(user.id, { addresses: [...saved, { line: f.line, city: f.city, pin: f.pin }] });
    const o = DB.placeOrder({ userId: user.id, rid: p.r.id, rname: p.r.name, remoji: p.r.emoji,
      items: p.lines.map(l => ({ id: l.item.id, name: l.item.name, price: l.item.price, qty: l.qty, veg: l.item.veg })),
      subtotal: p.subtotal, discount: p.discount, delivery: p.delivery, tax: p.tax, total: p.total, coupon: coupon ? coupon.code : null,
      payment: pay === 'COD' ? 'Cash on Delivery' : pay === 'UPI' ? 'UPI (' + upi + ')' : 'Card ending ' + card.no.replace(/\s/g, '').slice(-4),
      paid: pay !== 'COD', address: { name: f.name, phone: f.phone, line: f.line, city: f.city, pin: f.pin, note: f.note } });
    setCoupon(null); bump(); toast('Order placed! 🎉'); go('#/order/' + o.id);
  }
  return (
    <div className="container" style={{ paddingTop: 30 }}><h2>Checkout</h2>
      <div className="layout" style={{ marginTop: 16 }}>
        <div className="card" style={{ padding: 22 }}>
          {err && <div className="err">{err}</div>}
          <h3 style={{ marginBottom: 10 }}>Delivery address</h3>
          {saved.length > 0 && <div className="chips" style={{ margin: '0 0 12px' }}>{saved.map((a, i) => <button key={i} className="chip" onClick={() => setF({ ...f, line: a.line, city: a.city, pin: a.pin })}>📍 {a.line.slice(0, 22)}</button>)}</div>}
          <div className="field"><label>Full name</label><input value={f.name} onChange={set('name')} /></div>
          <div className="field"><label>Mobile number</label><input value={f.phone} onChange={set('phone')} maxLength={10} /></div>
          <div className="field"><label>Address (flat, building, street)</label><textarea rows={2} value={f.line} onChange={set('line')} /></div>
          <div className="row"><div className="field" style={{ flex: 1 }}><label>City</label><input value={f.city} onChange={set('city')} /></div>
            <div className="field" style={{ flex: 1 }}><label>PIN code</label><input value={f.pin} onChange={set('pin')} maxLength={6} /></div></div>
          <div className="field"><label>Delivery instructions (optional)</label><input value={f.note} onChange={set('note')} placeholder="Ring the bell twice…" /></div>
          <label className="muted"><input type="checkbox" checked={saveAddr} onChange={e => setSaveAddr(e.target.checked)} /> Save this address</label>
          <h3 style={{ margin: '18px 0 10px' }}>Payment (simulated)</h3>
          <div className="pay-opt">{[['COD', '💵 Cash'], ['UPI', '📱 UPI'], ['Card', '💳 Card']].map(([k, l]) =>
            <label key={k} className={pay === k ? 'on' : ''}><input type="radio" name="pay" checked={pay === k} onChange={() => setPay(k)} />{l}</label>)}</div>
          {pay === 'UPI' && <div className="field"><label>UPI ID</label><input value={upi} onChange={e => setUpi(e.target.value)} placeholder="name@okbank" /></div>}
          {pay === 'Card' && <><div className="field"><label>Card number</label><input value={card.no} onChange={e => setCard({ ...card, no: e.target.value })} placeholder="1234 5678 9012 3456" /></div>
            <div className="row"><div className="field" style={{ flex: 1 }}><label>Expiry</label><input value={card.exp} onChange={e => setCard({ ...card, exp: e.target.value })} placeholder="MM/YY" /></div>
              <div className="field" style={{ flex: 1 }}><label>CVV</label><input type="password" value={card.cvv} onChange={e => setCard({ ...card, cvv: e.target.value })} maxLength={3} /></div></div></>}
        </div>
        <aside className="card side"><h3>Order summary</h3><p className="muted">{p.r.name}</p>
          {p.lines.map(l => <div className="line" key={l.item.id}><span>{l.item.name} × {l.qty}</span><span>{inr(l.item.price * l.qty)}</span></div>)}
          {p.discount > 0 && <div className="line"><span>Discount</span><span>− {inr(p.discount)}</span></div>}
          <div className="line"><span>Delivery</span><span>{p.delivery ? inr(p.delivery) : 'FREE'}</span></div>
          <div className="line"><span>GST</span><span>{inr(p.tax)}</span></div>
          <div className="line total"><span>Total</span><span>{inr(p.total)}</span></div>
          <button className="btn" style={{ width: '100%', marginTop: 14 }} onClick={place}>Place order • {inr(p.total)}</button></aside>
      </div></div>);
}

/* ---------- Orders ---------- */
const badgeCls = s => s === 'Out for Delivery' ? 'Out' : s;
function Orders() {
  const { user } = useApp();
  useEffect(() => { if (!user) go('#/login'); }, []);
  if (!user) return null;
  const list = DB.ordersOf(user.id);
  return (<div className="container" style={{ paddingTop: 30 }}><h2>My orders</h2>
    {list.length === 0 ? <div className="empty"><div className="big">🧾</div><p>No orders yet.</p></div> :
      <div style={{ display: 'grid', gap: 14, marginTop: 16 }}>{list.map(o => (
        <div key={o.id} className="card" style={{ padding: 18, cursor: 'pointer' }} onClick={() => go('#/order/' + o.id)}>
          <div className="row between"><h3>{o.remoji} {o.rname}</h3><span className={'badge ' + badgeCls(o.status)}>{o.status}</span></div>
          <p className="muted">#{o.id} • {fmtTime(o.createdAt)}</p>
          <p>{o.items.map(i => i.name + ' × ' + i.qty).join(', ')}</p>
          <b>{inr(o.total)}</b></div>))}</div>}
  </div>);
}

function OrderDetail({ id }) {
  const { user, bump, toast, reorder } = useApp();
  const [, tick] = useState(0);
  const [stars, setStars] = useState(0); const [comment, setComment] = useState('');
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t); }, []);
  const o = DB.order(id);
  if (!o || !user || (o.userId !== user.id && user.role !== 'admin')) return <div className="empty container"><p>Order not found.</p></div>;
  const idx = DB.STAGES.indexOf(o.status);
  const icons = ['📝', '👨‍🍳', '🛵', '✅'];
  const cancelled = o.status === 'Cancelled';
  return (
    <div className="container" style={{ paddingTop: 30, maxWidth: 780 }}>
      <div className="row between"><h2>Order #{o.id}</h2><span className={'badge ' + badgeCls(o.status)}>{o.status}</span></div>
      <p className="muted">{o.remoji} {o.rname} • placed {fmtTime(o.createdAt)}</p>
      {cancelled ? <div className="err" style={{ marginTop: 16 }}>This order was cancelled.</div> :
        <div className="track">{DB.STAGES.map((s, i) => <div key={s} className={'step' + (i < idx || o.status === 'Delivered' ? ' done' : i === idx ? ' now' : '')}><div className="dot">{icons[i]}</div>{s}</div>)}</div>}
      {!cancelled && o.status !== 'Delivered' && <p className="muted" style={{ textAlign: 'center' }}>Live status updates automatically (demo speed).</p>}
      <div className="card" style={{ padding: 20, marginTop: 20 }}>
        <h3>Items</h3>
        {o.items.map(i => <div className="line" key={i.id}><span><VegDot veg={i.veg} /> {i.name} × {i.qty}</span><span>{inr(i.price * i.qty)}</span></div>)}
        <div className="line"><span>Subtotal</span><span>{inr(o.subtotal)}</span></div>
        {o.discount > 0 && <div className="line"><span>Discount ({o.coupon})</span><span>− {inr(o.discount)}</span></div>}
        <div className="line"><span>Delivery</span><span>{o.delivery ? inr(o.delivery) : 'FREE'}</span></div>
        <div className="line"><span>GST</span><span>{inr(o.tax)}</span></div>
        <div className="line total"><span>Total</span><span>{inr(o.total)}</span></div>
        <p className="muted" style={{ marginTop: 10 }}>Payment: {o.payment} {o.paid ? '(paid)' : '(pay on delivery)'}</p>
        <p className="muted">Deliver to: {o.address.name}, {o.address.line}, {o.address.city} {o.address.pin} • {o.address.phone}</p>
      </div>
      <div className="row" style={{ marginTop: 16, flexWrap: 'wrap' }}>
        {['Placed', 'Preparing'].includes(o.status) && <button className="btn ghost" onClick={() => { DB.cancelOrder(o.id); bump(); toast('Order cancelled'); }}>Cancel order</button>}
        {user.role === 'customer' && <button className="btn dark" onClick={() => reorder(o)}>Reorder</button>}
        <button className="btn ghost" onClick={() => window.print()}>🖨 Print invoice</button>
      </div>
      {o.status === 'Delivered' && user.role === 'customer' && (
        <div className="card" style={{ padding: 20, marginTop: 20 }}>
          {o.review ? <><h3>Your review</h3><b>{'★'.repeat(o.review.rating)}{'☆'.repeat(5 - o.review.rating)}</b><p>{o.review.comment}</p></> : <>
            <h3>Rate your order</h3>
            <div className="stars">{[1, 2, 3, 4, 5].map(n => <button key={n} className={n <= stars ? 'on' : ''} onClick={() => setStars(n)}>★</button>)}</div>
            <div className="field"><textarea rows={2} placeholder="Tell others about the food…" value={comment} onChange={e => setComment(e.target.value)} /></div>
            <button className="btn" disabled={!stars} onClick={() => { DB.reviewOrder(o.id, stars, comment); bump(); toast('Thanks for your feedback!'); }}>Submit review</button></>}
        </div>)}
    </div>);
}

/* ---------- Favourites & Profile ---------- */
function Favorites() {
  const { user } = useApp();
  useEffect(() => { if (!user) go('#/login'); }, []);
  if (!user) return null;
  const list = DB.restaurants().filter(r => user.favorites.includes(r.id));
  return (<div className="container" style={{ paddingTop: 30 }}><h2>Favourite restaurants</h2>
    {list.length === 0 ? <div className="empty"><div className="big">🤍</div><p>Tap the heart on a restaurant to save it here.</p></div> :
      <div className="grid" style={{ marginTop: 16 }}>{list.map(r => <div key={r.id} className="card rcard" onClick={() => go('#/restaurant/' + r.id)}>
        <div className="cover" style={{ background: r.color + '22' }}>{r.emoji}</div><div className="body"><h3>{r.name}</h3><p className="muted">{r.cuisine} • ★ {r.rating}</p></div></div>)}</div>}
  </div>);
}

function Profile() {
  const { user, bump, toast } = useApp();
  const [name, setName] = useState(user ? user.name : ''); const [phone, setPhone] = useState(user ? user.phone : '');
  useEffect(() => { if (!user) go('#/login'); }, []);
  if (!user) return null;
  return (<div className="card form"><h2>My profile</h2>
    <div className="field"><label>Email</label><input value={user.email} disabled /></div>
    <div className="field"><label>Name</label><input value={name} onChange={e => setName(e.target.value)} /></div>
    <div className="field"><label>Phone</label><input value={phone} maxLength={10} onChange={e => setPhone(e.target.value)} /></div>
    <button className="btn" onClick={() => { if (!name.trim()) return; DB.updateUser(user.id, { name: name.trim(), phone }); bump(); toast('Profile updated'); }}>Save changes</button>
    <h3 style={{ margin: '24px 0 8px' }}>Saved addresses</h3>
    {user.addresses.length === 0 ? <p className="muted">None yet – they are saved at checkout.</p> : user.addresses.map((a, i) =>
      <div className="line" key={i}><span>📍 {a.line}, {a.city} {a.pin}</span><button className="btn sm ghost" onClick={() => { DB.updateUser(user.id, { addresses: user.addresses.filter((_, j) => j !== i) }); bump(); }}>Remove</button></div>)}
  </div>);
}

/* ---------- Auth ---------- */
function AuthForm({ mode }) {
  const { setUser, toast } = useApp();
  const reg = mode === 'register';
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [err, setErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setErr('');
    try {
      if (reg) {
        if (f.name.trim().length < 2) throw new Error('Please enter your name');
        if (!/^[6-9]\d{9}$/.test(f.phone)) throw new Error('Enter a valid 10-digit mobile number');
        if (!/^\S+@\S+\.\S+$/.test(f.email)) throw new Error('Enter a valid email');
        if (f.password.length < 6) throw new Error('Password must be at least 6 characters');
      }
      const u = reg ? await DB.register(f) : await DB.login(f.email, f.password);
      setUser(u); toast('Welcome, ' + u.name.split(' ')[0] + '!'); go(u.role === 'admin' ? '#/admin' : '#/');
    } catch (ex) { setErr(ex.message); }
  }
  return (<form className="card form" onSubmit={submit}><h2>{reg ? 'Create your account' : 'Welcome back'}</h2>
    {err && <div className="err">{err}</div>}
    {reg && <div className="field"><label>Full name</label><input value={f.name} onChange={set('name')} /></div>}
    <div className="field"><label>Email</label><input type="email" value={f.email} onChange={set('email')} /></div>
    {reg && <div className="field"><label>Mobile</label><input value={f.phone} maxLength={10} onChange={set('phone')} /></div>}
    <div className="field"><label>Password</label><input type="password" value={f.password} onChange={set('password')} /></div>
    <button className="btn" style={{ width: '100%' }}>{reg ? 'Sign up' : 'Login'}</button>
    <p className="muted" style={{ marginTop: 14 }}>{reg ? <>Already registered? <a href="#/login"><b>Login</b></a></> : <>New here? <a href="#/register"><b>Create an account</b></a><br />Demo admin: admin@quickbite.com / admin123</>}</p>
  </form>);
}

/* ---------- Admin ---------- */
function Admin() {
  const { user, bump, toast } = useApp();
  const [tab, setTab] = useState('orders');
  const [rid, setRid] = useState('');
  const [it, setIt] = useState({ name: '', price: '', cat: '', desc: '', emoji: '🍽️', veg: true });
  const [nr, setNr] = useState({ name: '', cuisine: '', area: '', emoji: '🍴', eta: 30 });
  useEffect(() => { if (!user || user.role !== 'admin') go('#/login'); }, []);
  useEffect(() => { const t = setInterval(bump, 3000); return () => clearInterval(t); }, []);
  if (!user || user.role !== 'admin') return null;
  const rests = DB.restaurants(); const orders = DB.orders().sort((a, b) => b.createdAt - a.createdAt);
  const cur = rests.find(r => r.id === (rid || (rests[0] && rests[0].id)));
  const revenue = orders.filter(o => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
  return (<div className="container" style={{ paddingTop: 30 }}><h2>Admin dashboard</h2>
    <div className="stats" style={{ marginTop: 14 }}>
      <div className="card stat"><b>{orders.length}</b>Orders</div><div className="card stat"><b>{inr(revenue)}</b>Revenue</div>
      <div className="card stat"><b>{DB.users().filter(u => u.role === 'customer').length}</b>Customers</div><div className="card stat"><b>{rests.length}</b>Restaurants</div></div>
    <div className="tabs">{[['orders', 'Orders'], ['menu', 'Menu management'], ['rest', 'Restaurants'], ['users', 'Customers']].map(([k, l]) => <button key={k} className={'chip' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{l}</button>)}</div>

    {tab === 'orders' && <div className="table-wrap"><table><thead><tr><th>Order</th><th>Restaurant</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>
      {orders.length === 0 && <tr><td colSpan="6" className="muted">No orders yet</td></tr>}
      {orders.map(o => <tr key={o.id}><td><a href={'#/order/' + o.id}><b>#{o.id}</b></a><br /><span className="muted">{fmtTime(o.createdAt)}</span></td><td>{o.rname}</td><td>{o.address.name}</td><td>{inr(o.total)}</td><td>{o.payment}</td>
        <td><select value={o.status} onChange={e => { DB.setStatus(o.id, e.target.value); bump(); toast('Status updated'); }}>{[...DB.STAGES, 'Cancelled'].map(s => <option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div>}

    {tab === 'menu' && cur && <>
      <div className="field" style={{ maxWidth: 320 }}><label>Restaurant</label><select value={cur.id} onChange={e => setRid(e.target.value)}>{rests.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
      <div className="table-wrap"><table><thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Available</th><th></th></tr></thead><tbody>
        {cur.menu.map(i => <tr key={i.id}><td>{i.emoji} {i.name} {i.veg ? '🟢' : '🔴'}</td><td>{i.cat}</td>
          <td><input type="number" style={{ width: 80 }} defaultValue={i.price} onBlur={e => { DB.updateMenuItem(cur.id, i.id, { price: Number(e.target.value) || i.price }); bump(); }} /></td>
          <td><input type="checkbox" checked={i.available} onChange={e => { DB.updateMenuItem(cur.id, i.id, { available: e.target.checked }); bump(); }} /></td>
          <td><button className="btn sm ghost" onClick={() => { DB.deleteMenuItem(cur.id, i.id); bump(); }}>Delete</button></td></tr>)}</tbody></table></div>
      <div className="card" style={{ padding: 18, marginTop: 16, maxWidth: 520 }}><h3>Add dish</h3>
        {[['name', 'Name'], ['price', 'Price (₹)'], ['cat', 'Category'], ['desc', 'Description'], ['emoji', 'Emoji']].map(([k, l]) => <div className="field" key={k}><label>{l}</label><input value={it[k]} onChange={e => setIt({ ...it, [k]: e.target.value })} /></div>)}
        <label><input type="checkbox" checked={it.veg} onChange={e => setIt({ ...it, veg: e.target.checked })} /> Vegetarian</label><br /><br />
        <button className="btn" onClick={() => { if (!it.name.trim() || !(Number(it.price) > 0)) return toast('Enter name and valid price'); DB.addMenuItem(cur.id, { ...it, price: Number(it.price), cat: it.cat || 'Others' }); setIt({ name: '', price: '', cat: '', desc: '', emoji: '🍽️', veg: true }); bump(); toast('Dish added'); }}>Add to menu</button></div></>}

    {tab === 'rest' && <>
      <div className="table-wrap"><table><thead><tr><th>Name</th><th>Cuisine</th><th>Area</th><th>Items</th><th></th></tr></thead><tbody>
        {rests.map(r => <tr key={r.id}><td>{r.emoji} {r.name}</td><td>{r.cuisine}</td><td>{r.area}</td><td>{r.menu.length}</td><td><button className="btn sm ghost" onClick={() => { if (confirm('Delete ' + r.name + '?')) { DB.deleteRestaurant(r.id); bump(); } }}>Delete</button></td></tr>)}</tbody></table></div>
      <div className="card" style={{ padding: 18, marginTop: 16, maxWidth: 520 }}><h3>Add restaurant</h3>
        {[['name', 'Name'], ['cuisine', 'Cuisine'], ['area', 'Area'], ['emoji', 'Emoji'], ['eta', 'Delivery time (mins)']].map(([k, l]) => <div className="field" key={k}><label>{l}</label><input value={nr[k]} onChange={e => setNr({ ...nr, [k]: e.target.value })} /></div>)}
        <button className="btn" onClick={() => { if (!nr.name.trim() || !nr.cuisine.trim()) return toast('Name and cuisine are required'); DB.addRestaurant({ ...nr, eta: Number(nr.eta) || 30 }); setNr({ name: '', cuisine: '', area: '', emoji: '🍴', eta: 30 }); bump(); toast('Restaurant added'); }}>Add restaurant</button></div></>}

    {tab === 'users' && <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th></tr></thead><tbody>
      {DB.users().filter(u => u.role === 'customer').map(u => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.phone}</td><td>{orders.filter(o => o.userId === u.id).length}</td></tr>)}</tbody></table></div>}
    <br /><button className="btn ghost sm" onClick={() => { if (confirm('Reset ALL data (users, orders, menu) to defaults?')) { DB.resetAll(); location.hash = '#/'; location.reload(); } }}>Reset demo data</button>
  </div>);
}

/* ---------- App shell ---------- */
function App() {
  const hash = useHash();
  const [, setVer] = useState(0);
  const [user, setUser] = useState(DB.currentUser());
  const [coupon, setCoupon] = useState(null);
  const [msg, setMsg] = useState('');
  const bump = () => { setUser(DB.currentUser()); setVer(v => v + 1); };
  const toast = m => { setMsg(m); setTimeout(() => setMsg(''), 2200); };
  const cart = DB.getCart();
  const cartCount = Object.values(cart.items).reduce((s, n) => s + n, 0);
  const ctx = {
    user, setUser, bump, toast, cart, cartCount, coupon, setCoupon,
    addItem: (rid, iid) => {
      const c = DB.getCart();
      if (c.rid && c.rid !== rid && !confirm('Your cart has items from another restaurant. Start a new cart?')) return;
      DB.addToCart(rid, iid); setCoupon(null); bump();
    },
    subItem: iid => { const c = DB.getCart(); DB.setQty(iid, (c.items[iid] || 0) - 1); setCoupon(null); bump(); },
    logout: () => { DB.logout(); setUser(null); setCoupon(null); toast('Logged out'); go('#/'); },
    reorder: o => {
      const r = DB.restaurant(o.rid); if (!r) return toast('Restaurant no longer available');
      DB.clearCart(); o.items.forEach(i => { if (r.menu.some(m => m.id === i.id && m.available)) for (let k = 0; k < i.qty; k++) DB.addToCart(o.rid, i.id); });
      bump(); go('#/cart');
    }
  };
  const [, route, arg] = hash.split('/');
  let page;
  switch (route) {
    case 'restaurant': page = <RestaurantPage id={arg} />; break;
    case 'cart': page = <CartPage />; break;
    case 'checkout': page = <Checkout />; break;
    case 'orders': page = <Orders />; break;
    case 'order': page = <OrderDetail id={arg} />; break;
    case 'favorites': page = <Favorites />; break;
    case 'profile': page = <Profile />; break;
    case 'login': page = <AuthForm mode="login" />; break;
    case 'register': page = <AuthForm mode="register" />; break;
    case 'admin': page = <Admin />; break;
    default: page = <Home />;
  }
  return (<Ctx.Provider value={ctx}><Nav />{page}
    <footer><div className="container">QuickBite © 2026 • Mini-project demo • Data stored in your browser's localStorage</div></footer>
    {msg && <div className="toast">{msg}</div>}</Ctx.Provider>);
}

DB.init().then(() => ReactDOM.createRoot(document.getElementById('root')).render(<App />));
