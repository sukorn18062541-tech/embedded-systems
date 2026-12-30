{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ความคืบหน้าของผู้เรียน เก็บในเบราว์เซอร์ของแต่ละคนเท่านั้น
let mem = {done:{}, quiz:{}, tool:{}, seed:{}};
try { mem = Object.assign(mem, JSON.parse(localStorage.getItem('embedded15') || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem('embedded15', JSON.stringify(mem)); } catch (e) {} };

const UNITS = [['พื้นฐาน','รู้จักบอร์ดและภาษา',1,3],['อินพุตและเอาต์พุต','รับค่าและสั่งงาน',4,8],['ต่อกับอุปกรณ์','จอ มอเตอร์ การสื่อสาร และเวลา',9,12],['IoT และโครงงาน','เชื่อมต่อและสร้างผลงาน',13,15]];

/* แผนผังขา: [ป้าย, รายละเอียด, สัปดาห์ที่ใช้] */
const NO = 'อินพุตอย่างเดียว ไม่มีพูลอัปภายใน ';
const LEFT = [['EN','ปุ่มรีเซ็ต ดึงลง GND เพื่อเริ่มโปรแกรมใหม่',[2]],['VP','GPIO36 ADC1 '+NO,[]],['VN','GPIO39 ADC1 '+NO,[]],['D34','ADC1 '+NO+'รายวิชานี้ใช้ต่อโวลุ่ม',[6,9,10]],['D35','ADC1 '+NO+'รายวิชานี้ใช้ต่อ LDR',[7,13,14]],['D32','ADC1 รายวิชานี้ใช้ต่อปุ่มกด',[5,12]],['D33','ADC1 ใช้ต่อปุ่มที่สอง',[5]],['D25','มี DAC รายวิชานี้ใช้ต่อ LED ดวงหลัก',[4,5,6,12,13,14]],['D26','มี DAC รายวิชานี้ใช้ต่อ LED ดวงที่สอง',[4,12]],['D27','ใช้ต่อ LED เขียว',[4]],['D14','ใช้ส่งสัญญาณเซอร์โว',[10]],['D12','มีผลต่อแรงดันแฟลชตอนเปิดเครื่อง ไม่ควรใช้',[]],['D13','ใช้ต่อบัซเซอร์',[4]],['GND','กราวด์ ทุกอุปกรณ์ต้องต่อร่วมกัน',[]],['VIN','ไฟ 5 V จาก USB ห้ามต่อเข้าขา GPIO',[7]]];
const RIGHT = [['D23','SPI MOSI และใช้ต่อรีเลย์',[10,11]],['D22','I2C SCL ใช้ต่อจอ',[9,11]],['TX0','GPIO1 ใช้คุยกับคอมพิวเตอร์ ไม่ควรต่ออุปกรณ์',[2]],['RX0','GPIO3 ใช้คุยกับคอมพิวเตอร์ ไม่ควรต่ออุปกรณ์',[2]],['D21','I2C SDA ใช้ต่อจอ',[9,11]],['D19','SPI MISO ใช้ต่อ ECHO ผ่านวงจรแบ่งแรงดัน และขา ENA ของมอเตอร์',[7,10,11]],['D18','SPI SCK และใช้ต่อ TRIG',[7,11]],['D5','SPI CS มีผลตอนเปิดเครื่อง',[11]],['TX2','GPIO17 ส่งข้อมูล UART2 และทิศทางมอเตอร์',[10,11]],['RX2','GPIO16 รับข้อมูล UART2 และทิศทางมอเตอร์',[10,11]],['D4','ใช้ต่อ DHT22',[7,13]],['D2','ต่อกับไฟบนบอร์ด ทดสอบโปรแกรมแรกได้ทันที',[2]],['D15','มีผลตอนเปิดเครื่อง หลีกเลี่ยงถ้ามีขาอื่น',[]],['GND','กราวด์ ทุกอุปกรณ์ต้องต่อร่วมกัน',[]],['3V3','ไฟ 3.3 V สำหรับเลี้ยงเซนเซอร์',[6,7,9]]];
const PINS = [...LEFT, ...RIGHT];
const board = () => {
  const pin = (p, i) => { const r = i >= 15, y = 62 + (i % 15) * 31, x = r ? 312 : 108;
    return `<g class="p" role="button" tabindex="0" aria-pressed="false" data-p="${i}" aria-label="ขา ${p[0]}"><rect x="${r ? 330 : 26}" y="${y - 14}" width="64" height="28" rx="4" fill="transparent"/><circle cx="${x}" cy="${y}" r="8"/><text x="${r ? 338 : 82}" y="${y + 5}" text-anchor="${r ? 'start' : 'end'}">${p[0]}</text></g>`; };
  return `<svg class="board" viewBox="10 0 400 562" role="group" aria-label="แผนผังขาบอร์ด ESP32 DevKit V1 แบบ 30 ขา">
<path d="M104 26H330V558H104Z" fill="#c99a06"/><rect x="92" y="14" width="236" height="532" rx="12" fill="#1d1c1a"/><path d="M92 26a12 12 0 0 1 12-12h212a12 12 0 0 1 12 12" fill="none" stroke="#55524a" stroke-width="2"/>
<g fill="#f4f1e6">${[[126,34],[294,34],[126,528],[294,528]].map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="7" fill="#ffcb1f" stroke="#8d8a80" stroke-width="3"/>`).join('')}</g>
<rect x="148" y="24" width="124" height="196" fill="#2b2a27"/><path d="M158 34v26h16V34h16v26h16V34h16v26h16V34h16v26" fill="none" stroke="#d8a92a" stroke-width="5"/>
<rect x="150" y="70" width="120" height="146" rx="3" fill="#c9cbcc"/><path d="M150 216l120-146v143a3 3 0 0 1-3 3z" fill="#b3b6b8"/><rect x="156" y="76" width="108" height="134" rx="2" fill="none" stroke="#e8eaeb" stroke-width="2"/>
<g fill="#3a3a38" font-family="Chakra Petch,sans-serif" text-anchor="middle"><text x="210" y="126" font-size="21" font-weight="700">ESP32</text><text x="210" y="148" font-size="13">Wi-Fi + Bluetooth</text><text x="210" y="190" font-size="12">WROOM-32</text></g>
<rect x="190" y="286" width="40" height="40" fill="#0c0c0b" stroke="#77746a"/><circle cx="197" cy="293" r="2.5" fill="#77746a"/>
<g fill="#77746a">${[...Array(8)].map((_, i) => `<path d="M${193 + i * 4.6} 281h2.4v5h-2.4zM${193 + i * 4.6} 326h2.4v5h-2.4z"/>`).join('')}</g>
<rect x="150" y="262" width="26" height="40" fill="#0c0c0b"/><rect x="146" y="268" width="4" height="28" fill="#b3b6b8"/>
<g fill="#b58b5b">${[[246,268],[246,284],[262,268],[150,330],[166,330],[246,340]].map(c => `<rect x="${c[0]}" y="${c[1]}" width="10" height="6"/>`).join('')}</g>
<g><rect x="152" y="368" width="16" height="10" fill="#c9201a"/><rect class="blink" x="250" y="368" width="16" height="10" fill="#59b7ff"/><circle class="blink" cx="258" cy="373" r="17" fill="#59b7ff" opacity=".35"/></g><g fill="#cfcabb" font-size="11" font-family="IBM Plex Mono,monospace" text-anchor="middle"><text x="160" y="394">PWR</text><text x="258" y="400">D2</text><text x="150" y="506">EN</text><text x="272" y="506">BOOT</text></g>
${[150, 270].map(x => `<rect x="${x - 15}" y="462" width="30" height="30" rx="3" fill="#c9cbcc"/><circle cx="${x}" cy="477" r="9" fill="#0c0c0b"/>`).join('')}
<rect x="178" y="484" width="64" height="70" rx="4" fill="#c9cbcc"/><path d="M178 554l64-70v66a4 4 0 0 1-4 4z" fill="#a9acae"/><rect x="190" y="496" width="8" height="14" fill="#77746a"/><rect x="222" y="496" width="8" height="14" fill="#77746a"/><text x="210" y="540" font-size="13" font-weight="700" text-anchor="middle" fill="#17150f">USB</text>
${PINS.map(pin).join('')}</svg>`; };
const showPin = i => { const p = PINS[i];
  $$('.board .p').forEach((g, n) => g.setAttribute('aria-pressed', n === i));
  $('#pin').innerHTML = `<b>ขา ${p[0]}</b><p>${p[1]}</p>${p[2].map(n => `<a href="#week-${n}">สัปดาห์ ${n}</a>`).join('')}`; };

/* หน้าแรก */
const weekRow = w => `<a class="wk" href="#week-${w.n}"><b>${w.n}</b><span><strong>${w.t}</strong><span>${w.make}</span></span>${mem.done[w.n] ? '<em>เรียนแล้ว</em>' : ''}</a>`;
const home = () => {
  const d = WEEKS.filter(w => mem.done[w.n]).length, nx = WEEKS.find(w => !mem.done[w.n]) || WEEKS[0];
  main.innerHTML = `<section class="band hero"><div><h1>สมองกลฝังตัว</h1><p>เขียนโปรแกรมให้บอร์ด ESP32 รับค่าจากเซนเซอร์ สั่งงานอุปกรณ์ และเชื่อมต่ออินเทอร์เน็ต ใน 15 สัปดาห์</p><p><b>รหัสวิชา 30105-2002 (2-3-3) ระดับ ปวส.</b></p>
  <a class="go" href="#week-${nx.n}">${d ? 'เรียนต่อ' : 'เริ่ม'}สัปดาห์ ${nx.n}</a><div class="pin" id="pin" aria-live="polite"></div></div><div>${board()}</div></section>
  <section class="band" id="weeks"><h2>บทเรียน 15 สัปดาห์</h2><p>เรียนแล้ว ${d} จาก 15 สัปดาห์</p><div class="bar"><i style="width:${d / 15 * 100}%"></i></div>
  <div class="units">${UNITS.map(u => `<div class="unit"><div><h3>${u[0]}</h3><p>${u[1]}</p></div><div>${WEEKS.filter(w => w.n >= u[2] && w.n <= u[3]).map(weekRow).join('')}</div></div>`).join('')}</div></section>`;
  $$('.board .p').forEach((g, i) => { g.onclick = () => showPin(i); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showPin(i); } }; });
  showPin(26);
};

/* โค้ดพร้อมสี */
const paint = src => { let out = '', last = 0;
  const re = /(\/\/[^\n]*)|(R"HTML\([\s\S]*?\)HTML"|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\])')|\b(const|int|float|bool|void|char|unsigned|long|volatile|struct|if|else|for|while|return|true|false|HIGH|LOW|OUTPUT|INPUT|INPUT_PULLUP|NULL|String|uint8_t|uint32_t|IRAM_ATTR)\b|(#\w+)|\b(0x[\dA-Fa-f]+|\d+(?:\.\d+)?)\b/g;
  for (const m of src.matchAll(re)) { out += esc(src.slice(last, m.index)) + `<span class="${m[1] ? 'c' : m[2] ? 's' : m[5] ? 'n' : 'k'}">${esc(m[0])}</span>`; last = m.index + m[0].length; }
  return out + esc(src.slice(last)); };
const codeBox = ([id, name]) => `<div class="code"><div><span>${name}</span><span class="acts"><a href="${LAB}#lab-${id}">ลองบนโต๊ะทดลอง 3 มิติ</a><button type="button" data-copy="${id}">คัดลอกโค้ด</button></span></div><pre tabindex="0" aria-label="โค้ด ${name}"><code>${paint(CODE[id])}</code></pre></div>`;

/* แบบทดสอบ */
const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const quiz = (box, key, list) => {
  const seed = mem.seed[key] || 1, ans = mem.quiz[key] = mem.quiz[key] || {};
  const r = rnd([...key].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 99991 + seed * 7919);
  for (let i = 0; i < 5; i++) r();
  if (key.startsWith('exam')) list = mix(list, r).slice(0, 20);
  const sets = list.map(q => mix([1, 2, 3, 4], r));
  const draw = () => {
    const n = Object.keys(ans).length, ok = list.filter((q, i) => ans[i] === 1).length;
    box.innerHTML = list.map((q, i) => `<fieldset class="q"><legend>${i + 1}. ${esc(q[0])}</legend>${sets[i].map(o => { const a = ans[i], c = a == null ? '' : o === 1 ? 'r' : o === a ? 'x' : '';
      return `<button type="button" data-q="${i}" data-o="${o}" class="${c}" ${a == null ? '' : 'disabled'}>${c ? `<i>${c === 'r' ? 'ถูก' : 'ผิด'}</i>` : ''}${esc(q[o])}</button>`; }).join('')}${ans[i] == null ? '' : `<p>${esc(q[5])}</p>`}</fieldset>`).join('') +
      `<p class="score" role="status">${n < list.length ? `ตอบแล้ว ${n} จาก ${list.length} ข้อ` : `ได้ ${ok} จาก ${list.length} คะแนน`}</p><button type="button" data-again>${key.startsWith('exam') ? 'สุ่มชุดใหม่' : 'ทำใหม่'}</button>`;
  };
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if ('again' in b.dataset) { mem.quiz[key] = {}; mem.seed[key] = seed + 1; save(); quiz(box, key, box.src); box.scrollIntoView(); return; }
    ans[b.dataset.q] = +b.dataset.o; save(); draw();
    const f = $$('fieldset', box)[+b.dataset.q]; f.tabIndex = -1; f.focus({preventScroll: true}); };
  box.src = box.src || list; draw();
};

/* เครื่องมือทดลองในบทเรียน */
const val = (id, d) => mem.tool[id] ?? d;
const live = (el, fn) => { const run = () => { fn(); }; el.oninput = e => { mem.tool[e.target.id] = e.target.value; save(); run(); }; run(); };
const TOOLS = {
  ohm(el) { el.innerHTML = `<label for="o-v">แรงดัน LED (V) <input type="number" id="o-v" step="0.1" min="1" max="3.2" value="${esc(val('o-v', 2))}"></label><label for="o-i">กระแส (mA) <input type="number" id="o-i" min="1" max="20" value="${esc(val('o-i', 6))}"></label><output></output><small></small>`;
    live(el, () => { const v = +$('#o-v').value, i = +$('#o-i').value, bad = !(v > 0 && v < 3.3 && i > 0 && i <= 40), R = (3.3 - v) / i * 1000;
      const std = [10,22,33,47,68,100,150,220,330,470,680,1000,1500,2200,3300].find(x => x >= R - .01);
      $('output', el).textContent = bad ? 'ใส่แรงดัน 0–3.3 V และกระแส 1–40 mA' : `R = ${R.toFixed(0)} Ω${std ? ` เลือกใช้ ${std} Ω` : ''}`;
      $('small', el).textContent = bad || !std ? '' : `กระแสจริงเมื่อใช้ ${std} Ω: ${((3.3 - v) / std * 1000).toFixed(1)} mA${i > 12 ? ' ควรลดกระแสให้ไม่เกิน 12 mA ต่อขา' : ''}`; }); },
  adc(el) { el.innerHTML = `<label class="w" for="a-v">แรงดันที่ขา<input type="range" id="a-v" min="0" max="3.3" step="0.01" value="${esc(val('a-v', 1.65))}"></label><output></output><small></small>`;
    live(el, () => { const v = +$('#a-v').value, r = Math.round(v / 3.3 * 4095); $('output', el).textContent = `${v.toFixed(2)} V อ่านได้ ${r}`; $('small', el).textContent = `${v.toFixed(2)} ÷ 3.3 × 4095 = ${r}`; }); },
  pwm(el) { el.innerHTML = `<label class="w" for="p-d">ดิวตี้<input type="range" id="p-d" min="0" max="255" value="${esc(val('p-d', 64))}"></label><output></output><svg viewBox="0 0 600 110" aria-hidden="true"></svg><small></small>`;
    live(el, () => { const d = +$('#p-d').value, f = d / 255, w = 110; let p = 'M20 90'; for (let i = 0; i < 4; i++) { const x = 20 + i * w; p += d ? `L${x} 90V20H${x + w * f}` + (d < 255 ? `V90H${x + w}` : `H${x + w}`) : `H${x + w}`; }
      $('svg', el).innerHTML = `<path d="${p}" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="545" cy="55" r="34" fill="#ffcb1f" fill-opacity="${.08 + .92 * f}" stroke="currentColor" stroke-width="3"/>`;
      $('output', el).textContent = `ดิวตี้ ${d} = ${(f * 100).toFixed(0)}%`; $('small', el).textContent = `แรงดันเฉลี่ยประมาณ ${(3.3 * f).toFixed(2)} V`; }); },
  echo(el) { el.innerHTML = `<label class="w" for="e-d">ระยะวัตถุ<input type="range" id="e-d" min="2" max="400" value="${esc(val('e-d', 50))}"></label><output></output><small></small>`;
    live(el, () => { const d = +$('#e-d').value, us = Math.round(d * 2 / .0343); $('output', el).textContent = `${d} cm ใช้เวลา ${us.toLocaleString('en')} µs`; $('small', el).textContent = `${us.toLocaleString('en')} × 0.0343 ÷ 2 = ${(us * .0343 / 2).toFixed(1)} cm`; }); },
  uart(el) { el.innerHTML = `<label for="u-c">ตัวอักษรอังกฤษ 1 ตัว <input type="text" id="u-c" maxlength="1" value="${esc(val('u-c', 'A'))}"></label><output></output><svg viewBox="0 0 640 120" aria-hidden="true"></svg><small></small>`;
    live(el, () => { const c = $('#u-c').value, n = c.charCodeAt(0); if (!(n > 31 && n < 127)) { $('output', el).textContent = 'พิมพ์ตัวอักษรอังกฤษหรือตัวเลข'; $('svg', el).innerHTML = ''; $('small', el).textContent = ''; return; }
      const bits = [0, ...[...Array(8)].map((_, i) => n >> i & 1), 1]; let p = 'M5 20H45'; bits.forEach((b, i) => { p += `V${b ? 20 : 75}H${45 + (i + 1) * 57}`; });
      $('svg', el).innerHTML = `<path d="${p}" fill="none" stroke="currentColor" stroke-width="4"/>` + bits.map((b, i) => `<text x="${73 + i * 57}" y="108" text-anchor="middle" font-size="19" font-weight="700" fill="${i % 9 ? 'currentColor' : 'var(--red)'}">${i === 0 ? 'เริ่ม' : i === 9 ? 'หยุด' : b}</text>`).join('');
      $('output', el).textContent = `${c} = ${n} = 0b${n.toString(2).padStart(8, '0')}`; $('small', el).textContent = 'ข้อมูลส่งจากบิตต่ำไปบิตสูง จึงเรียงกลับด้านกับเลขฐานสอง'; }); }
};

/* โมเดล 3 มิติ */
const partRow = (id, weeks) => { const p = PARTS[id]; const th = MODELS[id] ? `<button type="button" class="th" data-3d="${id}" aria-label="ดูโมเดล 3 มิติ ${p[0]}"><img src="models/${id}.webp" alt="" width="480" height="360" loading="lazy"><i>หมุนดู 3 มิติ</i></button>` : ''; return `<div class="part">${th}<b>${p[0]}</b><span>${p[2]}${weeks ? ` จำนวน ${p[1]}` : ''}</span>${weeks ? `<div class="wks">สัปดาห์ ${WEEKS.filter(w => w.parts.includes(id)).map(w => `<a href="#week-${w.n}" aria-label="สัปดาห์ ${w.n}">${w.n}</a>`).join('')}</div>` : ''}</div>`; };
let lib;
const open3d = async (id, btn) => {
  const sec = btn.closest('section, .sec'); let v = $('.view3d', sec);
  if (!v) { v = document.createElement('div'); v.className = 'view3d'; $('.parts', sec).before(v); }
  v.innerHTML = `<p role="status">กำลังโหลด ${PARTS[id][0]}</p><button type="button">ปิด</button>`; $('button', v).onclick = () => { v.remove(); btn.setAttribute('aria-pressed', false); btn.focus(); };
  $$('[data-3d]', sec).forEach(b => b.setAttribute('aria-pressed', b === btn)); v.scrollIntoView({block: 'center'});
  try {
    window.createImageBitmap = undefined; // ให้โหลดเท็กซ์เจอร์ผ่าน <img> เพราะหน้าเว็บอาจไม่อนุญาต fetch(blob:)
    lib = lib || import('./vendor/model-viewer.min.js');
    await lib;
    const m = document.createElement('model-viewer');
    Object.entries({src: `models/${id}.glb`, alt: 'โมเดล 3 มิติ ' + PARTS[id][0], 'camera-controls': '', 'touch-action': 'pan-y', 'shadow-intensity': '1.1', 'shadow-softness': '.8', 'environment-image': 'neutral', exposure: '.85', 'tone-mapping': 'aces', 'camera-orbit': MODELS[id], 'min-camera-orbit': 'auto auto 30%', 'field-of-view': '28deg', 'interaction-prompt': 'none'}).forEach(a => m.setAttribute(...a));
    m.addEventListener('load', () => { $('p', v).textContent = PARTS[id][0] + ' ลากเพื่อหมุน เลื่อนล้อหรือถ่างนิ้วเพื่อขยาย'; });
    m.addEventListener('error', () => { $('p', v).textContent = 'โหลดโมเดลไม่สำเร็จ ลองกดอีกครั้ง'; });
    v.prepend(m);
  } catch (e) { lib = null; $('p', v).textContent = 'เปิดตัวแสดง 3 มิติไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง'; }
};

/* หน้าสัปดาห์ */
const table = (head, rows, cls = 'stack') => `<table class="${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const week = w => {
  const sec = (t, h) => `<section class="sec"><h2>${t}</h2>${h}</section>`;
  const p = WEEKS[w.n - 2], n = WEEKS[w.n];
  main.innerHTML = `<div class="band whead"><div class="no" aria-hidden="true">${w.n}</div><div><h1><span class="skip">สัปดาห์ ${w.n} </span>${w.t}</h1><p>ผลงานสัปดาห์นี้: ${w.make}</p></div></div>
  <div class="band"><div class="cols"><article>${w.body.replace('<h3>', '<h3 style="margin-top:0">')}${w.link ? '<p><a href="#project">ดูหัวข้อโครงงานและเกณฑ์ให้คะแนน</a></p>' : ''}</article>
  <aside class="side"><h3>เมื่อเรียนจบ นักศึกษาจะ</h3><ul>${w.obj.map(o => `<li>${o}</li>`).join('')}</ul>${w.hw ? `<h3>งานหลังเรียน</h3><p>${w.hw}</p>` : ''}</aside></div>
  ${sec('อุปกรณ์ที่ใช้', `<div class="parts">${w.parts.map(id => partRow(id)).join('')}</div>`)}
  ${w.wire ? sec('การต่อวงจร', table(['ขา ESP32', 'ต่อไปที่', 'หมายเหตุ'], w.wire)) : ''}
  ${w.code ? sec('โค้ดตัวอย่าง', w.code.map(codeBox).join('')) : ''}
  ${w.lab ? sec('ใบงานปฏิบัติ', `<ol>${w.lab.map(s => `<li>${s}</li>`).join('')}</ol><p class="note"><b>ผลที่ควรได้</b> ${w.out}</p>`) : ''}
  ${w.fix ? sec('ถ้าไม่ทำงาน', table(['อาการ', 'สิ่งที่ต้องตรวจ'], w.fix.map(f => f.map(esc)))) : ''}
  ${w.quiz ? sec('แบบทดสอบท้ายบท', '<div id="quiz"></div>') : ''}
  ${w.exam ? sec('ข้อสอบซ้อม 20 ข้อ', `<p>สุ่มจากแบบทดสอบสัปดาห์ ${w.exam[0]}–${w.exam[1]} ใช้ฝึกด้วยตนเอง</p><div id="quiz"></div>`) : ''}
  <div class="next"><button type="button" class="main" id="done"></button>${p ? `<a href="#week-${p.n}">ก่อนหน้า</a>` : ''}${n ? `<a class="go" href="#week-${n.n}">สัปดาห์ ${n.n}: ${n.t}</a>` : ''}</div></div>`;
  $$('[data-tool]').forEach(e => { e.className = 'tool'; TOOLS[e.dataset.tool](e); });
  if (w.quiz) quiz($('#quiz'), 'w' + w.n, w.quiz);
  if (w.exam) quiz($('#quiz'), 'exam' + w.n, WEEKS.filter(x => x.quiz && x.n >= w.exam[0] && x.n <= w.exam[1]).flatMap(x => x.quiz));
  const b = $('#done'), t = () => { b.textContent = mem.done[w.n] ? 'เรียนแล้ว กดเพื่อยกเลิก' : 'ทำเครื่องหมายว่าเรียนแล้ว'; };
  b.onclick = () => { mem.done[w.n] = !mem.done[w.n]; save(); t(); }; t();
};

