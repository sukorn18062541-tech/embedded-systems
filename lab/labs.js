/* ใบงาน: วางอุปกรณ์ให้ แล้วผู้เรียนต่อสายเอง ตรวจจากโหนดไฟฟ้า ไม่ใช่ตำแหน่งสาย
   parts: [id, ชนิด, รูของขาแรก หรือ [x,z] บนโต๊ะ, หมุน(ทีละ 90 องศา), ค่า]
   wires: [ขา, ขา] ใช้ B+ B- T+ T- แทนราง */
(() => {
const {PARTS, Circuit, snap, turn} = LAB;
const led = (n, col, color) => [[`R${n}`, 'res', `c${col}`, 0, {r: 220}], [`LED${n}`, 'led', `e${col + 3}`, 0, {color}]];
const ledW = (n, g) => [[`esp.${g}`, `R${n}.1`], [`LED${n}.K`, 'B-']];
const dht = [['DHT', 'dht', 'e8', 0]], dhtW = g => [['DHT.VCC', 'B+'], [`esp.${g}`, 'DHT.DATA'], ['DHT.GND', 'B-']];
const ldr = c => [['LDR', 'ldr', `e${c}`, 0, {v: 60}], ['R9', 'res', `c${c + 1}`, 0, {r: 10000}]], ldrW = [['LDR.1', 'B+'], ['esp.D35', 'LDR.2'], ['R9.2', 'B-']];
const G = ['esp.GND', 'B-'], P3 = ['esp.3V3', 'B+'];
const NEW = `// เขียนโปรแกรมของคุณที่นี่
void setup() {
  Serial.begin(115200);
  Serial.println("พร้อมทำงาน");
}

void loop() {

}
`;
const LABS = [
  {id: 'free', w: 0, t: 'โต๊ะว่าง', d: 'หยิบอุปกรณ์จากถาดมาต่อเองได้ทุกแบบ', code: NEW, parts: [], wires: []},
  {id: 'blink', w: 2, t: 'ไฟกะพริบบนบอร์ด', d: 'ยังไม่ต้องต่อสาย กดรันแล้วดู LED สีน้ำเงินบนบอร์ดและ Serial Monitor', parts: [], wires: []},
  {id: 'cbasic', w: 3, t: 'วิเคราะห์ข้อมูลอุณหภูมิ', d: 'ไม่ต้องต่อสาย ฝึกอาร์เรย์ ลูป และฟังก์ชัน แล้วดูผลใน Serial Monitor', parts: [], wires: []},
  {id: 'traffic', w: 4, t: 'ไฟจราจรจำลอง', d: 'ต่อ LED สามดวงผ่านตัวต้านทาน 220 Ω และบัซเซอร์', parts: [...led(1, 8, 'red'), ...led(2, 18, 'yellow'), ...led(3, 28, 'green'), ['BUZ', 'buz', 'c42', 0]], wires: [G, ...ledW(1, 'D25'), ...ledW(2, 'D26'), ...ledW(3, 'D27'), ['esp.D13', 'BUZ.+'], ['BUZ.-', 'B-']]},
  {id: 'button', w: 5, t: 'ปุ่มกดเปิดปิดไฟ', d: 'กดหนึ่งครั้งเปิด กดอีกครั้งปิด', parts: [...led(1, 10, 'red'), ['SW1', 'btn', 'd30', 1]], wires: [G, ...ledW(1, 'D25'), ['esp.D32', 'SW1.1a'], ['SW1.2a', 'B-']]},
  {id: 'dimmer', w: 6, t: 'หรี่ไฟด้วยโวลุ่ม', d: 'หมุนโวลุ่มแล้วความสว่างของ LED เปลี่ยนตาม', parts: [...led(1, 10, 'yellow'), ['VR', 'pot', [35, 52], 2]], wires: [G, P3, ...ledW(1, 'D25'), ['VR.1', 'B-'], ['esp.D34', 'VR.W'], ['VR.3', 'B+']]},
  {id: 'sensors', w: 7, t: 'เซนเซอร์สามตัว', d: 'อ่านอุณหภูมิ แสง และระยะทาง ขา ECHO ต้องผ่านวงจรแบ่งแรงดัน', parts: [...dht, ...ldr(20), ['R1', 'res', 'c34', 0, {r: 1000}], ['R2', 'res', 'd38', 0, {r: 2000}], ['US', 'sr04', [20, -66], 0]], wires: [G, P3, ...dhtW('D4'), ...ldrW, ['esp.VIN', 'US.VCC'], ['esp.D18', 'US.TRIG'], ['US.ECHO', 'R1.1'], ['esp.D19', 'R1.2'], ['R2.2', 'B-'], ['US.GND', 'T-'], ['T-', 'B-']]},
  {id: 'oled', w: 9, t: 'โวลต์มิเตอร์บน OLED', d: 'อ่านแรงดันจากโวลุ่มแล้ววาดบนจอ I2C', parts: [['OLED', 'oled', [-30, 58], 0], ['VR', 'pot', [40, 54], 2]], wires: [G, P3, ['OLED.GND', 'B-'], ['OLED.VCC', 'B+'], ['esp.D22', 'OLED.SCL'], ['esp.D21', 'OLED.SDA'], ['VR.1', 'B-'], ['esp.D34', 'VR.W'], ['VR.3', 'B+']]},
  {id: 'lcd', w: 9, t: 'จอ LCD 16x2', d: 'จอ LCD แบบ I2C ใช้ไฟ 5 V จากขา VIN', parts: [['LCD', 'lcd', [30, 62], 0]], wires: [['esp.GND', 'LCD.GND'], ['esp.VIN', 'LCD.VCC'], ['esp.D21', 'LCD.SDA'], ['esp.D22', 'LCD.SCL']]},
  {id: 'servo', w: 10, t: 'เซอร์โวและรีเลย์', d: 'เซอร์โวหมุนตามโวลุ่ม เซอร์โวใช้ไฟจากถ่าน และต่อ GND ร่วมกัน', parts: [['VR', 'pot', [-10, 54], 2], ['SV', 'servo', [38, 62], 0], ['RY', 'relay', [30, -66], 0], ['BAT', 'batt', [-68, -78], 0]], wires: [G, P3, ['VR.1', 'B-'], ['esp.D34', 'VR.W'], ['VR.3', 'B+'], ['BAT.+', 'T+'], ['BAT.-', 'T-'], ['T-', 'B-'], ['SV.VCC', 'T+'], ['SV.GND', 'B-'], ['esp.D14', 'SV.SIG'], ['esp.D23', 'RY.S'], ['RY.+', 'T+'], ['RY.-', 'T-']]},
  {id: 'motor', w: 10, t: 'มอเตอร์ DC ผ่าน L298N', d: 'ขา GPIO ขับมอเตอร์ตรงไม่ได้ ต้องผ่านไดรเวอร์และใช้ถ่านแยก', parts: [['DRV', 'l298', [58, -70], 0], ['M', 'motor', [30, 60], 2], ['BAT', 'batt', [-50, -80], 0]], wires: [G, ['BAT.+', 'DRV.12V'], ['BAT.-', 'DRV.GND'], ['DRV.GND', 'B-'], ['esp.TX2', 'DRV.IN2'], ['esp.RX2', 'DRV.IN1'], ['esp.D19', 'DRV.ENA'], ['DRV.OUT1', 'M.A'], ['DRV.OUT2', 'M.B']]},
  {id: 'i2cscan', w: 11, t: 'ค้นหาอุปกรณ์ I2C', d: 'ต่อจอสองแบบบนบัสเดียวกัน แล้วดูแอดเดรสที่ตอบกลับ', parts: [['OLED', 'oled', [-40, 58], 0], ['LCD', 'lcd', [50, 62], 0]], wires: [G, P3, ['OLED.GND', 'B-'], ['OLED.VCC', 'B+'], ['esp.D22', 'OLED.SCL'], ['esp.D21', 'OLED.SDA'], ['LCD.GND', 'B-'], ['esp.VIN', 'LCD.VCC'], ['OLED.SDA', 'LCD.SDA'], ['OLED.SCL', 'LCD.SCL']]},
  {id: 'uart', w: 11, t: 'UART วนกลับ', d: 'ต่อสายเส้นเดียวจาก TX2 ไป RX2', parts: [], wires: [['esp.TX2', 'esp.RX2']]},
  {id: 'spi', w: 11, t: 'SPI วนกลับ', d: 'ต่อสายเส้นเดียวจาก D23 (MOSI) ไป D19 (MISO)', parts: [], wires: [['esp.D23', 'esp.D19']]},
  {id: 'multitask', w: 12, t: 'สามงานพร้อมกัน', d: 'LED สองดวงกะพริบคนละจังหวะโดยไม่ใช้ delay()', parts: [...led(1, 10, 'red'), ...led(2, 22, 'blue')], wires: [G, ...ledW(1, 'D25'), ...ledW(2, 'D26')]},
  {id: 'interrupt', w: 12, t: 'อินเทอร์รัปต์และไทเมอร์', d: 'นับจำนวนกดปุ่มใน 1 วินาที', parts: [...led(1, 10, 'green'), ['SW1', 'btn', 'd30', 1]], wires: [G, ...ledW(1, 'D25'), ['esp.D32', 'SW1.1a'], ['SW1.2a', 'B-']]},
  {id: 'webdash', w: 13, t: 'แดชบอร์ดบน ESP32', d: 'เปิดหน้าเว็บของบอร์ดที่แท็บ Wi-Fi แล้วกดเปิดปิดไฟได้', parts: [...dht, ...led(1, 24, 'blue')], wires: [G, P3, ...dhtW('D4'), ...ledW(1, 'D25')], net: 1},
  {id: 'mqtt', w: 13, t: 'ส่งค่าด้วย MQTT', d: 'ส่งค่าแสงขึ้นโบรกเกอร์ และสั่งไฟจากแท็บ MQTT', parts: [...ldr(10), ...led(1, 26, 'red')], wires: [G, P3, ...ldrW, ...ledW(1, 'D25')], net: 2},
  {id: 'project', w: 14, t: 'ไฟเปิดเองเมื่อมืด', d: 'โครงโปรแกรมโครงงาน เลื่อนค่าแสงที่ LDR แล้วดู LED', parts: [...ldr(10), ...led(1, 26, 'white')], wires: [G, P3, ...ldrW, ...ledW(1, 'D25')]},
];
const BB = {id: 'bb', t: 'bb', x: 0, z: 0, rot: 0, props: {}}, ESP = {id: 'esp', t: 'esp32', x: -112, z: 0, rot: 0, props: {}};
const place = (id, t, at, rot = 0, props) => {
  const p = {id, t, x: 0, z: 0, rot, props: {...PARTS[t].props, ...props}}; if (Array.isArray(at)) { [p.x, p.z] = at; return p; }
  const h = PARTS.bb.pi.get(at).p, q = PARTS[t].pins[0].p, [x, z] = turn(q[0], q[2], rot); p.x = h[0] - x; p.z = h[2] - z; const s = snap(p, [BB], .9); if (!s) throw new Error('วางไม่ลง ' + id); return Object.assign(p, s);
};
/* เลือกรูว่างให้สายแต่ละเส้น */
function autoWires(parts, pairs) {
  const by = Object.fromEntries(parts.map(p => [p.id, p])), used = new Set(); for (const p of parts) for (const n in p.holes || {}) used.add(p.holes[n]);
  const PAL = ['yellow', 'green', 'blue', 'orange', 'white', 'purple']; let k = 0; const xy = r => { if (/^[TB][+-]$/.test(r)) return null; const [id, n] = r.split('.'); return LAB.pinPos(by[id], n); };
  const end = (r, o) => { if (/^[TB][+-]$/.test(r)) { let b = null; for (let i = 1; i <= 50; i++) { const h = r + i; if (used.has(h)) continue; const d = Math.abs(PARTS.bb.pi.get(h).p[0] - (o ? o[0] : 0)); if (!b || d < b[0]) b = [d, h]; } used.add(b[1]); return 'bb.' + b[1]; }
    const [id, n] = r.split('.'), p = by[id]; if (!p.on || id === 'esp') return r; const h = p.holes[n], c = h.slice(1), rows = 'abcde'.includes(h[0]) ? 'abcde' : 'jihgf'; const f = [...rows].find(q => !used.has(q + c)); used.add(f + c); return 'bb.' + f + c; };
  return pairs.map(([a, b], i) => { const A = xy(a), B = xy(b), s = a + b; const color = /GND|(?:^|\.)-|[TB]-|LED\d\.K/.test(s) ? 'black' : /VCC|3V3|VIN|12V|[TB]\+|BAT\.\+/.test(s) ? 'red' : PAL[k++ % 6]; const ea = end(a, B), eb = end(b, A); return {id: 'w' + i, a: ea, b: eb, color}; });
}
function buildLab(id, wired) { const L = LABS.find(l => l.id === id); const parts = [BB, ESP, ...L.parts.map(a => place(...a))].map(p => ({...p, props: {...p.props}})); return {parts, wires: wired ? autoWires(parts, L.wires) : []}; }
/* รายการจุดที่ต้องต่อ พร้อมผลตรวจ */
const SW = {res: {1: '2', 2: '1'}, ldr: {1: '2', 2: '1'}, pot: {1: '3', 3: '1', W: 'W'}, btn: {'1a': '2a', '1b': '2b', '2a': '1a', '2b': '1b'}};
const nameOf = (parts, r) => { const [id, n] = r.split('.'), p = parts.find(p => p.id === id); if (!p) return r; const lab = PARTS[p.t].pi.get(n).lab; return id === 'esp' ? `ESP32 ${lab}` : `${title(p)} ${lab}`; };
const title = p => p.t === 'res' ? `${p.id} (${ohm(p.props.r)})` : p.t === 'led' ? `${p.id} ${LAB.LEDC[p.props.color][0]}` : PARTS[p.t].name.replace(/ \d.*/, m => p.t === 'lcd' ? m : ''); const ohm = r => r >= 1000 ? `${r / 1000} kΩ` : `${r} Ω`;
function groups(id) { const s = buildLab(id, true), c = new Circuit(); c.set(s.parts, s.wires); c.build(); const m = new Map(); for (const [n, L] of c.pinsAt) { const g = L.map(([p, k]) => `${p.id}.${k}`).filter(r => !/^SW\d\.[12]b$/.test(r)); if (g.length > 1) m.set(n, g); } return {groups: [...m.values()], parts: s.parts}; }
function check(id, state) {
  const {groups: G, parts} = groups(id), c = new Circuit(); c.set(state.parts, state.wires); c.build(); const sym = parts.filter(p => SW[p.t]); let best = null;
  const base = buildLab(id, false), c0 = new Circuit(); c0.set(base.parts, []); c0.build(); // จุดที่ต่อถึงกันอยู่แล้วเพราะเสียบบอร์ด
  for (let m = 0; m < 1 << Math.min(sym.length, 7); m++) {
    const f = r => { const [i, n] = r.split('.'), k = sym.findIndex(p => p.id === i); return k >= 0 && m >> k & 1 ? `${i}.${SW[sym[k].t][n]}` : r; }; const steps = []; let ok = 0; const seen = new Map(); let bad = null;
    for (const g of G) { const lead = g.find(r => /^esp\./.test(r) && r !== 'esp.GND2') || g[0], n0 = c.node(f(lead)); for (const r of g) { if (r === lead || r === 'esp.GND2') continue; if (c0.node(r) === c0.node(lead)) continue; const y = n0 !== undefined && c.node(f(r)) === n0; ok += y; steps.push({a: nameOf(parts, lead), b: nameOf(parts, r), ok: y}); } if (g.length > 1 && n0 !== undefined) { if (seen.has(n0) && c.pinsAt.get(n0)?.length > 1) bad = [nameOf(parts, seen.get(n0)), nameOf(parts, lead)]; seen.set(n0, lead); } }
    if (!best || ok > best.ok) best = {ok, steps, bad, all: ok === steps.length && !bad}; if (best.all) break;
  }
  return best;
}
Object.assign(LAB, {LABS, buildLab, check, title, ohm, NEW});
})();
