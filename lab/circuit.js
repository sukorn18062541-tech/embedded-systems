/* อุปกรณ์และตัวจำลองวงจร: รวมจุดที่ต่อถึงกันเป็นโหนด แล้วแก้สมการแรงดันโหนด (nodal analysis)
   หน่วยตำแหน่งเป็นมิลลิเมตร แกน x ขวา, y ขึ้น, z เข้าหาผู้ใช้ */
(() => {
const G = 2.54, BBTOP = 8.9;
const ROWS = {a: 13.97, b: 11.43, c: 8.89, d: 6.35, e: 3.81, f: -3.81, g: -6.35, h: -8.89, i: -11.43, j: -13.97};
const RAILS = {'T-': -24.9, 'T+': -22.36, 'B-': 22.36, 'B+': 24.9};
const LEFT = 'EN VP VN D34 D35 D32 D33 D25 D26 D27 D14 D12 D13 GND VIN'.split(' '), RIGHT = 'D23 D22 TX0 RX0 D21 D19 D18 D5 TX2 RX2 D4 D2 D15 GND2 3V3'.split(' ');
const GPIO = {VP: 36, VN: 39, TX0: 1, RX0: 3, TX2: 17, RX2: 16}; for (const n of [...LEFT, ...RIGHT]) if (/^D\d/.test(n)) GPIO[n] = +n.slice(1);
const PINOF = Object.fromEntries(Object.entries(GPIO).map(([n, g]) => [g, n]));
const pin = (n, x, y, z, lab, o) => ({n, p: [x, y, z], lab: lab || n, ...o});
const row4 = (names, y, z, labs) => names.map((n, i) => pin(n, (i - 1.5) * G, y, z, labs?.[i]));

const bbPins = () => { const L = []; for (let c = 1; c <= 63; c++) for (const r in ROWS) L.push(pin(r + c, (c - 32) * G, BBTOP, ROWS[r], r + c, {net: (ROWS[r] > 0 ? 'L' : 'U') + c})); for (const r in RAILS) for (let i = 0; i < 50; i++) L.push(pin(r + (i + 1), (Math.floor(i / 5) * 6 + i % 5 - 29) * G, BBTOP, RAILS[r], `ราง ${r[1] === '+' ? '+' : '−'} ${r[0] === 'T' ? 'บน' : 'ล่าง'}`, {net: r})); return L; };

/* plug: เสียบเบรดบอร์ดได้, lift: ความสูงของฐานโมเดลเมื่อเสียบแล้ว, box: ขนาดสำหรับเลือก [w,d,h] */
const PARTS = {
  esp32: {name: 'บอร์ด ESP32', model: 'esp32-devkit', box: [28.5, 52, 14], plug: 1, lift: 2.9, one: 1, desc: 'ไมโครคอนโทรลเลอร์ DevKit V1 แบบ 30 ขา', pins: [...LEFT.map((n, i) => pin(n, -12.7, 11.4, -17.78 + G * i)), ...RIGHT.map((n, i) => pin(n, 12.7, 11.4, -17.78 + G * i, n === 'GND2' ? 'GND' : n))], join: [['GND', 'GND2']]},
  bb: {name: 'เบรดบอร์ด', model: 'breadboard', box: [165, 55, 9], desc: 'แถวแนวตั้ง 5 รูต่อถึงกัน รางบวกและลบต่อถึงกันตามยาว', pins: bbPins()},
  led: {name: 'LED', model: 'led', box: [8, 8, 28], plug: 1, lift: -5.5, desc: 'ขายาวคือขั้วบวก ต้องมีตัวต้านทานอนุกรม', props: {color: 'red'}, pins: [pin('K', -1.27, 9, 0, 'ขาสั้น (−)'), pin('A', 1.27, 9, 0, 'ขายาว (+)')]},
  res: {name: 'ตัวต้านทาน', model: 'resistor', box: [14, 6, 11], plug: 1, lift: 3.4, desc: 'จำกัดกระแสหรือแบ่งแรงดัน ต่อสลับขาได้', props: {r: 220}, sym: 1, pins: [pin('1', -5.08, 5, 0, 'ขา 1'), pin('2', 5.08, 5, 0, 'ขา 2')]},
  btn: {name: 'ปุ่มกด', model: 'push-button', box: [13, 13, 12], plug: 1, lift: 5.7, desc: 'ขา 1 กับขา 2 ต่อกันเมื่อกด', sym: 1, pins: [pin('1a', -6.35, 4, -2.54, 'ขา 1'), pin('1b', 6.35, 4, -2.54, 'ขา 1'), pin('2a', -6.35, 4, 2.54, 'ขา 2'), pin('2b', 6.35, 4, 2.54, 'ขา 2')], join: [['1a', '1b'], ['2a', '2b']]},
  pot: {name: 'โวลุ่ม 10k', model: 'potentiometer', box: [18, 24, 26], desc: 'หมุนแกนเพื่อปรับแรงดันที่ขากลาง', props: {v: 50}, sym: 1, pins: [pin('1', -5, 9.2, 12, 'ขาริมซ้าย'), pin('W', 0, 9.2, 12, 'ขากลาง'), pin('3', 5, 9.2, 12, 'ขาริมขวา')]},
  buz: {name: 'บัซเซอร์พาสซีฟ', model: 'buzzer', box: [13, 13, 17], plug: 1, lift: 2.1, desc: 'ต้องส่งสัญญาณความถี่ด้วย tone() จึงมีเสียง', pins: [pin('+', -3.81, 5, 0, 'ขา +'), pin('-', 3.81, 5, 0, 'ขา −')]},
  ldr: {name: 'LDR', model: 'ldr', box: [7, 7, 30], plug: 1, lift: -11, desc: 'ความต้านทานลดลงเมื่อแสงมากขึ้น', props: {v: 60}, sym: 1, pins: [pin('1', -1.27, 15, 0, 'ขา 1'), pin('2', 1.27, 15, 0, 'ขา 2')]},
  dht: {name: 'DHT22', model: 'dht22', box: [16, 9, 33], plug: 1, lift: 1.5, desc: 'วัดอุณหภูมิและความชื้น', props: {t: 28.5, h: 64}, pins: row4(['VCC', 'DATA', 'NC', 'GND'], 5, -.4)},
  sr04: {name: 'HC-SR04', model: 'hc-sr04', box: [45, 16, 29], plug: 1, lift: 2.7, desc: 'วัดระยะด้วยเสียง ใช้ไฟ 5 V', props: {cm: 25}, pins: row4(['VCC', 'TRIG', 'ECHO', 'GND'], 7.4, -6.7)},
  oled: {name: 'จอ OLED', model: 'oled-ssd1306', flat: [5.7, 13.9], box: [28, 28, 12], plug: 1, lift: 2.9, desc: 'จอ 128x64 I2C แอดเดรส 0x3C', pins: row4(['GND', 'VCC', 'SCL', 'SDA'], 10.7, -12.3)},
  lcd: {name: 'จอ LCD 16x2', model: 'lcd1602-i2c', flat: [10.8, 18], box: [80, 36, 22], desc: 'จอ I2C แอดเดรส 0x27 ใช้ไฟ 5 V', pins: ['GND', 'VCC', 'SDA', 'SCL'].map((n, i) => pin(n, -58, 2.4, (i - 1.5) * G))},
  servo: {name: 'เซอร์โว SG90', model: 'servo-sg90', box: [36, 30, 31], desc: 'หมุน 0 ถึง 180 องศา ใช้ไฟ 5 V', pins: [pin('SIG', 13.4, 1.6, 12.94, 'สัญญาณ (ส้ม)'), pin('VCC', 13.4, 1.6, 10.4, 'ไฟ 5 V (แดง)'), pin('GND', 13.4, 1.6, 7.86, 'GND (น้ำตาล)')]},
  relay: {name: 'รีเลย์ 5 V', model: 'relay-module', box: [50, 26, 19], desc: 'สวิตช์ไฟฟ้า ทำงานเมื่อขา S เป็น LOW', pins: [pin('S', -22.6, 11.6, -2.54), pin('+', -22.6, 11.6, 0), pin('-', -22.6, 11.6, 2.54, '−'), pin('NO', 23.2, 6.5, -5.08), pin('COM', 23.2, 6.5, 0), pin('NC', 23.2, 6.5, 5.08)]},
  l298: {name: 'ไดรเวอร์ L298N', model: 'l298n', box: [43, 43, 28], desc: 'ขับมอเตอร์ 2 ตัว ต่อสายที่ ENA แล้วจัมเปอร์จะถูกถอดให้', pins: [pin('OUT1', -21.2, 6.9, -4.54), pin('OUT2', -21.2, 6.9, .54), pin('OUT4', 21.2, 6.9, -4.54), pin('OUT3', 21.2, 6.9, .54), pin('12V', -13.28, 6.9, 21), pin('GND', -8.2, 6.9, 21), pin('5V', -3.12, 6.9, 21), ...['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'].map((n, i) => pin(n, 8.2 + (i - 2.5) * G, 11.8, 19.6))]},
  motor: {name: 'มอเตอร์ DC', model: 'dc-motor', box: [104, 24, 36], desc: 'มอเตอร์เกียร์ ต้องใช้ไดรเวอร์ ห้ามต่อกับขา GPIO', pins: [pin('A', 52, 1, -2.4, 'สายแดง'), pin('B', 52, 1, 2.4, 'สายดำ')]},
  batt: {name: 'ถ่าน 4 ก้อน 6 V', model: 'battery-4aa', box: [108, 58, 17], desc: 'แหล่งจ่ายแยกสำหรับเซอร์โวและมอเตอร์', pins: [pin('+', 54.2, .9, -5, 'สายแดง (+)'), pin('-', 54.2, .9, 5, 'สายดำ (−)')]},
};
for (const t in PARTS) { const D = PARTS[t]; D.t = t; D.pi = new Map(D.pins.map(p => [p.n, p])); }
const LEDC = {red: ['แดง', '#ff2a1c', 1.8], yellow: ['เหลือง', '#ffc21a', 2.0], green: ['เขียว', '#25e05a', 2.1], blue: ['น้ำเงิน', '#3a7bff', 2.9], white: ['ขาว', '#f4f7ff', 2.9]};

/* ตำแหน่งจริงของขาบนโต๊ะ */
const turn = (x, z, r) => r === 0 ? [x, z] : r === 1 ? [z, -x] : r === 2 ? [-x, -z] : [-z, x];      // หมุนทวนเข็มทีละ 90 องศา
const pinPos = (pt, n) => { const q = PARTS[pt.t].pi.get(n); if (!q) return null; const [x, z] = turn(q.p[0], q.p[2], pt.rot || 0); return [pt.x + x, q.p[1] + (pt.on ? PARTS[pt.t].lift : 0), pt.z + z]; };
/* หารูบนเบรดบอร์ดที่ขาทุกขาลงพอดี */
function snap(pt, boards, tol = 4) {
  const D = PARTS[pt.t]; if (!D.plug) return null;
  for (const b of boards) {
    const loc = D.pins.map(q => { const [x, z] = turn(q.p[0], q.p[2], pt.rot || 0); return turn(pt.x + x - b.x, pt.z + z - b.z, (4 - (b.rot || 0)) % 4); });
    if (loc.some(([x, z]) => Math.abs(x) > 84 || Math.abs(z) > 29)) continue; let best = null;
    const H = bbIndex(); const [x0, z0] = loc[0];
    for (const h of H.list) { const dx = h.p[0] - x0, dz = h.p[2] - z0; const d = Math.hypot(dx, dz); if (d > tol || (best && d >= best.d)) continue; const hs = loc.map(([x, z]) => H.at(x + dx, z + dz)); if (hs.every(Boolean) && new Set(hs.map(h => h.n)).size === hs.length) best = {d, dx, dz, hs}; }
    if (best) { const [wx, wz] = turn(best.dx, best.dz, b.rot || 0); return {on: b.id, x: pt.x + wx, z: pt.z + wz, holes: Object.fromEntries(D.pins.map((q, i) => [q.n, best.hs[i].n]))}; }
  }
  return null;
}
let BI; const bbIndex = () => { if (BI) return BI; const list = PARTS.bb.pins, m = new Map(); for (const h of list) m.set(Math.round(h.p[0] / G * 2) + ',' + Math.round(h.p[2] * 2), h); return BI = {list, at: (x, z) => { const kx = Math.round(x / G * 2); for (let a = -2; a <= 2; a++) { const h = m.get(kx + ',' + (Math.round(z * 2) + a)); if (h && Math.abs(h.p[0] - x) < .8 && Math.abs(h.p[2] - z) < .8) return h; } }}; };

/* ---------- วงจร ---------- */
class Circuit {
  constructor() { this.parts = []; this.wires = []; this.gpio = {}; this.warn = () => {}; this.powered = true; this.st = {}; this.topo = true; this.dirty = true; this.V = []; this.t = 0; for (let g = 0; g < 40; g++) this.gpio[g] = {m: 'in', v: 0, duty: 0}; }
  resetPins() { for (const g in this.gpio) this.gpio[g] = {m: 'in', v: 0, duty: 0}; this.dirty = true; }
  set(parts, wires) { this.parts = parts; this.wires = wires; this.topo = this.dirty = true; }
  state(id) { return this.st[id] ||= {}; }
  build() {
    this.topo = false; const par = new Map(), find = k => { let r = k; while (par.get(r) !== r) { if (!par.has(r)) { par.set(r, r); break; } r = par.get(r); } while (par.get(k) !== r) { const n = par.get(k); par.set(k, r); k = n; } return r; }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) par.set(a, b); };
    const by = this.by = new Map(this.parts.map(p => [p.id, p]));
    const key = ref => { const i = ref.indexOf('.'), id = ref.slice(0, i), n = ref.slice(i + 1), p = by.get(id); if (!p) return null; const q = PARTS[p.t].pi.get(n); return q ? (q.net ? `${id}#${q.net}` : ref) : null; };
    this.wired = new Set();
    for (const w of this.wires) { const a = key(w.a), b = key(w.b); if (a && b) { join(a, b); this.wired.add(w.a).add(w.b); } }
    for (const p of this.parts) { for (const [a, b] of PARTS[p.t].join || []) join(`${p.id}.${a}`, `${p.id}.${b}`); if (p.on && p.holes && by.has(p.on)) for (const n in p.holes) { join(`${p.id}.${n}`, key(`${p.on}.${p.holes[n]}`)); this.wired.add(`${p.id}.${n}`); } }
    const esp = this.esp = this.parts.find(p => p.t === 'esp32'); const gnd = esp ? find(esp.id + '.GND') : null; const ids = new Map(); let n = 0;
    this.node = ref => { const k = key(ref); if (!k) return undefined; const r = find(k); if (r === gnd) return -1; if (!ids.has(r)) ids.set(r, n++); return ids.get(r); };
    this.pn = new Map(); for (const p of this.parts) if (p.t !== 'bb') { const m = {}; for (const q of PARTS[p.t].pins) m[q.n] = this.node(`${p.id}.${q.n}`); this.pn.set(p.id, m); }
    this.pinsAt = new Map(); for (const p of this.parts) if (p.t !== 'bb') for (const [k, v] of Object.entries(this.pn.get(p.id))) { if (!this.pinsAt.has(v)) this.pinsAt.set(v, []); this.pinsAt.get(v).push([p, k]); }
    this._gn = {}; if (esp) for (const g in PINOF) this._gn[g] = this.pn.get(esp.id)[PINOF[g]];
    this.extra = n; this.n = n; this.dirty = true;
  }
  get gn() { if (this.topo) this.build(); return this._gn; }
  N(p, k) { if (this.topo) this.build(); return this.pn.get(p.id)[k]; }
  v(n) { return n === -1 ? 0 : n == null ? 0 : this.V[n] ?? 0; }
  vp(p, k) { return this.v(this.N(p, k)); }
  /* องค์ประกอบ ณ เฟส PWM หนึ่ง: hi(g) บอกว่าขานั้น HIGH หรือไม่ */
  elems(hi, over) {
    const R = [], D = []; const r = (a, b, ohm, src = 0, id, k) => R.push({a, b, g: 1 / ohm, s: src, id, k});
    const esp = this.esp; if (esp && this.powered) {
      r(this.N(esp, '3V3'), -1, .3, 3.3, esp.id, '3V3'); r(this.N(esp, 'VIN'), -1, .2, 5, esp.id, 'VIN'); r(this.N(esp, 'EN'), -1, 1e4, 3.3);
      for (const g in PINOF) { const s = this.gpio[g], n = this.gn[g]; if (s.m === 'out' || s.m === 'pwm') r(n, -1, 25, hi(g) ? 3.3 : 0, esp.id, +g); else if (s.m === 'dac') r(n, -1, 200, s.v / 255 * 3.3, esp.id, +g); else { if (s.m === 'od' && !s.v) r(n, -1, 25, 0, esp.id, +g); if (s.m === 'pu') r(n, -1, 45e3, 3.3); if (s.m === 'pd') r(n, -1, 45e3, 0); } D.push({a: n, b: -1, vf: 3.65, rd: 60, id: esp.id, k: 'clamp' + g}); }
    }
    for (const p of this.parts) {
      const N = this.pn.get(p.id), s = this.state(p.id), o = over && over[p.id];
      switch (p.t) {
        case 'res': r(N[1], N[2], p.props.r); break;
        case 'led': if (!s.burnt) D.push({a: N.A, b: N.K, vf: LEDC[p.props.color][2], rd: 12, id: p.id, k: 'led'}); break;
        case 'btn': r(N['1a'], N['2a'], s.down ? .05 : 1e9); break;
        case 'pot': { const f = p.props.v / 100; r(N[1], N.W, 5 + 1e4 * f); r(N.W, N[3], 5 + 1e4 * (1 - f)); break; }
        case 'ldr': r(N[1], N[2], ldrOhm(p.props.v)); break;
        case 'buz': r(N['+'], N['-'], 150, 0, p.id, 'i'); break;
        case 'dht': r(N.VCC, N.GND, 3300); r(N.DATA, N.VCC, 1e5); break;
        case 'sr04': r(N.VCC, N.GND, 400); if (s.on) r(N.ECHO, N.GND, 100, o?.echo ? this.vp(p, 'VCC') - this.vp(p, 'GND') : 0); break;
        case 'oled': r(N.VCC, N.GND, 250); r(N.SDA, N.VCC, 4700); r(N.SCL, N.VCC, 4700); break;
        case 'lcd': r(N.VCC, N.GND, 180); r(N.SDA, N.VCC, 1e4); r(N.SCL, N.VCC, 1e4); break;
        case 'servo': r(N.VCC, N.GND, 90, 0, p.id, 'i'); r(N.SIG, N.GND, 1e5); break;
        case 'relay': r(N['+'], N['-'], s.coil ? 70 : 2000); D.push({a: N['+'], b: N.S, vf: 1.4, rd: 1000, id: p.id, k: 'opto'}); r(N.COM, s.coil ? N.NO : N.NC, .05); break;
        case 'motor': r(N.A, N.B, 12, 0, p.id, 'm'); break;
        case 'batt': r(N['+'], N['-'], .5, 6, p.id, 'b'); break;
        case 'l298': { r(N['12V'], N.GND, 1000); if (s.vs > 3) r(N['5V'], N.GND, 1, Math.min(5, s.vs - 1.2)); for (const k of ['IN1', 'IN2', 'IN3', 'IN4', 'ENA', 'ENB']) r(N[k], N.GND, 5e4); const w = s.vs > 3 ? s.vs : 0;
          for (const [en, a, b, oa, ob] of [['ENA', 'IN1', 'IN2', 'OUT1', 'OUT2'], ['ENB', 'IN3', 'IN4', 'OUT3', 'OUT4']]) if (w && s[en]) { r(N[oa], N.GND, 1.5, s[a] ? w - 1.2 : .3); r(N[ob], N.GND, 1.5, s[b] ? w - 1.2 : .3); } break; }
      }
    }
    return {R, D};
  }
  lin(E) { // แก้สมการโหนด โดยไดโอดเป็นแบบแยกช่วง
    const n = this.n, on = E.D.map(d => d.on = this.dOn?.get(d.id + d.k) || 0); let V = [];
    for (let it = 0; it < 24; it++) {
      const A = Array.from({length: n}, () => new Float64Array(n + 1)); for (let i = 0; i < n; i++) A[i][i] = 1e-9;
      const st = (a, b, g, s) => { if (a >= 0) { A[a][a] += g; A[a][n] += g * s; if (b >= 0) A[a][b] -= g; } if (b >= 0) { A[b][b] += g; A[b][n] -= g * s; if (a >= 0) A[b][a] -= g; } };
      for (const e of E.R) if (e.a !== e.b) st(e.a, e.b, e.g, e.s); E.D.forEach((d, i) => { if (d.a !== d.b) st(d.a, d.b, on[i] ? 1 / d.rd : 1e-9, on[i] ? d.vf : 0); });
      if (!it) this.diag = A.map((r, i) => r[i]);
      for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (p !== c) [A[c], A[p]] = [A[p], A[c]]; const pv = A[c][c]; for (let r = c + 1; r < n; r++) { const f = A[r][c] / pv; if (f) for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } }
      V = new Array(n).fill(0); for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let k = r + 1; k < n; k++) s -= A[r][k] * V[k]; V[r] = s / A[r][r]; }
      const v = k => k < 0 ? 0 : V[k]; let ch = -1; for (let i = 0; i < on.length; i++) { const d = E.D[i], x = v(d.a) - v(d.b); if (on[i] ? x < d.vf - 1e-6 : x > d.vf + 1e-6) { on[i] ^= 1; ch = i; if (it > 8) break; } } if (ch < 0) break;
    }
    this.dOn = new Map(E.D.map((d, i) => [d.id + d.k, on[i]])); const v = k => k < 0 ? 0 : V[k]; const cur = new Map();
    for (const e of E.R) if (e.id) cur.set(e.id + '|' + e.k, (e.s - (v(e.a) - v(e.b))) * e.g); E.D.forEach((d, i) => cur.set(d.id + '|' + d.k, on[i] ? (v(d.a) - v(d.b) - d.vf) / d.rd : 0));
    return {V, cur};
  }
  logic() { // สถานะของโมดูลที่ขึ้นกับแรงดัน คืน true ถ้ามีการเปลี่ยน
    let ch = false; const put = (s, k, v) => { if (s[k] !== v) { s[k] = v; ch = true; } };
    for (const p of this.parts) { const s = this.state(p.id), d = (a, b) => this.vp(p, a) - this.vp(p, b);
      if (p.t === 'relay') { const i = this.cur?.get(p.id + '|opto') || 0; put(s, 'pw', +(d('+', '-') > 3.8)); put(s, 'coil', +(s.pw && i > .0012)); }
      if (p.t === 'l298') { put(s, 'vs', Math.round(d('12V', 'GND') * 20) / 20); for (const k of ['IN1', 'IN2', 'IN3', 'IN4']) put(s, k, +(d(k, 'GND') > 1.5)); for (const k of ['ENA', 'ENB']) put(s, k, this.wired.has(`${p.id}.${k}`) ? +(d(k, 'GND') > 1.5) : 1); }
      if (p.t === 'sr04') put(s, 'on', +(d('VCC', 'GND') > 4.2)); if (p.t === 'oled' || p.t === 'dht') put(s, 'on', +(d('VCC', 'GND') > 2.9 && d('VCC', 'GND') < 5.6)); if (p.t === 'lcd') put(s, 'on', +(d('VCC', 'GND') > 4)); if (p.t === 'servo') put(s, 'on', +(d('VCC', 'GND') > 4)); }
    return ch;
  }
  phase(hi, over) { let r; for (let k = 0; k < 6; k++) { r = this.lin(this.elems(hi, over)); this.V = r.V; this.cur = r.cur; if (!this.logic()) break; } return r; }
  solve() {
    if (this.topo) this.build(); if (!this.dirty) return; this.dirty = false;
    const pw = Object.entries(this.gpio).filter(([g, s]) => s.m === 'pwm' && s.duty > 0 && s.duty < 1); const cuts = [...new Set([0, ...pw.map(([, s]) => s.duty), 1])].sort((a, b) => a - b);
    const avg = new Map(), Va = new Array(this.n).fill(0), pk = new Map();
    for (let i = 0; i < cuts.length - 1; i++) { const w = cuts[i + 1] - cuts[i], m = (cuts[i] + cuts[i + 1]) / 2, r = this.phase(g => { const s = this.gpio[g]; return s.m === 'pwm' ? m < s.duty : s.v; }); r.V.forEach((v, k) => Va[k] += v * w); for (const [k, c] of r.cur) { avg.set(k, (avg.get(k) || 0) + c * w); if (Math.abs(c) > Math.abs(pk.get(k) || 0)) pk.set(k, c); } }
    this.V = Va; this.avg = avg; this.check(pk);
  }
  check(pk) {
    const e = this.esp; const I = (id, k) => pk.get(id + '|' + k) || 0;
    if (e) { if (I(e.id, '3V3') > .6) this.warn('short', 'ไฟลัดวงจรที่ขา 3V3: ขาไฟต่อถึง GND โดยตรง ถอดสายก่อนเปิดใหม่', e.id, 'trip'); if (I(e.id, 'VIN') > 1.2) this.warn('short', 'ไฟลัดวงจรที่ขา VIN (5 V): ขาไฟต่อถึง GND โดยตรง ถอดสายก่อนเปิดใหม่', e.id, 'trip');
      for (const g in PINOF) { const i = Math.abs(I(e.id, +g)); if (i > .04) this.warn('gpio' + g, `ขา ${PINOF[g]} จ่ายกระแส ${Math.round(i * 1000)} mA เกิน 40 mA ของจริงขานี้อาจเสียได้`, e.id); if (I(e.id, 'clamp' + g) > .002) this.warn('ov' + g, `ขา ${PINOF[g]} ได้รับไฟเกิน 3.3 V ต้องใช้วงจรแบ่งแรงดัน`, e.id); } }
    for (const p of this.parts) { const s = this.state(p.id);
      if (p.t === 'led' && !s.burnt) { const i = I(p.id, 'led'); if (i > .06) { s.burnt = 1; this.dirty = this.topo = true; this.warn('burn' + p.id, `LED ขาดแล้ว กระแส ${Math.round(i * 1000)} mA มากเกินไป ต้องต่อตัวต้านทานอนุกรม คลิกที่ LED เพื่อเปลี่ยนดวงใหม่`, p.id); } else if (i > .022) this.warn('led' + p.id, `LED ได้กระแส ${Math.round(i * 1000)} mA ควรต่อตัวต้านทาน 220 Ω อนุกรม`, p.id); }
      if (p.t === 'batt' && I(p.id, 'b') > 4) this.warn('bshort', 'ขั้วถ่านลัดวงจร ถอดสายออกทันที', p.id);
      if ((p.t === 'oled' || p.t === 'dht') && this.vp(p, 'VCC') - this.vp(p, 'GND') < -1) this.warn('rev' + p.id, `${PARTS[p.t].name} ต่อขั้วไฟกลับ`, p.id);
    }
  }
  floating(g) { const n = this.gn[g]; if (n == null || n < 0) return false; this.solve(); return (this.diag?.[n] ?? 0) < 1e-7; }
  same(a, b) { if (this.topo) this.build(); return a != null && a === b; }
  gpiosOn(n) { return Object.keys(this.gn).filter(g => this.gn[g] === n).map(Number); }
  find(t, pinName, g) { this.solve(); const n = this.gn[g]; return this.parts.filter(p => p.t === t && this.N(p, pinName) === n); }
  /* ECHO ผ่านวงจรแบ่งแรงดัน: ลองยก ECHO แล้วดูว่าขาอ่านได้ HIGH หรือไม่ */
  echoTo(g) { this.solve(); for (const p of this.parts) if (p.t === 'sr04' && this.state(p.id).on) { const V = this.V, cur = this.cur, n = this.gn[g]; if (n == null) return null; const r = this.lin(this.elems(k => this.gpio[k].v, {[p.id]: {echo: 1}})); this.V = V; this.cur = cur; const v = n < 0 ? 0 : r.V[n]; if (r.cur.get(this.esp.id + '|clamp' + g) > .002) this.warn('ov' + g, `ขา ${PINOF[g]} ได้รับไฟเกิน 3.3 V จาก ECHO ต้องใช้วงจรแบ่งแรงดัน เช่น 1 kΩ กับ 2 kΩ`, this.esp.id); if (v > 2.4) return p; } return null; }
  probe(ref) { this.solve(); const n = this.node(ref); return n === undefined ? null : {n, v: this.v(n), float: n >= 0 && (this.diag?.[n] ?? 0) < 1e-7}; }
}
const ldrOhm = lx => 100 * 10 ** (4 * (1 - lx / 100));          // สว่างสุด ~100 Ω มืดสุด ~1 MΩ
globalThis.LAB = {PARTS, LEDC, GPIO, PINOF, Circuit, snap, pinPos, turn, ldrOhm, BBTOP, ROWS, RAILS};
})();