/* หน้าอื่น */
const kit = () => { main.innerHTML = `<section class="band"><h1>อุปกรณ์ตลอดรายวิชา</h1><p>จำนวนต่อ 1 กลุ่ม (2–3 คน) และต้องมีคอมพิวเตอร์ สาย USB ที่ส่งข้อมูลได้ มัลติมิเตอร์ และแหล่งจ่ายไฟ 5–12 V DC สำหรับมอเตอร์</p><div class="parts">${Object.keys(PARTS).map(id => partRow(id, 1)).join('')}</div></section>
<section class="band soft"><h2>กฎความปลอดภัยในห้องปฏิบัติการ</h2><ol><li>ถอดสาย USB และแหล่งจ่ายก่อนต่อหรือแก้วงจรทุกครั้ง</li><li>ตรวจขั้วบวก ลบ และตรวจว่า 3V3 หรือ VIN ไม่ลัดวงจรกับ GND ก่อนจ่ายไฟ</li><li>ห้ามป้อนแรงดันเกิน 3.3 V เข้าขา GPIO</li><li>ห้ามต่อไฟบ้าน 220 V ในรายวิชานี้</li><li>ถ้ามีกลิ่นไหม้หรือชิ้นส่วนร้อนผิดปกติ ให้ถอดไฟทันทีและแจ้งครู</li></ol></section>`; };
const IDEAS = [['ระบบรดน้ำอัตโนมัติ','วัดความชื้นดินแล้วสั่งปั๊มน้ำ 5 V ผ่านรีเลย์','ใช้ความรู้สัปดาห์ 6, 10, 13'],['ห้องเรียนประหยัดไฟ','ปรับไฟตามแสงและการมีคนอยู่ แสดงสถานะบนจอ','ใช้ความรู้สัปดาห์ 6, 7, 9'],['ที่จอดรถอัจฉริยะ','นับช่องว่าง ยกที่กั้นด้วยเซอร์โว แสดงจำนวนบนจอ','ใช้ความรู้สัปดาห์ 7, 9, 10'],['ตู้เก็บของควบคุมอุณหภูมิ','เปิดพัดลมตามอุณหภูมิ ปรับความเร็วด้วย PWM','ใช้ความรู้สัปดาห์ 6, 7, 10'],['สถานีอากาศออนไลน์','ส่งอุณหภูมิ ความชื้น และแสงขึ้นแดชบอร์ดผ่าน MQTT','ใช้ความรู้สัปดาห์ 7, 11, 13'],['เครื่องนับชิ้นงานบนสายพาน','นับด้วยเซนเซอร์และอินเทอร์รัปต์ หยุดมอเตอร์เมื่อครบ','ใช้ความรู้สัปดาห์ 10, 12']];
const project = () => { main.innerHTML = `<section class="band"><h1>โครงงานปลายภาค</h1><p>ทำเป็นกลุ่ม 2–3 คน สร้างระบบที่มีอินพุตอย่างน้อย 2 ชนิด เอาต์พุตอย่างน้อย 2 ชนิด และแสดงผลบนจอหรือผ่าน Wi-Fi</p><div class="ideas">${IDEAS.map(i => `<div><h3>${i[0]}</h3><p>${i[1]}</p><p><b>${i[2]}</b></p></div>`).join('')}</div></section>
<section class="band soft"><h2>เริ่มก่อนสัปดาห์ 14</h2>${table(['สัปดาห์', 'สิ่งที่ต้องส่ง'], [['9','รายชื่อกลุ่มและหัวข้อ'],['11','ข้อเสนอ 1 หน้า: ปัญหา ผู้ใช้ ผังระบบ และรายการอุปกรณ์'],['13','ผลทดสอบเซนเซอร์และเอาต์พุตแยกส่วน'],['14','ต้นแบบที่รวมระบบแล้ว พร้อมตารางผลทดสอบ'],['15','นำเสนอ สาธิต และส่งรายงานพร้อมโค้ด']], '')}</section>
<section class="band"><h2>เกณฑ์ให้คะแนนโครงงาน</h2>${table(['ด้าน', 'ดีมาก', 'ผ่าน', 'ต้องปรับปรุง'], [['การทำงาน 40%','ครบทุกข้อกำหนด ผ่านการทดสอบอย่างน้อย 9 ใน 10 ครั้ง','ข้อกำหนดหลักทำงาน ผ่านอย่างน้อย 7 ใน 10 ครั้ง','ทำงานได้บางส่วนหรือไม่สม่ำเสมอ'],['วงจรและความปลอดภัย 20%','สายเป็นระเบียบ ขาถูกต้อง แยกแหล่งจ่ายเหมาะสม','ถูกต้องแต่ยังไม่เป็นระเบียบ','มีจุดเสี่ยงลัดวงจรหรือแรงดันเกิน'],['โปรแกรม 20%','แบ่งฟังก์ชันชัดเจน จัดการค่าผิดพลาดได้','อ่านเข้าใจ มีคำอธิบายจุดสำคัญ','โค้ดรวมก้อนเดียวหรืออธิบายไม่ได้'],['การนำเสนอ 20%','ทุกคนตอบคำถามได้ มีข้อมูลทดสอบรองรับ','อธิบายภาพรวมได้','อธิบายงานของตนไม่ได้']])}</section>`; };
const assess = () => { const S = [['ใบงานปฏิบัติ',30,'#17150f','#fff','ใบงานรายสัปดาห์ ตรวจจากผลทำงานและการตอบคำถาม'],['โครงงาน',25,'#c9201a','#fff','ใช้เกณฑ์ในหน้าโครงงาน'],['สอบกลางภาค',15,'#ffcb1f','#17150f','ทฤษฎีและปฏิบัติ สัปดาห์ 8'],['สอบปลายภาค',15,'#8d8a80','#17150f','เน้นสัปดาห์ 9–13'],['คุณลักษณะและการเข้าเรียน',15,'#e4e0d0','#17150f','ตรงเวลา ปลอดภัย และทำงานร่วมกัน']];
  main.innerHTML = `<section class="band"><h1>การวัดผล</h1><p>สัดส่วนนี้เป็นข้อเสนอ ครูผู้สอนปรับได้ตามแผนการสอน</p><div class="share">${S.map(s => `<i style="width:${s[1]}%;background:${s[2]};color:${s[3]}">${s[1]}</i>`).join('')}</div>${table(['ส่วนที่วัด', 'ร้อยละ', 'วิธีวัด'], S.map(s => [s[0], s[1], s[4]]))}</section>
<section class="band soft"><h2>สิ่งที่นักศึกษาควรทำได้เมื่อจบรายวิชา</h2><ul class="check"><li>อธิบายหลักการของระบบสมองกลฝังตัวได้</li><li>ออกแบบและต่อวงจรเซนเซอร์กับอุปกรณ์เอาต์พุตได้อย่างปลอดภัย</li><li>เขียนและแก้ไขโปรแกรมควบคุมไมโครคอนโทรลเลอร์ได้</li><li>เชื่อมต่ออุปกรณ์กับเครือข่ายและแสดงผลระยะไกลได้</li><li>ทำงานเป็นทีม ทดสอบ และนำเสนอผลงานได้</li></ul></section>`; };

