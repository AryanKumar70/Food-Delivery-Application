/* ===========================================================
   DB – tiny "database" layer on top of window.localStorage.
   Collections: users, restaurants, orders, cart, session.
   =========================================================== */
const DB = (() => {
  const K = { users: 'qb_users', rest: 'qb_restaurants', orders: 'qb_orders', cart: 'qb_cart', session: 'qb_session', seeded: 'qb_seeded' };
  const read = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  async function hash(text) {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    return btoa(text);
  }

  /* ---------- seeding ---------- */
  async function init() {
    if (!read(K.seeded, false)) {
      let rest;
      try { rest = await (await fetch('/api/restaurants')).json(); } catch { rest = []; }
      write(K.rest, rest);
      write(K.users, [{ id: 'u_admin', name: 'Administrator', email: 'admin@quickbite.com', phone: '9000000000',
        pass: await hash('admin123'), role: 'admin', addresses: [], favorites: [] }]);
      write(K.orders, []);
      write(K.seeded, true);
    }
  }
  const resetAll = () => { Object.values(K).forEach(k => localStorage.removeItem(k)); };

  /* ---------- users / auth ---------- */
  const users = () => read(K.users, []);
  async function register({ name, email, phone, password }) {
    const list = users();
    email = email.trim().toLowerCase();
    if (list.some(u => u.email === email)) throw new Error('An account with this email already exists');
    const u = { id: uid('u_'), name: name.trim(), email, phone, pass: await hash(password), role: 'customer', addresses: [], favorites: [] };
    list.push(u); write(K.users, list); write(K.session, u.id); return u;
  }
  async function login(email, password) {
    const u = users().find(x => x.email === email.trim().toLowerCase());
    if (!u || u.pass !== (await hash(password))) throw new Error('Invalid email or password');
    write(K.session, u.id); return u;
  }
  const logout = () => localStorage.removeItem(K.session);
  const currentUser = () => users().find(u => u.id === read(K.session, null)) || null;
  function updateUser(id, patch) {
    const list = users().map(u => (u.id === id ? { ...u, ...patch } : u)); write(K.users, list);
  }
  function toggleFavorite(userId, rid) {
    const u = users().find(x => x.id === userId); if (!u) return;
    const fav = u.favorites.includes(rid) ? u.favorites.filter(r => r !== rid) : [...u.favorites, rid];
    updateUser(userId, { favorites: fav });
  }

  /* ---------- restaurants & menu ---------- */
  const restaurants = () => read(K.rest, []);
  const restaurant = id => restaurants().find(r => r.id === id);
  const saveRestaurants = list => write(K.rest, list);
  function addRestaurant(r) { const list = restaurants(); const n = { id: uid('r_'), rating: 4.0, ratingCount: 0, menu: [], color: '#c0392b', ...r }; list.push(n); saveRestaurants(list); return n; }
  function deleteRestaurant(id) { saveRestaurants(restaurants().filter(r => r.id !== id)); }
  function addMenuItem(rid, it) {
    saveRestaurants(restaurants().map(r => (r.id === rid ? { ...r, menu: [...r.menu, { id: uid('i_'), available: true, emoji: '🍽️', ...it }] } : r)));
  }
  function updateMenuItem(rid, iid, patch) {
    saveRestaurants(restaurants().map(r => (r.id === rid ? { ...r, menu: r.menu.map(i => (i.id === iid ? { ...i, ...patch } : i)) } : r)));
  }
  function deleteMenuItem(rid, iid) {
    saveRestaurants(restaurants().map(r => (r.id === rid ? { ...r, menu: r.menu.filter(i => i.id !== iid) } : r)));
  }

  /* ---------- cart ---------- */
  const getCart = () => read(K.cart, { rid: null, items: {} });
  const saveCart = c => write(K.cart, c);
  function addToCart(rid, iid) {
    let c = getCart();
    if (c.rid && c.rid !== rid) c = { rid: null, items: {} };
    c.rid = rid; c.items[iid] = (c.items[iid] || 0) + 1; saveCart(c);
  }
  function setQty(iid, qty) {
    const c = getCart();
    if (qty <= 0) delete c.items[iid]; else c.items[iid] = qty;
    if (!Object.keys(c.items).length) c.rid = null;
    saveCart(c);
  }
  const clearCart = () => saveCart({ rid: null, items: {} });

  /* ---------- orders ---------- */
  // Order progress is simulated from elapsed time unless admin overrides (auto=false).
  const STAGES = ['Placed', 'Preparing', 'Out for Delivery', 'Delivered'];
  const STAGE_SECONDS = [0, 20, 50, 90];
  function advance(o) {
    if (!o.auto || o.status === 'Cancelled' || o.status === 'Delivered') return o;
    const sec = (Date.now() - o.createdAt) / 1000;
    let idx = 0; STAGE_SECONDS.forEach((s, i) => { if (sec >= s) idx = i; });
    if (STAGES[idx] !== o.status) { o.status = STAGES[idx]; o.history.push({ status: o.status, at: Date.now() }); }
    return o;
  }
  function orders() {
    const list = read(K.orders, []); let changed = false;
    list.forEach(o => { const before = o.status; advance(o); if (before !== o.status) changed = true; });
    if (changed) write(K.orders, list);
    return list;
  }
  const ordersOf = userId => orders().filter(o => o.userId === userId).sort((a, b) => b.createdAt - a.createdAt);
  const order = id => orders().find(o => o.id === id);
  function placeOrder(data) {
    const list = read(K.orders, []);
    const o = { id: 'QB' + Date.now().toString().slice(-8), createdAt: Date.now(), status: 'Placed', auto: true,
      history: [{ status: 'Placed', at: Date.now() }], review: null, ...data };
    list.push(o); write(K.orders, list); clearCart(); return o;
  }
  function patchOrder(id, patch) { write(K.orders, read(K.orders, []).map(o => (o.id === id ? { ...o, ...patch } : o))); }
  function setStatus(id, status) {
    const o = read(K.orders, []).find(x => x.id === id); if (!o) return;
    patchOrder(id, { status, auto: false, history: [...o.history, { status, at: Date.now() }] });
  }
  function cancelOrder(id) {
    const o = order(id);
    if (!o || !['Placed', 'Preparing'].includes(o.status)) throw new Error('This order can no longer be cancelled');
    setStatus(id, 'Cancelled');
  }
  function reviewOrder(id, rating, comment) {
    const o = order(id); if (!o || o.review) return;
    patchOrder(id, { review: { rating, comment, at: Date.now() } });
    saveRestaurants(restaurants().map(r => r.id === o.rid
      ? { ...r, rating: Math.round(((r.rating * r.ratingCount + rating) / (r.ratingCount + 1)) * 10) / 10, ratingCount: r.ratingCount + 1 } : r));
  }

  return { init, resetAll, users, register, login, logout, currentUser, updateUser, toggleFavorite,
    restaurants, restaurant, addRestaurant, deleteRestaurant, addMenuItem, updateMenuItem, deleteMenuItem,
    getCart, addToCart, setQty, clearCart, STAGES, orders, ordersOf, order, placeOrder, setStatus, cancelOrder, reviewOrder };
})();
