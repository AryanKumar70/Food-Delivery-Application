// QuickBite back-end: zero dependencies (only Node built-ins). Run: node server/server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { restaurants, coupons } = require('./data');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, '..', 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.jsx': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
const readBody = req => new Promise(ok => { let b = ''; req.on('data', c => (b += c)); req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch { ok({}); } }); });

async function api(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') return send(res, 200, { status: 'ok', time: new Date().toISOString() });
  if (req.method === 'GET' && url.pathname === '/api/restaurants') return send(res, 200, restaurants);
  if (req.method === 'GET' && url.pathname === '/api/coupons') {
    return send(res, 200, Object.entries(coupons).map(([code, c]) => ({ code, desc: c.desc })));
  }
  if (req.method === 'POST' && url.pathname === '/api/coupons/validate') {
    const { code = '', subtotal = 0 } = await readBody(req);
    const c = coupons[String(code).trim().toUpperCase()];
    if (!c) return send(res, 404, { valid: false, message: 'Invalid coupon code' });
    if (subtotal < c.min) return send(res, 400, { valid: false, message: `Add items worth ₹${c.min - subtotal} more to use this coupon` });
    let discount = 0;
    if (c.type === 'percent') discount = Math.min(Math.round((subtotal * c.value) / 100), c.max);
    if (c.type === 'flat') discount = c.value;
    return send(res, 200, { valid: true, code: String(code).trim().toUpperCase(), discount, freeDelivery: c.type === 'freedelivery', message: c.desc });
  }
  return send(res, 404, { error: 'Not found' });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/')) return api(req, res, url);
  const file = path.normalize(path.join(PUBLIC, url.pathname === '/' ? 'index.html' : url.pathname));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`\n  QuickBite is running -> http://localhost:${PORT}\n  Admin login: admin@quickbite.com / admin123\n`));