const lab = () => { main.innerHTML = `<section class="band"><h1>โต๊ะทดลองวงจร 3 มิติ</h1><p>ต่อสาย เขียนโปรแกรม และกดรันบนบอร์ด ESP32 จำลอง โดยไม่ต้องมีอุปกรณ์จริง เลือกใบงานเพื่อเปิดโต๊ะพร้อมโค้ดของบทเรียนนั้น แล้วต่อวงจรเอง</p><a class="go btn" href="${LAB}#lab-free">เปิดโต๊ะเปล่า</a>
<div class="labs">${WEEKS.filter(w => w.code).map(w => `<div><b>${w.n}</b><span>${w.code.map(c => `<a href="${LAB}#lab-${c[0]}">${c[1]}</a>`).join('')}</span></div>`).join('')}</div></section>
<section class="band soft"><h2>เรื่อง Wi-Fi บนโต๊ะทดลอง</h2><p>เครือข่ายและเราเตอร์เป็นของจำลองภายในหน้าเว็บ ${LAB.startsWith('https://claude.ai') ? 'บอร์ดจำลองจึงยังไม่ได้ออกอินเทอร์เน็ตจริง และ MQTT ใช้โบรกเกอร์จำลองในหน้าเดียวกัน' : 'ส่วน MQTT จะลองต่อโบรกเกอร์สาธารณะจริงก่อน ข้อความที่ส่งจึงอาจมีคนอื่นอ่านได้ ห้ามส่งข้อมูลส่วนตัว'}</p><p>ในโค้ดให้ใช้ชื่อเครือข่าย <code>LAB-WIFI</code> และรหัสผ่าน <code>12345678</code> เมื่อใช้บอร์ดจริงให้เปลี่ยนเป็น Wi-Fi ของตนเอง</p></section>`; };

/* เปลี่ยนหน้า */
const route = first => { let h = location.hash.slice(1); if (h === 'main') { main.focus(); return; }
  const m = /^week-(\d+)$/.exec(h), w = m && WEEKS[m[1] - 1];
  if (w) week(w); else (({lab, kit, project, assess})[h] || home)();
  $$('.top nav a').forEach(a => { const k = a.hash.slice(1); (k === h || (k === 'weeks' && w)) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $$('.stack').forEach(t => { const H = [...t.rows[0].cells].map(c => c.textContent); $$('tbody tr', t).forEach(r => [...r.cells].forEach((c, i) => { const s = document.createElement('div'); s.append(...c.childNodes); if (s.textContent) c.append(s); c.dataset.l = H[i]; })); });
  if (h === 'weeks') $('#weeks').scrollIntoView(); else scrollTo(0, 0);
  if (first !== true) main.focus({preventScroll: true}); };
addEventListener('hashchange', route);
document.addEventListener('click', async e => {
  const c = e.target.closest('[data-copy]'), d = e.target.closest('[data-3d]');
  if (d) open3d(d.dataset['3d'], d);
  if (c) { try { await navigator.clipboard.writeText(CODE[c.dataset.copy]); c.textContent = 'คัดลอกแล้ว'; } catch (x) { const r = document.createRange(); r.selectNodeContents($('pre', c.closest('.code'))); getSelection().removeAllRanges(); getSelection().addRange(r); c.textContent = 'เลือกโค้ดแล้ว กด Ctrl+C'; } setTimeout(() => { c.textContent = 'คัดลอกโค้ด'; }, 2500); }
});
route(true);
}
