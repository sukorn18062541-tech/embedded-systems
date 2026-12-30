/* ตัวแปลภาษา Arduino C++ (ชุดย่อยที่ใช้ในรายวิชา) เป็น JavaScript generator
   ขั้นตอน: lex -> preprocess -> parse (AST) -> gen (JS ที่รู้ชนิดข้อมูล)
   ฟังก์ชันของผู้ใช้ทุกตัวเป็น generator เพื่อให้หยุดรอ (delay) และแบ่งเวลาได้ */
(() => {
const utf8 = s => unescape(encodeURIComponent(s));                 // สตริงไบต์: 1 ตัวอักษร = 1 ไบต์
class CErr extends Error { constructor(m, line) { super(m); this.line = line; } }

/* ---------- lexer ---------- */
const OPS = ['<<=', '>>=', '...', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '::', '##'];
const ESC = {n: '\n', t: '\t', r: '\r', 0: '\0', a: '\x07', b: '\b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?', e: '\x1b'};
function lex(src) {
  const T = []; let i = 0, line = 1, bol = true; const n = src.length;
  const esc = () => { // src[i] คือตัวหลัง backslash
    const c = src[i++];
    if (c === 'x') { let h = ''; while (/[0-9a-f]/i.test(src[i] || '') && h.length < 2) h += src[i++]; return String.fromCharCode(parseInt(h || '0', 16)); }
    if (/[0-7]/.test(c)) { let o = c; while (/[0-7]/.test(src[i] || '') && o.length < 3) o += src[i++]; return String.fromCharCode(parseInt(o, 8) & 255); }
    if (c === '\n') { line++; return ''; }
    return ESC[c] ?? c;
  };
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; bol = true; T.push({t: 'nl', line}); continue; }
    if (c === '\\' && /^\\[ \t\r]*\n/.test(src.slice(i, i + 9))) { i = src.indexOf('\n', i) + 1; line++; continue; }
    if (/[\s\uFEFF\u200b]/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); if (e < 0) throw new CErr('คอมเมนต์ /* ไม่ได้ปิดด้วย */', line); line += src.slice(i, e).split('\n').length - 1; i = e + 2; continue; }
    if (c === '#' && bol) { T.push({t: 'hash', line}); i++; bol = false; continue; }
    bol = false;
    if (c === 'R' && src[i + 1] === '"') { const m = /^R"([^\s()\\]{0,16})\(/.exec(src.slice(i, i + 24)); if (m) { const end = ')' + m[1] + '"', a = i + m[0].length, e = src.indexOf(end, a); if (e < 0) throw new CErr('ข้อความ R"..." ไม่ได้ปิด', line); T.push({t: 'str', v: utf8(src.slice(a, e)), line}); line += src.slice(a, e).split('\n').length - 1; i = e + end.length; continue; } }
    let m;
    if ((m = /^[\p{L}_$][\p{L}\p{M}\p{N}_$]*/u.exec(src.slice(i, i + 120)))) { T.push({t: 'id', v: m[0], line}); i += m[0].length; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      m = /^(0[xX][0-9a-fA-F']+|0[bB][01']+|(?:\d[\d']*)?\.?\d*(?:[eE][+-]?\d+)?)([uUlLfF]*)/.exec(src.slice(i, i + 80));
      let s = m[1].replace(/'/g, ''), suf = m[2].toLowerCase(); i += m[0].length;
      if (/[\p{L}\d_]/u.test(src[i] || '')) throw new CErr(`เขียนตัวเลขผิด "${m[0]}${src[i]}" (ชื่อตัวแปรห้ามขึ้นต้นด้วยตัวเลข)`, line);
      const isF = !/^0[xXbB]/.test(s) && (/[.eE]/.test(s) || suf.includes('f'));
      let v = isF ? parseFloat(s) : /^0[bB]/.test(s) ? parseInt(s.slice(2), 2) : /^0[0-7]+$/.test(s) ? parseInt(s, 8) : Number(s);
      T.push({t: 'num', v, f: isF ? (suf.includes('f') ? 'flt' : 'dbl') : null, u: suf.includes('u'), ll: suf.includes('ll'), line}); continue;
    }
    if (c === '"') { let s = '', l0 = line; i++; while (src[i] !== '"') { if (i >= n || src[i] === '\n') throw new CErr('ข้อความไม่ได้ปิดด้วยเครื่องหมาย "', l0); if (src[i] === '\\') { i++; s += esc(); } else { const cp = String.fromCodePoint(src.codePointAt(i)); s += utf8(cp); i += cp.length; } } i++; T.push({t: 'str', v: s, line}); continue; }
    if (c === "'") { i++; let v; if (src[i] === '\\') { i++; v = esc(); } else { const cp = String.fromCodePoint(src.codePointAt(i)); v = utf8(cp); i += cp.length; } if (src[i] !== "'") throw new CErr("อักขระเดี่ยวต้องอยู่ใน ' ' ตัวเดียว ถ้าเป็นข้อความให้ใช้ \" \"", line); i++; T.push({t: 'chr', v: v.charCodeAt(0), line}); continue; }
    const op = OPS.find(o => src.startsWith(o, i)) || (/[-+*/%=<>!&|^~?:;,.(){}\[\]#]/.test(c) ? c : null);
    if (!op) throw new CErr(/[“”‘’]/.test(c) ? `ใช้เครื่องหมายคำพูดผิดแบบ ${c} ให้พิมพ์ " หรือ ' จากแป้นพิมพ์` : `ไม่รู้จักอักขระ "${c}"`, line);
    T.push({t: 'op', v: op, line}); i += op.length;
  }
  T.push({t: 'nl', line}); return T;
}

/* ---------- preprocessor ---------- */
function preprocess(T, libs) {
  const M = new Map([['ESP32', []], ['ARDUINO', [{t: 'num', v: 10819, line: 0}]], ['ARDUINO_ARCH_ESP32', []]]), out = [], incs = [], cond = []; let i = 0;
  const live = () => cond.every(c => c.on);
  const expand = (L, hide = new Set()) => {
    const o = [];
    for (let k = 0; k < L.length; k++) {
      const t = L[k];
      if (t.t !== 'id' || !M.has(t.v) || hide.has(t.v)) { o.push(t); continue; }
      const d = M.get(t.v), h2 = new Set(hide).add(t.v), at = x => ({...x, line: t.line});
      if (!d.params) { o.push(...expand(d.map(at), h2)); continue; }
      if (L[k + 1]?.v !== '(' || L[k + 1].t !== 'op') { o.push(t); continue; }
      let dep = 0, args = [[]]; k++;
      for (; k < L.length; k++) { const x = L[k]; if (x.t === 'op') { if ('([{'.includes(x.v)) { if (dep++ === 0) continue; } else if (')]}'.includes(x.v)) { if (--dep === 0) break; } else if (x.v === ',' && dep === 1) { args.push([]); continue; } } args[args.length - 1].push(x); }
      const body = []; for (const b of d.body) { const j = b.t === 'id' ? d.params.indexOf(b.v) : -1; if (j >= 0) body.push(...(args[j] || [])); else body.push(at(b)); }
      o.push(...expand(body, h2));
    }
    return o;
  };
  const evalIf = L => { const s = []; for (let k = 0; k < L.length; k++) { if (L[k].v === 'defined') { const p = L[k + 1]?.v === '('; s.push(M.has(L[k + (p ? 2 : 1)]?.v) ? '1' : '0'); k += p ? 3 : 1; } else { const e = expand([L[k]]); s.push(...e.map(x => x.t === 'id' ? '0' : String(x.v))); } } try { return !!Function('return (' + s.join(' ') + ')')(); } catch { return false; } };
  let buf = []; const flush = () => { out.push(...expand(buf)); buf = []; };
  while (i < T.length) {
    if (T[i].t === 'nl') { i++; continue; }
    if (T[i].t !== 'hash') { if (live()) buf.push(T[i]); i++; continue; }
    flush(); const line = T[i].line, L = []; i++; while (i < T.length && T[i].t !== 'nl') L.push(T[i++]);
    const d = L[0]?.v;
    if (d === 'ifdef' || d === 'ifndef') cond.push({on: M.has(L[1]?.v) === (d === 'ifdef'), was: false}), cond.at(-1).was = cond.at(-1).on;
    else if (d === 'if') { const on = evalIf(L.slice(1)); cond.push({on, was: on}); }
    else if (d === 'elif') { const c = cond.at(-1); if (c) { c.on = !c.was && evalIf(L.slice(1)); c.was ||= c.on; } }
    else if (d === 'else') { const c = cond.at(-1); if (c) { c.on = !c.was; c.was = true; } }
    else if (d === 'endif') cond.pop();
    else if (!live()) continue;
    else if (d === 'include') { const f = L[1]?.t === 'str' ? L[1].v : L.slice(2, -1).map(x => x.v).join(''); if (!f) throw new CErr('#include ต้องมีชื่อไฟล์ เช่น #include <WiFi.h>', line); if (libs && !libs.has(f.split('/').pop())) throw new CErr(`ไม่มีไลบรารี ${f} ในโต๊ะทดลองนี้`, line); incs.push(f); }
    else if (d === 'define') { if (L[1]?.t !== 'id') throw new CErr('#define ต้องตามด้วยชื่อ', line); if (L.at(-1)?.v === ';' ) throw new CErr(`#define ${L[1].v} ต้องไม่มี ; ต่อท้าย`, line);
      const fnl = L[2]?.v === '(' && isFnMacro(L);
      if (fnl) { const e = L.findIndex(x => x.v === ')'); M.set(L[1].v, {params: L.slice(3, e).filter(x => x.t === 'id').map(x => x.v), body: L.slice(e + 1)}); } else M.set(L[1].v, L.slice(2)); }
    else if (d === 'undef') M.delete(L[1]?.v);
    else if (!['pragma', 'error', 'warning', 'line', undefined].includes(d)) throw new CErr(`ไม่รู้จักคำสั่ง #${d}`, line);
  }
  flush(); return {toks: out, incs};
}
// #define F(x) ... มีรายชื่อพารามิเตอร์ล้วนและมีเนื้อหาตามหลัง
function isFnMacro(L) { const e = L.findIndex(x => x.v === ')'); if (e < 0 || e === L.length - 1) return false; return L.slice(3, e).every((x, k) => k % 2 ? x.v === ',' : x.t === 'id'); }

/* ---------- types ---------- */
const I = (b, s, x) => ({k: 'int', b, s, ...x});
const TY = {void: {k: 'void'}, bool: {k: 'bool'}, char: I(8, false, {ch: 1}), i8: I(8, true), u8: I(8, false), i16: I(16, true), u16: I(16, false), i32: I(32, true), u32: I(32, false), i64: I(64, true), u64: I(64, false), flt: {k: 'flt'}, dbl: {k: 'dbl'}, str: {k: 'str'}, any: {k: 'any'}};
const P = t => ({k: 'ptr', to: t}); const CP = P(TY.char);
const NAMED = {int: TY.i32, bool: TY.bool, boolean: TY.bool, char: TY.char, byte: TY.u8, word: TY.u16, float: TY.flt, double: TY.dbl, void: TY.void, String: TY.str, size_t: TY.u32, ssize_t: TY.i32, int8_t: TY.i8, uint8_t: TY.u8, int16_t: TY.i16, uint16_t: TY.u16, int32_t: TY.i32, uint32_t: TY.u32, int64_t: TY.i64, uint64_t: TY.u64, time_t: TY.i64, portMUX_TYPE: TY.any, TaskHandle_t: TY.any, SemaphoreHandle_t: TY.any, QueueHandle_t: TY.any, hw_timer_t: TY.any, BaseType_t: TY.i32, UBaseType_t: TY.u32, TickType_t: TY.u32, esp_err_t: TY.i32, wl_status_t: TY.i32, WiFiEvent_t: TY.i32, StringSumHelper: TY.str, __FlashStringHelper: TY.char, uint: TY.u32, ulong: TY.u32};
const isNum = t => t.k === 'int' || t.k === 'flt' || t.k === 'dbl' || t.k === 'bool';
const isInt = t => t.k === 'int' || t.k === 'bool';
const isObj = t => t.k === 'str' || t.k === 'struct' || t.k === 'cls';
const isPtr = t => t.k === 'ptr' || t.k === 'arr';
const isCh = t => isPtr(t) && t.to.k === 'int' && t.to.b === 8;
const tname = t => ({void: 'void', bool: 'bool', flt: 'float', dbl: 'double', str: 'String', any: 'auto', fn: 'ฟังก์ชัน'}[t.k] || (t.k === 'int' ? (t.ch ? 'char' : (t.s ? '' : 'unsigned ') + {8: 'char', 16: 'short', 32: 'int', 64: 'long long'}[t.b]) : t.k === 'ptr' ? tname(t.to) + '*' : t.k === 'arr' ? tname(t.to) + '[]' : t.name || '?'));

/* ---------- parser ---------- */
const SKIP = new Set(['IRAM_ATTR', 'ICACHE_RAM_ATTR', 'PROGMEM', 'inline', 'register', 'virtual', 'explicit', 'RTC_DATA_ATTR', 'DRAM_ATTR', 'mutable', 'typename', 'override', 'noexcept', 'final']);
const QUAL = new Set(['const', 'static', 'volatile', 'extern', 'constexpr']);
const KW = new Set('if else for while do switch case default break continue return struct class enum union typedef using namespace template public private protected new delete sizeof this true false nullptr goto operator'.split(' '));
const BINP = {'||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10};
const ASG = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);
function parse(toks, classes) {
  toks = toks.filter(t => !(t.t === 'id' && SKIP.has(t.v))); let p = 0; const eof = {t: 'eof', v: 'จบไฟล์', line: toks.at(-1)?.line || 1};
  const types = new Map(Object.entries(NAMED)); for (const c in classes) types.set(c, {k: 'cls', name: c});
  const pk = (k = 0) => toks[p + k] || eof, nx = () => toks[p++] || eof;
  const isOp = (v, k = 0) => pk(k).t === 'op' && pk(k).v === v, isId = (v, k = 0) => pk(k).t === 'id' && pk(k).v === v;
  const show = t => t.t === 'eof' ? 'จบโปรแกรม' : t.t === 'str' ? '"..."' : `"${t.v}"`;
  const err = (m, t = pk()) => { throw new CErr(m, t.line); };
  const eat = v => { if (!isOp(v)) { const t = pk(), q = toks[p - 1] || t; if (v === ';') throw new CErr(`ลืมเครื่องหมาย ; ก่อน ${show(t)}`, q.line); if (v === '}') throw new CErr(`ปีกกา } ไม่ครบ เจอ ${show(t)}`, t.line); throw new CErr(`ต้องมี ${v} ก่อน ${show(t)}`, t.t === 'eof' ? q.line : t.line); } return nx(); };
  const opt = v => isOp(v) && nx();
  const isType = (k = 0) => { const t = pk(k); if (t.t !== 'id') return false; if (isId('std', k) && isOp('::', k + 1)) return isType(k + 2); if (types.has(t.v) && isOp('::', k + 1)) return false; return QUAL.has(t.v) || ['unsigned', 'signed', 'long', 'short', 'struct', 'enum', 'auto'].includes(t.v) || types.has(t.v); };
  function baseType() {
    const q = {}; let ty = null, u = null, lng = 0, sh = 0, any = 0; const t0 = pk();
    for (;;) {
      const t = pk(); if (t.t !== 'id') break;
      if (QUAL.has(t.v)) { q[t.v] = 1; nx(); continue; }
      if (t.v === 'unsigned' || t.v === 'signed') { u = t.v === 'unsigned'; any = 1; nx(); continue; }
      if (t.v === 'long') { lng++; any = 1; nx(); continue; } if (t.v === 'short') { sh = 1; any = 1; nx(); continue; }
      if ((t.v === 'struct' || t.v === 'enum' || t.v === 'class') && pk(1).t === 'id' && types.has(pk(1).v) && !isOp('{', 2)) { nx(); continue; }
      if (t.v === 'std' && isOp('::', 1)) { nx(); nx(); continue; }
      if (t.v === 'auto' && !ty && !any) { ty = {k: 'auto'}; nx(); continue; }
      if (types.has(t.v) && !ty && !(any && !['int', 'char', 'double'].includes(t.v))) { ty = types.get(t.v); nx(); continue; }
      break;
    }
    if (any) { if (ty && ty.k === 'dbl') {} else if (ty && ty.ch) ty = u ? TY.u8 : TY.i8; else { const b = lng >= 2 ? 64 : sh ? 16 : 32; ty = {k: 'int', b, s: !u}; } }
    if (!ty) { const t = pk(); throw new CErr(t.t === 'id' ? `ไม่รู้จักชนิดข้อมูล "${t.v}"` : `ต้องระบุชนิดข้อมูลก่อน ${show(t)}`, t.line || t0.line); }
    return {ty, q};
  }
  const stars = ty => { for (;;) { if (opt('*')) ty = P(ty); else if (isId('const')) nx(); else break; } return ty; };
  const typeName = () => { let {ty} = baseType(); ty = stars(ty); opt('&'); return ty; };
  function params() { // หลัง (
    const L = []; if (opt(')')) return L; if (isId('void') && isOp(')', 1)) { nx(); nx(); return L; }
    do {
      let {ty, q} = baseType(); ty = stars(ty); let ref = !!opt('&'), name = '', d;
      if (isOp('(') && isOp('*', 1)) { nx(); nx(); name = nx().v; eat(')'); eat('('); const ps = params(); ty = {k: 'fn', ret: ty, params: ps}; }
      else if (pk().t === 'id') name = nx().v;
      while (opt('[')) { if (!isOp(']')) expr(); eat(']'); ty = P(ty); }
      if (opt('=')) d = asgE(); L.push({ty, name, ref, c: !!q.const, d});
    } while (opt(',')); eat(')'); return L;
  }
  /* expressions */
  const expr = () => { let e = asgE(); while (isOp(',')) { const l = nx().line; e = {n: 'comma', a: e, b: asgE(), line: l}; } return e; };
  const asgE = () => { const c = condE(); const t = pk(); if (t.t === 'op' && ASG.has(t.v)) { nx(); return {n: 'asg', op: t.v, a: c, b: isOp('{') ? initList() : asgE(), line: t.line}; } return c; };
  const condE = () => { const c = binE(1); if (isOp('?')) { const l = nx().line, a = expr(); eat(':'); return {n: 'cond', c, a, b: asgE(), line: l}; } return c; };
  const binE = m => { let a = unE(); for (;;) { const t = pk(), q = t.t === 'op' && BINP[t.v]; if (!q || q < m) return a; nx(); a = {n: 'bin', op: t.v, a, b: binE(q + 1), line: t.line}; } };
  const unE = () => {
    const t = pk();
    if (t.t === 'op') {
      if (['!', '~', '-', '+', '*', '&'].includes(t.v)) { nx(); return {n: 'un', op: t.v, a: unE(), line: t.line}; }
      if (t.v === '++' || t.v === '--') { nx(); return {n: 'inc', op: t.v, pre: 1, a: unE(), line: t.line}; }
      if (t.v === '(' && isType(1)) { const s = p; nx(); try { const ty = typeName(); if (isOp(')')) { nx(); return {n: 'cast', ty, a: unE(), line: t.line}; } } catch (e) { if (!(e instanceof CErr)) throw e; } p = s; }
    }
    if (isId('sizeof')) { nx(); if (isOp('(') && isType(1)) { nx(); let ty = typeName(); eat(')'); return {n: 'sizeof', ty, line: t.line}; } return {n: 'sizeof', a: unE(), line: t.line}; }
    if (isId('new')) { nx(); const {ty} = baseType(); let args = []; if (opt('[')) { const s = expr(); eat(']'); return {n: 'newa', ty, s, line: t.line}; } if (opt('(')) args = argList(); return {n: 'new', ty, args, line: t.line}; }
    return postE(primE());
  };
  const argList = () => { const L = []; if (opt(')')) return L; do L.push(isOp('{') ? initList() : asgE()); while (opt(',')); eat(')'); return L; };
  const initList = () => { const l = eat('{').line, L = []; while (!isOp('}')) { let nm; if (isOp('.') && pk(1).t === 'id' && isOp('=', 2)) { nx(); nm = nx().v; nx(); } const e = isOp('{') ? initList() : asgE(); if (nm) e.des = nm; L.push(e); if (!opt(',')) break; } eat('}'); return {n: 'init', L, line: l}; };
  function primE() {
    const t = nx();
    if (t.t === 'num') return {n: 'num', v: t.v, ty: t.f ? TY[t.f] : t.ll || t.v > 4294967295 ? TY[t.u ? 'u64' : 'i64'] : t.u || t.v > 2147483647 ? TY.u32 : TY.i32, line: t.line};
    if (t.t === 'chr') return {n: 'num', v: t.v, ty: TY.char, line: t.line};
    if (t.t === 'str') { let v = t.v; while (pk().t === 'str') v += nx().v; return {n: 'str', v, line: t.line}; }
    if (t.t === 'op') {
      if (t.v === '(') { const e = expr(); eat(')'); return {n: 'par', a: e, line: t.line}; }
      if (t.v === '[') { while (!isOp(']')) { if (pk().t === 'eof') err('วงเล็บ ] ไม่ครบ'); nx(); } nx(); const ps = opt('(') ? params() : []; if (opt('->')) typeName(); return {n: 'lambda', ps, body: block(), line: t.line}; }
      if (t.v === '{') { p--; return initList(); }
    }
    if (t.t === 'id') {
      if (t.v === 'true' || t.v === 'false') return {n: 'num', v: t.v === 'true' ? 1 : 0, ty: TY.bool, line: t.line};
      if (t.v === 'nullptr' || t.v === 'NULL') return {n: 'null', line: t.line}; if (t.v === 'this') return {n: 'this', line: t.line};
      if (/^(static|reinterpret|const|dynamic)_cast$/.test(t.v)) { eat('<'); const ty = typeName(); eat('>'); eat('('); const a = expr(); eat(')'); return {n: 'cast', ty, a, line: t.line}; }
      if (t.v === 'std' && opt('::')) return primE();
      p--; if (isType() && !isOp('::', 1)) { const {ty} = baseType(); if (opt('(')) return {n: 'ctor', ty, args: argList(), line: t.line}; if (isOp('{')) return {n: 'ctor', ty, args: initList().L, br: 1, line: t.line}; err(`ใช้ชนิดข้อมูล "${t.v}" ตรงนี้ไม่ได้`, t); } p++;
      if (KW.has(t.v)) err(`วางคำสั่ง "${t.v}" ตรงนี้ไม่ได้`, t);
      let nm = t.v; while (isOp('::')) { nx(); nm += '::' + nx().v; } return {n: 'id', v: nm, line: t.line};
    }
    if (t.t === 'eof') err('โปรแกรมจบก่อนเขียนครบ ตรวจปีกกา } และวงเล็บ )', toks.at(-1)); err(`ไม่คาดว่าจะเจอ ${show(t)} ตรงนี้`, t);
  }
  function postE(e) { for (;;) { const t = pk(); if (t.t !== 'op') return e; if (t.v === '(') { nx(); e = {n: 'call', f: e, args: argList(), line: t.line}; } else if (t.v === '[') { nx(); const i = expr(); eat(']'); e = {n: 'idx', a: e, i, line: t.line}; } else if (t.v === '.' || t.v === '->') { nx(); const m = nx(); if (m.t !== 'id') err(`หลัง ${t.v} ต้องเป็นชื่อฟังก์ชันหรือตัวแปร`, m); e = {n: 'mem', a: e, m: m.v, ar: t.v === '->', line: m.line}; } else if (t.v === '++' || t.v === '--') { nx(); e = {n: 'inc', op: t.v, a: e, line: t.line}; } else return e; } }
  /* statements */
  const block = () => { const o = eat('{'), L = []; while (!isOp('}')) { if (pk().t === 'eof') err('ปีกกา { ที่เปิดไว้บรรทัดนี้ไม่มี } ปิด', o); L.push(stmt()); } nx(); return {n: 'block', L, line: o.line}; };
  const cond = w => { if (!isOp('(')) err(`หลัง ${w} ต้องมีวงเล็บ (`); nx(); const e = isType() && !isOp('(', 1) ? decl(false, true) : expr(); eat(')'); return e; };
  function stmt() {
    const t = pk(), line = t.line;
    if (isOp('{')) return block(); if (opt(';')) return {n: 'empty', line};
    if (t.t === 'id') switch (t.v) {
      case 'if': { nx(); if (isId('constexpr')) nx(); const c = cond('if'), a = stmt(); let b; if (isId('else')) { nx(); b = stmt(); } return {n: 'if', c, a, b, line}; }
      case 'else': err('else ไม่มี if คู่กัน ตรวจปีกกาหรือ ; ก่อนหน้า');
      case 'while': { nx(); const c = cond('while'); return {n: 'while', c, a: stmt(), line}; }
      case 'do': { nx(); const a = stmt(); if (!isId('while')) err('do ต้องปิดท้ายด้วย while (...)'); nx(); const c = cond('while'); eat(';'); return {n: 'do', c, a, line}; }
      case 'for': { nx(); eat('('); let i = null, c = null, s = null;
        if (isType()) { const sv = p, {ty} = baseType(), y = stars(ty), ref = !!opt('&'); if (pk().t === 'id' && isOp(':', 1)) { const nm = nx().v; nx(); const e = expr(); eat(')'); return {n: 'forr', ty: y, ref, nm, e, a: stmt(), line}; } p = sv; i = decl(); } else if (!opt(';')) { i = {n: 'expr', e: expr(), line}; eat(';'); }
        if (!isOp(';')) c = expr(); eat(';'); if (!isOp(')')) s = expr(); eat(')'); return {n: 'for', i, c, s, a: stmt(), line}; }
      case 'switch': { nx(); const e = cond('switch'); eat('{'); const C = []; while (!opt('}')) { if (pk().t === 'eof') err('switch ไม่มี } ปิด', t); if (isId('case')) { nx(); const v = condE(); eat(':'); C.push({v, L: []}); } else if (isId('default')) { nx(); eat(':'); C.push({v: null, L: []}); } else { if (!C.length) err('ใน switch ต้องเริ่มด้วย case'); C.at(-1).L.push(stmt()); } } return {n: 'switch', e, C, line}; }
      case 'break': nx(); eat(';'); return {n: 'break', line}; case 'continue': nx(); eat(';'); return {n: 'continue', line};
      case 'return': { nx(); let e = null; if (!isOp(';')) e = isOp('{') ? initList() : expr(); eat(';'); return {n: 'ret', e, line}; }
      case 'goto': err('โต๊ะทดลองนี้ไม่รองรับ goto'); case 'delete': { nx(); if (opt('[')) eat(']'); const e = expr(); eat(';'); return {n: 'expr', e: {n: 'comma', a: e, b: {n: 'num', v: 0, ty: TY.i32, line}, line}, line}; }
      case 'struct': case 'enum': case 'typedef': case 'using': case 'class': { const d = top(); return Array.isArray(d) ? {n: 'multi', L: d, line} : d; }
    }
    if (isType() && !isOp('(', 1) && !isOp('::', 1) && !(isOp('{', 1))) return decl();
    const e = expr(); if (e.n === 'id' && pk().t === 'id') throw new CErr(`ไม่รู้จัก "${e.v}" ถ้าเป็นชนิดข้อมูลให้ตรวจตัวสะกดหรือ #include`, e.line); eat(';'); return {n: 'expr', e, line};
  }
  function decl(glob, inCond) { const line = pk().line, {ty, q} = baseType(); return declRest(ty, q, line, glob, inCond); }
  function declRest(bt, q, line, glob, inCond) {
    const D = []; 
    do {
      let ty = stars(bt), ref = !!opt('&'), nm;
      if (isOp('(') && isOp('*', 1)) { nx(); nx(); nm = nx(); eat(')'); eat('('); ty = {k: 'fn', ret: ty, params: params()}; } else nm = nx();
      if (nm.t !== 'id' || KW.has(nm.v)) err(`ต้องเป็นชื่อตัวแปร แต่เจอ ${show(nm)}`, nm);
      if (types.has(nm.v) && NAMED[nm.v]) err(`"${nm.v}" เป็นชื่อชนิดข้อมูล ใช้เป็นชื่อตัวแปรไม่ได้`, nm);
      const dims = []; while (opt('[')) { dims.push(isOp(']') ? null : condE()); eat(']'); } for (let k = dims.length - 1; k >= 0; k--) ty = {k: 'arr', to: ty, n: dims[k]};
      let init = null, args = null;
      if (opt('=')) init = isOp('{') ? initList() : asgE(); else if (isOp('{') && !inCond) init = initList(); else if (isOp('(')) { nx(); args = argList(); if (isOp('{') && !inCond) throw new CErr(`ปีกกา } ปิดไม่ครบก่อนถึงฟังก์ชัน ${nm.v}() ตรวจฟังก์ชันที่อยู่เหนือบรรทัดนี้`, nm.line); }
      D.push({nm: nm.v, ty, ref, init, args, line: nm.line, q});
    } while (opt(','));
    if (!inCond) { if (pk().t === 'id' && !isOp(';')) { const t = pk(); if (t.line === (toks[p - 1] || t).line) throw new CErr(`ลืมเครื่องหมาย ; หรือเขียนชื่อผิดก่อน ${show(t)}`, t.line); } eat(';'); }
    return {n: 'decl', D, line};
  }
  const enumBody = (cls, name) => { const E = []; eat('{'); while (!isOp('}')) { const id = nx(); let v = null; if (opt('=')) v = condE(); E.push({nm: id.v, v}); if (!opt(',')) break; } eat('}'); return {n: 'enum', E, cls, name}; };
  function structBody(name, line) {
    let base = null; if (opt(':')) { while (isId('public') || isId('private')) nx(); base = nx().v; }
    const S = {n: 'struct', name, base, F: [], M: [], line}; types.set(name, {k: 'struct', name}); eat('{');
    while (!opt('}')) {
      if (pk().t === 'eof') err(`struct/class ${name} ไม่มี } ปิด`, {line});
      if (['public', 'private', 'protected'].includes(pk().v)) { nx(); eat(':'); continue; } if (opt(';')) continue;
      const l = pk().line;
      if (isOp('~')) { nx(); nx(); eat('('); eat(')'); isOp('{') ? block() : eat(';'); continue; }
      if (isId(name) && isOp('(', 1)) { nx(); nx(); const ps = params(), il = ctorInit(); S.M.push({nm: '$ctor', ps, il, body: isOp('{') ? block() : (eat(';'), null), ret: TY.void, line: l}); continue; }
      const {ty: bt, q} = baseType(), sv = p, ty = stars(bt), rf = opt('&');
      if (pk().t === 'id' && isOp('(', 1) && (isOp(')', 2) || isType(2))) { const nm = nx().v; nx(); const ps = params(); while (isId('const')) nx(); if (opt('=')) { nx(); eat(';'); continue; } S.M.push({nm, ps, ret: ty, body: isOp('{') ? block() : (eat(';'), null), line: l}); continue; }
      p = sv; S.F.push(...declRest(bt, q, l).D);
    }
    return S;
  }
  const ctorInit = () => { const L = []; if (opt(':')) do { const nm = nx().v; const a = isOp('{') ? initList().L : (eat('('), argList()); L.push({nm, a}); } while (opt(',')); return L; };
  function top() {
    const t = pk(), line = t.line;
    if (opt(';')) return []; if (isId('using')) { nx(); if (isId('namespace')) { nx(); nx(); eat(';'); return []; } const nm = nx().v; eat('='); types.set(nm, typeName()); eat(';'); return []; }
    if (isId('template')) err('โต๊ะทดลองนี้ไม่รองรับ template');
    if (isId('typedef')) { nx(); if ((isId('struct') || isId('enum')) && (isOp('{', 1) || isOp('{', 2))) { const k = nx().v, l0 = line; let nm = pk().t === 'id' ? nx().v : null; if (k === 'enum') { const e = enumBody(false, nm); const a = nx().v; types.set(a, TY.i32); if (nm) types.set(nm, TY.i32); eat(';'); return [e]; } // typedef struct {...} Name;
        let d = 0, k2 = p; do { if (toks[k2]?.v === '{' && toks[k2].t === 'op') d++; if (toks[k2]?.v === '}' && toks[k2].t === 'op') d--; k2++; } while (d && k2 < toks.length); const alias = toks[k2]?.v; const S = structBody(alias, l0); if (nm) types.set(nm, types.get(alias)); nx(); eat(';'); return [S]; }
      const {ty} = baseType(); let y = stars(ty); if (opt('(')) { opt('*'); const nm = nx().v; eat(')'); eat('('); types.set(nm, {k: 'fn', ret: y, params: params()}); } else types.set(nx().v, y); eat(';'); return []; }
    if (isId('enum') && !(types.has(pk(1).v) && !isOp('{', 2) && !isOp(':', 2))) { nx(); let c = false; if (isId('class') || isId('struct')) { nx(); c = true; } const nm = pk().t === 'id' ? nx().v : null; if (opt(':')) baseType(); if (nm) types.set(nm, TY.i32); const e = enumBody(c, nm); if (!isOp(';')) return [e, declRest(TY.i32, {}, line, true)]; eat(';'); return [e]; }
    if ((isId('struct') || isId('class') || isId('union')) && pk(1).t === 'id' && (isOp('{', 2) || isOp(':', 2) || isOp(';', 2))) { nx(); const nm = nx().v; if (opt(';')) { types.set(nm, {k: 'struct', name: nm}); return []; } const S = structBody(nm, line); if (isOp(';')) { nx(); return [S]; } if (pk().t !== 'id') err(`หลัง } ของ ${nm} ต้องมี ;`, toks[p - 1]); return [S, declRest(types.get(nm), {}, line, true)]; }
    if (t.t === 'eof') return []; if (isOp('}')) err('มีปีกกา } เกินมา');
    if (t.t === 'id' && types.has(t.v) && isOp('::', 1) && pk(2).v === t.v) { nx(); nx(); nx(); eat('('); const ps = params(), il = ctorInit(); return [{n: 'meth', cls: t.v, nm: '$ctor', ps, il, ret: TY.void, body: block(), line}]; }
    if (!isType()) { if (['if', 'for', 'while', 'switch', 'do', 'return'].includes(t.v)) err(`คำสั่ง ${t.v} ต้องอยู่ภายในฟังก์ชัน เช่น setup() หรือ loop() ตรวจว่าปีกกา } ปิดเร็วไปหรือไม่`); if (t.t === 'id' && (isOp('(', 1) || isOp('.', 1) || isOp('=', 1))) err(`คำสั่ง "${t.v}" ต้องอยู่ภายในฟังก์ชัน หรือลืมชนิดข้อมูลข้างหน้า`); err(`ไม่รู้จักชนิดข้อมูล ${show(t)} ตรวจตัวสะกดหรือ #include`); }
    const {ty: bt, q} = baseType(), sv = p, ret = stars(bt); opt('&');
    if (pk().t === 'id' && isOp('::', 1) && pk(2).t === 'id' && isOp('(', 3)) { const cls = nx().v; nx(); const nm = nx().v; nx(); const ps = params(); while (isId('const')) nx(); return [{n: 'meth', cls, nm, ps, ret, body: block(), line}]; }
    if (pk().t === 'id' && isOp('(', 1) && (isOp(')', 2) || isType(2) && !isOp('(', 3))) { const nm = nx(); nx(); const ps = params(); if (opt(';')) return [{n: 'proto', nm: nm.v, ps, ret, line}]; if (!isOp('{')) err(`ฟังก์ชัน ${nm.v}() ต้องตามด้วยปีกกา {`); return [{n: 'func', nm: nm.v, ps, ret, body: block(), line}]; }
    p = sv; return [declRest(bt, q, line, true)];
  }
  const A = []; while (p < toks.length) A.push(...top()); return A;
}

/* ---------- code generator ---------- */
const WR = {i8: c => `(${c}<<24>>24)`, u8: c => `(${c}&255)`, i16: c => `(${c}<<16>>16)`, u16: c => `(${c}&65535)`, i32: c => `(${c}|0)`, u32: c => `(${c}>>>0)`, i64: c => `Math.trunc(${c})`, u64: c => `Math.trunc(${c})`};
const kd = t => (t.s ? 'i' : 'u') + t.b;
const fits = (f, t) => f.k === 'bool' || (f.s === t.s ? f.b <= t.b : !f.s && f.b < t.b);
function common(a, b) { if (a.k === 'any' || b.k === 'any') return TY.dbl; if (a.k === 'dbl' || b.k === 'dbl') return TY.dbl; if (a.k === 'flt' || b.k === 'flt') return TY.flt; const pr = t => t.k === 'bool' || t.b < 32 ? TY.i32 : t; a = pr(a); b = pr(b); if (a.b !== b.b) return a.b > b.b ? a : b; return a.s ? b : a; }
const sizeOf = t => t.k === 'int' ? t.b / 8 : t.k === 'bool' ? 1 : t.k === 'dbl' ? 8 : t.k === 'arr' ? (t.len || 0) * sizeOf(t.to) : t.k === 'str' ? 16 : t.k === 'struct' ? (t.size || 4) : 4;
const tag = t => t.k === 'int' ? (t.ch ? 'c' : 'i') : t.k === 'bool' ? 'i' : t.k === 'flt' || t.k === 'dbl' ? 'f' : t.k === 'any' ? 'a' : 's';

function gen(ast, L) {
  const structs = new Map(), funcs = new Map(), warns = []; let scopes = [new Map()], fn = null, uid = 0, statics = [], curStruct = null;
  const err = (m, e) => { throw new CErr(m, e?.line); };
  const look = n => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(n)) return scopes[i].get(n); };
  const def = (n, v) => scopes.at(-1).set(n, v);
  const tmp = () => { const t = `t${++uid}`; fn.tmps.push(t); return t; };
  const withFn = (f, cb) => { const o = fn; fn = f; fn.tmps = []; const c = cb(); const d = fn.tmps.length ? `let ${fn.tmps.join()};` : ''; fn = o; return d + c; };
  const field = (s, n) => { for (let S = structs.get(s); S; S = structs.get(S.base)) { const f = S.fields.get(n); if (f) return f; } };
  const method = (s, n) => { for (let S = structs.get(s); S; S = structs.get(S.base)) { const f = S.methods.get(n); if (f) return f; } };
  /* แปลงค่าให้เป็นชนิดที่ต้องการ */
  function conv(x, to, e) {
    const f = x.ty; let c = x.c;
    if (to.k === 'any' || to.k === 'auto' || to.k === 'void') return c;
    if (f.k === 'void') err('ฟังก์ชันนี้ไม่คืนค่า (void) จึงนำค่าไปใช้ไม่ได้', e);
    if (to.k === 'bool') return f.k === 'bool' ? c : isPtr(f) || f.k === 'fn' ? `(${c}!=null?1:0)` : f.k === 'cls' || f.k === 'any' ? `($truth(${c})?1:0)` : isNum(f) ? `(${c}?1:0)` : err(`แปลง ${tname(f)} เป็น bool ไม่ได้`, e);
    if (to.k === 'int') { if (isPtr(f)) { if (x.nul) return '0'; err(`นำข้อความหรือพอยน์เตอร์ (${tname(f)}) ไปเก็บใน ${tname(to)} ไม่ได้`, e); } if (f.k === 'str') err(`นำ String ไปเก็บใน ${tname(to)} ไม่ได้ ใช้ .toInt() ก่อน`, e); if (f.k === 'cls') return `${c}.valueOf()`; if (f.k === 'any') return WR[kd(to)](c); if (f.k === 'struct' || f.k === 'fn') err(`แปลง ${tname(f)} เป็น ${tname(to)} ไม่ได้`, e); if (x.lit != null && isInt(f)) { const v = Function('return ' + WR[kd(to)](x.lit))(); return v < 0 ? `(${v})` : `${v}`; } if (isInt(f) && fits(f, to)) return c; if (!isInt(f) && to.b < 32) return WR[kd(to)](`${WR.i32(c)}`); if (!isInt(f) && kd(to) === 'u32') return `$f2u(${c})`; return WR[kd(to)](c); }
    if (to.k === 'flt' || to.k === 'dbl') { if (f.k === 'str') err('นำ String ไปเก็บใน float ไม่ได้ ใช้ .toFloat() ก่อน', e); if (!isNum(f) && f.k !== 'any') err(`แปลง ${tname(f)} เป็น ${tname(to)} ไม่ได้`, e); return to.k === 'flt' && f.k !== 'flt' && !(isInt(f) && f.b < 32) ? x.lit != null ? String(Math.fround(x.lit)) : `Math.fround(${c})` : c; }
    if (to.k === 'str') { if (f.k === 'str') return c; return `new $Str($S(${c},'${tag(f)}'))`; }
    if (to.k === 'ptr') { if (x.nul || (x.lit === 0)) return 'null'; if (f.k === 'str') err('ต้องการ const char* แต่ได้ String ให้เติม .c_str()', e); if (isPtr(f) || f.k === 'any' || f.k === 'fn') return c; if (isNum(f)) err(`นำตัวเลขไปเก็บในพอยน์เตอร์ ${tname(to)} ไม่ได้`, e); return c; }
    if (to.k === 'fn') { if (f.k !== 'fn' && f.k !== 'any' && !x.nul && x.lit !== 0) err('ต้องส่งชื่อฟังก์ชัน (ไม่ใส่วงเล็บ)', e); return x.lit === 0 ? 'null' : c; }
    if (to.k === 'struct' && (f.k !== 'struct')) err(`แปลง ${tname(f)} เป็น ${to.name} ไม่ได้`, e);
    return c;
  }
  const val = (e, to) => { if (e.n === 'init') return initCode(e, to, e.line); return conv(ex(e), to, e); };
  const copy = (c, t, e) => t.k === 'str' ? (/^new /.test(c) ? c : `new $Str(${c}.s)`) : t.k === 'struct' && !(e && (e.n === 'ctor' || e.n === 'call')) ? `${c}.$cp()` : c;
  const bool = e => { while (e.n === 'par') e = e.a; if (e.n === 'asg' && e.op === '=' && !e.w) { e.w = 1; warns.push({line: e.line, m: 'ใช้ = ในเงื่อนไข หมายถึงกำหนดค่า ถ้าต้องการเปรียบเทียบให้ใช้ =='}); } if (e.n === 'bin' && (e.op === '&&' || e.op === '||')) return `(${bool(e.a)}${e.op}${bool(e.b)})`; if (e.n === 'un' && e.op === '!') return `!${bool(e.a)}`; const x = ex(e); if (x.cmp) return x.cmp; if (isPtr(x.ty)) return `(${x.c}!=null)`; if (x.ty.k === 'str') err('ใช้ String เป็นเงื่อนไขโดยตรงไม่ได้ ให้เปรียบเทียบ เช่น s == "on"', e); if (x.ty.k === 'void') err('ฟังก์ชันนี้ไม่คืนค่า ใช้เป็นเงื่อนไขไม่ได้', e); if (x.ty.k === 'cls' || x.ty.k === 'any') return `$truth(${x.c})`; return `(${x.c})`; };
  /* lvalue: {pre, c, ty} */
  function lv(e) {
    switch (e.n) {
      case 'par': return lv(e.a);
      case 'id': { const v = look(e.v); if (v?.konst) err(`"${e.v}" เป็นค่าคงที่ (const) แก้ไขไม่ได้`, e); const x = ex(e); if (x.ty.k === 'fn' && !v) err(`"${e.v}" เป็นฟังก์ชัน กำหนดค่าไม่ได้`, e); return {pre: '', c: x.c, ty: x.ty}; }
      case 'mem': { const o = objOf(e); if (o.ty.k !== 'struct') err('กำหนดค่าให้สมาชิกนี้ไม่ได้', e); const f = field(o.ty.name, e.m) || err(`${o.ty.name} ไม่มีสมาชิกชื่อ "${e.m}"`, e); if (/^[\w$]+$/.test(o.c)) return {pre: '', c: `${o.c}.f_${e.m}`, ty: f.ty}; const t = tmp(); return {pre: `${t}=${o.c},`, c: `${t}.f_${e.m}`, ty: f.ty}; }
      case 'idx': { const a = ex(e.a); if (a.ty.k === 'str') { const t = tmp(), i = tmp(); return {pre: `${t}=${a.c},${i}=${conv(ex(e.i), TY.i32, e)},`, c: `$sc(${t},${i}).v`, ty: TY.char}; } if (!isPtr(a.ty)) err('ใช้ [ ] ได้กับอาร์เรย์เท่านั้น', e); const i = conv(ex(e.i), TY.i32, e.i); if (/^[\w$]+$/.test(a.c)) { const t = tmp(); return {pre: `${t}=$ck(${a.c},${i}),`, c: `${a.c}.a[${t}]`, ty: a.ty.to}; } const t = tmp(), t2 = tmp(); return {pre: `${t}=${a.c},${t2}=$ck(${t},${i}),`, c: `${t}.a[${t2}]`, ty: a.ty.to}; }
      case 'un': if (e.op === '*') { const a = ex(e.a), t = tmp(); if (!isPtr(a.ty)) err('ใช้ * ได้กับพอยน์เตอร์เท่านั้น', e); return {pre: `${t}=${a.c},`, c: `${t}.a[${t}.i]`, ty: a.ty.to}; }
    }
    err('ด้านซ้ายของ = ต้องเป็นตัวแปร', e);
  }
  function ref(e) { // ตัวชี้ไปยังตัวแปร
    while (e.n === 'par') e = e.a;
    if (e.n === 'id') { const v = look(e.v); if (v?.ref && !isObj(v.ty)) return {c: v.p, ty: P(v.ty)}; }
    if (e.n === 'idx') { const a = ex(e.a); if (isPtr(a.ty) && !isObj(a.ty.to)) return {c: `$pa(${a.c},${conv(ex(e.i), TY.i32, e)})`, ty: P(a.ty.to)}; if (isPtr(a.ty)) return {c: `$pa(${a.c},${conv(ex(e.i), TY.i32, e)})`, ty: P(a.ty.to)}; }
    if (e.n === 'un' && e.op === '*') return ex(e.a);
    const x = ex(e); if (x.ty.k === 'fn') return x; if (isObj(x.ty)) return {c: `$po(${x.c})`, ty: P(x.ty)}; if (x.ty.k === 'arr') return {c: x.c, ty: P(x.ty)};
    if (x.ty.k === 'any') return x;
    if (e.n === 'mem') { const o = objOf(e); return {c: `new $Ptr(${o.c},'f_${e.m}')`, ty: P(x.ty)}; }
    if (e.n === 'id') return {c: `$ref(()=>${x.c},v=>${x.c}=v)`, ty: P(x.ty)}; err('หาที่อยู่ (&) ของค่านี้ไม่ได้', e);
  }
  function objOf(e) { // วัตถุทางซ้ายของ . หรือ ->
    if (e.a.n === 'this') return {c: '$this', ty: {k: 'struct', name: curStruct}};
    const a = ex(e.a); if (e.ar) { if (a.ty.k === 'any') return a; if (!isPtr(a.ty)) err(`"${src(e.a)}" ไม่ใช่พอยน์เตอร์ ให้ใช้ . แทน ->`, e); return {c: `$dr(${a.c})`, ty: a.ty.to}; }
    if (isPtr(a.ty)) err(isCh(a.ty) ? 'ข้อความแบบ char* ไม่มีฟังก์ชันนี้ ให้ครอบด้วย String(...)' : 'ตัวแปรนี้เป็นพอยน์เตอร์ ให้ใช้ -> แทน .', e); return a;
  }
  const src = e => e.n === 'id' ? e.v : e.n === 'mem' ? src(e.a) + (e.ar ? '->' : '.') + e.m : e.n === 'call' ? src(e.f) + '()' : '…';
  const near = (n, pool) => { const d = (a, b) => { const D = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let q = D[0]; D[0] = i; for (let j = 1; j <= b.length; j++) { const t = D[j]; D[j] = Math.min(D[j] + 1, D[j - 1] + 1, q + (a[i - 1] === b[j - 1] ? 0 : a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? .3 : 1)); q = t; } } return D[b.length]; }; let best = null, bd = 2.6; for (const c of pool) { const k = d(n, c); if (k < bd && k < n.length / 2) { bd = k; best = c; } } return best ? ` หมายถึง "${best}" หรือไม่` : ''; };
  const pool = () => [...scopes.flatMap(s => [...s.keys()]), ...funcs.keys(), ...Object.keys(L.fn), ...Object.keys(L.konst), ...Object.keys(L.obj)];
  /* expression -> {c, ty, lit?, cmp?} */
  function ex(e) {
    switch (e.n) {
      case 'num': return {c: e.v < 0 ? `(${e.v})` : String(e.ty.k === 'flt' ? Math.fround(e.v) : e.v), ty: e.ty, lit: e.v};
      case 'str': return {c: `$L(${lit(e.v)})`, ty: {k: 'arr', to: TY.char, len: e.v.length + 1, isLit: 1}};
      case 'null': return {c: 'null', ty: P(TY.void), nul: 1};
      case 'par': { const x = ex(e.a); return {...x, c: `(${x.c})`}; }
      case 'comma': { const a = ex(e.a), b = ex(e.b); return {c: `(${a.c},${b.c})`, ty: b.ty}; }
      case 'this': return {c: '$po($this)', ty: P({k: 'struct', name: curStruct})};
      case 'id': {
        const v = look(e.v); if (v) { if (v.lit != null) return {c: v.lit < 0 ? `(${v.lit})` : String(v.lit), ty: v.ty, lit: v.lit}; return {c: v.js, ty: v.ty}; }
        if (curStruct) { const f = field(curStruct, e.v); if (f) return {c: `$this.f_${e.v}`, ty: f.ty}; }
        if (funcs.has(e.v)) { const f = funcs.get(e.v)[0]; return {c: `u_${e.v}`, ty: {k: 'fn', ret: f.ret, params: f.ps}}; }
        const o = L.obj[e.v]; if (o) return {c: `$O.${e.v}`, ty: {k: 'cls', name: o}};
        if (e.v in L.konst) { const k = L.konst[e.v]; if (typeof k === 'number') return {c: k < 0 ? `(${k})` : String(k), ty: Number.isInteger(k) ? (k > 2147483647 ? TY.u32 : TY.i32) : TY.dbl, lit: k}; if (typeof k === 'string') return {c: `$L(${lit(k)})`, ty: {k: 'arr', to: TY.char, len: k.length + 1}}; return {c: `$K.${e.v}`, ty: k.ty || TY.any}; }
        if (L.fn[e.v]) return {c: `$N.${e.v}`, ty: {k: 'fn', ret: TY.any, params: [], nat: 1}};
        err(`ไม่รู้จัก "${e.v}" ยังไม่ได้ประกาศตัวแปรหรือสะกดผิด${near(e.v, pool())}`, e);
      }
      case 'un': {
        if (e.op === '!') { const c = `!${bool(e.a)}`; return {c: `(${c}?1:0)`, ty: TY.bool, cmp: `(${c})`}; }
        if (e.op === '&') return ref(e.a);
        if (e.op === '*') { const a = ex(e.a); if (!isPtr(a.ty)) err('ใช้ * ได้กับพอยน์เตอร์เท่านั้น', e); return {c: `$rd(${a.c},0)`, ty: a.ty.to}; }
        const a = ex(e.a); if (!isNum(a.ty) && a.ty.k !== 'any') err(`ใช้ ${e.op} กับ ${tname(a.ty)} ไม่ได้`, e); const t = common(a.ty, a.ty);
        if (a.lit != null && e.op === '-') { const v = isInt(t) ? Function('return ' + WR[kd(t)](`(-${a.lit})`))() : -a.lit; return {c: `(${Object.is(v, -0) ? '-0' : v})`, ty: t, lit: v}; }
        return {c: e.op === '+' ? a.c : isInt(t) ? WR[kd(t)](`(${e.op}${a.c})`) : e.op === '~' ? err('ใช้ ~ กับจำนวนเต็มเท่านั้น', e) : `(-${a.c})`, ty: t};
      }
      case 'inc': { const l = lv(e.a), one = e.op[0]; if (isPtr(l.ty)) { const t = tmp(); return {c: `(${l.pre}${t}=${l.c},${l.c}=$pa(${t},${one}1),${e.pre ? l.c : t})`, ty: l.ty}; } if (!isNum(l.ty)) err(`ใช้ ${e.op} กับ ${tname(l.ty)} ไม่ได้`, e); const nv = conv({c: `(${l.c}${one}1)`, ty: isInt(l.ty) ? TY.dbl : TY.dbl}, l.ty.k === 'bool' ? TY.i32 : l.ty, e); if (e.pre) return {c: `(${l.pre}${l.c}=${nv})`, ty: l.ty}; const t = tmp(); return {c: `(${l.pre}${t}=${l.c},${l.c}=${nv},${t})`, ty: l.ty}; }
      case 'bin': return bin(e.op, e);
      case 'asg': return asg(e);
      case 'cond': { const c = bool(e.c), a = ex(e.a), b = ex(e.b); let ty = a.ty; if (isNum(a.ty) && isNum(b.ty)) ty = a.ty.k === b.ty.k && a.ty.b === b.ty.b && a.ty.s === b.ty.s ? a.ty : common(a.ty, b.ty); else if (a.ty.k === 'str' || b.ty.k === 'str') ty = TY.str; else if (isPtr(a.ty) || isPtr(b.ty)) ty = isPtr(a.ty) && !a.nul ? P(a.ty.to) : isPtr(b.ty) ? P(b.ty.to) : b.ty; return {c: `(${c}?${conv(a, ty, e)}:${conv(b, ty, e)})`, ty}; }
      case 'idx': { const a = ex(e.a), i = conv(ex(e.i), TY.i32, e.i); if (a.ty.k === 'str') return {c: `$sc(${a.c},${i}).v`, ty: TY.char}; if (a.ty.k === 'any') return {c: `${a.c}[${i}]`, ty: TY.any}; if (a.ty.k === 'cls') return {c: `${a.c}.at(${i})`, ty: TY.i32}; if (!isPtr(a.ty)) err('ใช้ [ ] ได้กับอาร์เรย์เท่านั้น', e); return {c: `$rd(${a.c},${i})`, ty: a.ty.to}; }
      case 'mem': { const o = objOf(e); if (o.ty.k === 'struct') { const f = field(o.ty.name, e.m); if (f) return {c: `${o.c}.f_${e.m}`, ty: f.ty}; if (method(o.ty.name, e.m)) err(`เรียกฟังก์ชัน ${e.m} ต้องมีวงเล็บ ()`, e); err(`${o.ty.name} ไม่มีสมาชิกชื่อ "${e.m}"`, e); } if (o.ty.k === 'any') return {c: `${o.c}.${e.m}`, ty: TY.any}; err(`เรียก ${src(e)} ต้องมีวงเล็บ ()`, e); }
      case 'cast': { const x = ex(e.a); if (isPtr(e.ty) || e.ty.k === 'any') return {c: x.lit === 0 ? 'null' : x.c, ty: e.ty}; if (isPtr(x.ty) && isInt(e.ty)) return {c: '1070000000', ty: e.ty}; return {c: conv(x, e.ty, e), ty: e.ty}; }
      case 'sizeof': { const t = e.ty || ex(e.a).ty; return {c: `${t.k === 'struct' ? ssize(t.name) : szf(t)}`, ty: TY.u32}; }
      case 'ctor': return ctor(e.ty, e.args, e);
      case 'new': { const x = ctor(e.ty, e.args, e); return {c: isObj(e.ty) ? `$po(${x.c})` : `new $Ptr([${x.c}],0)`, ty: P(e.ty)}; }
      case 'newa': return {c: mkArr({k: 'arr', to: e.ty}, `${conv(ex(e.s), TY.i32, e)}`), ty: P(e.ty)};
      case 'lambda': return lambda(e);
      case 'call': return call(e);
      case 'init': err('ใช้ { } ตรงนี้ไม่ได้', e);
    }
    err('โต๊ะทดลองนี้ไม่รองรับรูปแบบนี้', e);
  }
  const lit = s => JSON.stringify(s).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const ssize = n => { let s = 0; for (let S = structs.get(n); S; S = structs.get(S.base)) for (const f of S.fields.values()) s += f.ty.k === 'struct' ? ssize(f.ty.name) : szf(f.ty); return s; };
  const szf = t => t.k === 'arr' ? (t.len || 0) * (t.to.k === 'struct' ? ssize(t.to.name) : szf(t.to)) : sizeOf(t);
  function bin(op, e, A, B) {
    if (op === '&&' || op === '||') { const c = `(${bool(e.a)}${op}${bool(e.b)})`; return {c: `(${c}?1:0)`, ty: TY.bool, cmp: c}; }
    const a = A || ex(e.a), b = B || ex(e.b), cmp = BINP[op] === 6 || BINP[op] === 7; const bo = c => ({c: `(${c}?1:0)`, ty: TY.bool, cmp: `(${c})`});
    if (a.ty.k === 'void' || b.ty.k === 'void') err('ฟังก์ชันที่ไม่คืนค่า (void) นำมาคำนวณไม่ได้', e);
    if (a.ty.k === 'str' || b.ty.k === 'str') { const s = x => x.ty.k === 'str' ? `${x.c}.s` : `$S(${x.c},'${tag(x.ty)}')`; if (op === '+') return {c: `new $Str(${s(a)}+${s(b)})`, ty: TY.str}; if (cmp) return bo(`${s(a)}${op === '==' ? '===' : op === '!=' ? '!==' : op}${s(b)}`); err(`ใช้ ${op} กับ String ไม่ได้`, e); }
    if (isPtr(a.ty) || isPtr(b.ty) || a.ty.k === 'fn' || b.ty.k === 'fn') {
      if (cmp) { if (isCh(a.ty) && isCh(b.ty) && (a.ty.isLit || b.ty.isLit)) warns.push({line: e.line, m: 'เปรียบเทียบข้อความแบบ char* ด้วย == จะเทียบที่อยู่ ให้ใช้ strcmp() หรือ String'}); return bo(op === '==' ? `$pe(${a.c},${b.lit === 0 ? 'null' : b.c})` : op === '!=' ? `!$pe(${a.c},${b.lit === 0 ? 'null' : b.c})` : `$pd(${a.c},${b.c})${op}0`); }
      if (op === '-' && isPtr(a.ty) && isPtr(b.ty)) return {c: `$pd(${a.c},${b.c})`, ty: TY.i32};
      if (op === '+' && isCh(a.ty) && isCh(b.ty)) err('ต่อข้อความ "..." + "..." ตรงๆ ไม่ได้ ให้ครอบตัวแรกด้วย String("...")', e);
      if ((op === '+' || op === '-') && isPtr(a.ty) && isInt(b.ty)) { if (a.ty.isLit) warns.push({line: e.line, m: 'บวกตัวเลขกับข้อความ "..." ไม่ได้ต่อข้อความ ให้ใช้ String("...") + ตัวเลข'}); return {c: `$pa(${a.c},${op}${b.c})`, ty: P(a.ty.to)}; }
      if (op === '+' && isInt(a.ty) && isPtr(b.ty)) return {c: `$pa(${b.c},${a.c})`, ty: P(b.ty.to)}; err(`ใช้ ${op} กับ ${tname(a.ty)} และ ${tname(b.ty)} ไม่ได้`, e);
    }
    if (a.ty.k === 'cls' || b.ty.k === 'cls') { if (cmp) return bo(`$S(${a.c},'${tag(a.ty)}')${op}$S(${b.c},'${tag(b.ty)}')`); err(`ใช้ ${op} กับ ${tname(a.ty)} ไม่ได้`, e); }
    if ([a, b].some(x => x.ty.k === 'struct')) err(`ใช้ ${op} กับ struct ไม่ได้`, e);
    if (op === '<<' || op === '>>') { if (!(isInt(a.ty) || a.ty.k === 'any') || !(isInt(b.ty) || b.ty.k === 'any')) err(`ใช้ ${op} กับจำนวนเต็มเท่านั้น`, e); const t = common(a.ty, TY.i32); if (t.b === 64) return {c: `Math.floor(${a.c}${op === '<<' ? '*' : '/'}2**${b.c})`, ty: t}; return {c: op === '<<' ? WR[kd(t)](`(${a.c}<<${b.c})`) : `(${a.c}${t.s ? '>>' : '>>>'}${b.c})`, ty: t}; }
    const t = common(a.ty, b.ty);
    if (cmp) { let x = a.c, y = b.c; if (isInt(t)) { x = conv(a, t, e); y = conv(b, t, e); if (!t.s && ((a.lit ?? 0) < 0 || (b.lit ?? 0) < 0)) warns.push({line: e.line, m: 'เปรียบเทียบค่า unsigned กับค่าติดลบ ผลจะไม่ตรงกับที่คิด'}); } return bo(`${x}${op}${y}`); }
    if (isInt(t)) {
      const x = conv(a, t, e), y = conv(b, t, e), w = WR[kd(t)];
      if (a.lit != null && b.lit != null && '+-*'.includes(op)) { const v = Function('return ' + w(`(${a.lit}${op}(${b.lit}))`))(); return {c: v < 0 ? `(${v})` : String(v), ty: t, lit: v}; }
      if (op === '+' || op === '-') return {c: w(`(${x}${op}${y})`), ty: t}; if (op === '*') return {c: t.b === 64 ? `(${x}*${y})` : t.s ? `Math.imul(${x},${y})` : `(Math.imul(${x},${y})>>>0)`, ty: t};
      if (op === '/') { if (b.lit === 0) err('หารด้วย 0', e); return {c: w(`$dv(${x},${y})`), ty: t}; } if (op === '%') { if (b.lit === 0) err('หารด้วย 0', e); return {c: `$md(${x},${y})`, ty: t}; }
      return {c: t.b === 64 ? `Number(BigInt(${x})${op}BigInt(${y}))` : w(`(${x}${op}${y})`), ty: t};
    }
    if (op === '%') err('ใช้ % กับจำนวนเต็มเท่านั้น ถ้าเป็นทศนิยมใช้ fmod()', e); if (!'+-*/'.includes(op)) err(`ใช้ ${op} กับเลขทศนิยมไม่ได้`, e);
    const c = `(${a.c}${op}${b.c})`; return {c: t.k === 'flt' ? `Math.fround${c}` : c, ty: t};
  }
  function asg(e) {
    if (e.op === '=') {
      if (e.b.n === 'init') { const l = lv(e.a); if (l.ty.k === 'struct') return {c: `(${l.pre}${l.c}.$set(${initCode(e.b, l.ty, e.line)}))`, ty: l.ty}; err('ใช้ { } กำหนดค่าได้ตอนประกาศเท่านั้น', e); }
      const l = lv(e.a); if (l.ty.k === 'arr') err('กำหนดค่าให้อาร์เรย์ทั้งก้อนด้วย = ไม่ได้ ถ้าเป็นข้อความใช้ strcpy() หรือ String', e); const r = ex(e.b);
      if (l.ty.k === 'str') return {c: `(${l.pre}${l.c}.set($S(${r.c},'${tag(r.ty)}')))`, ty: l.ty}; if (l.ty.k === 'struct') return {c: `(${l.pre}${l.c}.$set(${conv(r, l.ty, e)}))`, ty: l.ty};
      return {c: `(${l.pre}${l.c}=${conv(r, l.ty, e)})`, ty: l.ty};
    }
    const op = e.op.slice(0, -1), l = lv(e.a), r = ex(e.b);
    if (l.ty.k === 'str') { if (op !== '+') err(`ใช้ ${e.op} กับ String ไม่ได้`, e); return {c: `(${l.pre}${l.c}.set(${l.c}.s+$S(${r.c},'${tag(r.ty)}')))`, ty: l.ty}; }
    if (isPtr(l.ty)) return {c: `(${l.pre}${l.c}=$pa(${l.c},${op}(${r.c})))`, ty: l.ty};
    const v = bin(op, e, {c: l.c, ty: l.ty}, r); return {c: `(${l.pre}${l.c}=${conv(v, l.ty, e)})`, ty: l.ty};
  }
  function lambda(e) { const n = `(function*(${e.ps.map((q, i) => 'p' + i).join()}){`; const ob = fn; return {c: n + funcBody({ps: e.ps, body: e.body, ret: TY.any, lam: 1, line: e.line}) + '})', ty: {k: 'fn', ret: TY.any, params: e.ps}}; }
  const argFor = (p, a) => { if (p.ref) { if (isObj(p.ty)) { const x = ex(a); return x.ty.k === p.ty.k ? x.c : conv(x, p.ty, a); } while (a.n === 'par') a = a.a; if (['id', 'idx', 'mem', 'un'].includes(a.n) && !(a.n === 'id' && look(a.v)?.lit != null) && !(a.n === 'un' && a.op !== '*')) { const x = ex(a); if (p.c && isNum(x.ty) && (x.ty.k !== p.ty.k || x.ty.b !== p.ty.b)) return `new $Ptr([${conv(x, p.ty, a)}],0)`; return ref(a).c; } if (!p.c) err('พารามิเตอร์แบบอ้างอิง (&) ต้องส่งตัวแปร', a); return `new $Ptr([${val(a, p.ty)}],0)`; } const c = val(a, p.ty); return isObj(p.ty) && a.n !== 'init' ? copy(c, p.ty, a) : c; };
  const userArgs = (f, args, e, nm) => { const min = f.ps.filter(q => !q.d).length; if (args.length < min || args.length > f.ps.length) err(`${nm}() ต้องการ ${min === f.ps.length ? min : min + ' ถึง ' + f.ps.length} ค่า แต่ส่งมา ${args.length} ค่า`, e); return f.ps.map((q, i) => argFor(q, args[i] || q.d)).join(); };
  const natArg = a => { if (a.n === 'init') err('ใช้ { } ตรงนี้ไม่ได้', a); const x = ex(a); if (isPtr(x.ty) && x.ty.to.k === 'cls') return `$dr(${x.c})`; if (x.ty.k === 'void') err('ฟังก์ชันนี้ไม่คืนค่า จึงส่งต่อไม่ได้', a); return x.c; };
  const printArgs = (args, e) => { if (args.length > 2) err('print รับได้ไม่เกิน 2 ค่า ถ้ามีหลายค่าใช้ Serial.printf()', e); if (!args.length) return `''`; const x = ex(args[0]); if (x.ty.k === 'void') err('ฟังก์ชันนี้ไม่คืนค่า จึงพิมพ์ออกมาไม่ได้', e); return `$S(${x.c},'${tag(x.ty)}'${args[1] ? ',' + ex(args[1]).c : ''})`; };
  const STRM = {length: 'u32', charAt: 'char', setCharAt: 'v', substring: 'S', indexOf: 'i32', lastIndexOf: 'i32', toInt: 'i32', toFloat: 'flt', toDouble: 'dbl', equals: 'bool', equalsIgnoreCase: 'bool', startsWith: 'bool', endsWith: 'bool', compareTo: 'i32', trim: 'v', toLowerCase: 'v', toUpperCase: 'v', replace: 'v', remove: 'v', concat: 'bool', c_str: 'P', isEmpty: 'bool', reserve: 'bool', toCharArray: 'v', getBytes: 'v', begin: 'P', clear: 'v'};
  const rt = s => s === 'v' ? TY.void : s === 'S' ? TY.str : s === 'P' ? CP : s === 'B' ? P(TY.u8) : TY[s] || (L.cls[s] ? {k: 'cls', name: s} : TY.any);
  function call(e) {
    const f = e.f, args = e.args;
    if (f.n === 'mem') {
      const o = objOf(f), m = f.m;
      if (o.ty.k === 'str') { const r = STRM[m]; if (!r) err(`String ไม่มีฟังก์ชัน ${m}()${near(m, Object.keys(STRM))}`, f); const A = args.map(a => { const x = ex(a); return x.ty.k === 'int' && x.ty.ch ? `$S(${x.c},'c')` : m === 'concat' ? `$S(${x.c},'${tag(x.ty)}')` : x.c; }); return {c: `${o.c}.${m}(${A})`, ty: rt(r)}; }
      if (o.ty.k === 'cls') {
        const C = L.cls[o.ty.name]; let spec = C.m[m]; if (spec == null) err(`${src(f.a) === '…' ? o.ty.name : src(f.a)} ไม่มีฟังก์ชัน ${m}()${near(m, Object.keys(C.m))}`, f);
        const g = spec[0] === '*'; if (g) spec = spec.slice(1); let A;
        if (m === 'print' || m === 'println') { A = printArgs(args, e); return {c: `${o.c}.${m}(${A})`, ty: TY.u32}; }
        A = args.map(natArg).join(); const c = `${o.c}.${m}(${A})`; return {c: g ? `(yield* ${c})` : c, ty: rt(spec)};
      }
      if (o.ty.k === 'struct') { const M = method(o.ty.name, m); if (M) return {c: `(yield* ${o.c}.m_${m}(${userArgs(M, args, e, m)}))`, ty: M.ret}; const F = field(o.ty.name, m); if (F?.ty.k === 'fn') return {c: `(yield* ${o.c}.f_${m}(${F.ty.params.map((q, i) => argFor(q, args[i]))}))`, ty: F.ty.ret}; err(`${o.ty.name} ไม่มีฟังก์ชัน ${m}()`, f); }
      if (o.ty.k === 'any') return {c: `${o.c}.${m}(${args.map(natArg)})`, ty: TY.any}; err(`${tname(o.ty)} ไม่มีฟังก์ชัน ${m}()`, f);
    }
    if (f.n === 'id') {
      const nm = f.v, v = look(nm);
      if (!v && curStruct) { const M = method(curStruct, nm); if (M) return {c: `(yield* $this.m_${nm}(${userArgs(M, args, e, nm)}))`, ty: M.ret}; }
      if (!v && funcs.has(nm)) { const F = funcs.get(nm), g = F.find(q => args.length <= q.ps.length && args.length >= q.ps.filter(z => !z.d).length) || F[0]; return {c: `(yield* ${g.js}(${userArgs(g, args, e, nm)}))`, ty: g.ret}; }
      if (!v) {
        const N = L.fn[nm]; if (!N) err(`ไม่รู้จักฟังก์ชัน ${nm}()${near(nm, [...funcs.keys(), ...Object.keys(L.fn)])}`, f);
        let [spec, lo, hi] = N; const g = spec[0] === '*'; if (g) spec = spec.slice(1);
        if (args.length < lo || args.length > hi) err(`${nm}() ต้องการ ${lo === hi ? lo : hi > 50 ? 'อย่างน้อย ' + lo : lo + ' ถึง ' + hi} ค่า แต่ส่งมา ${args.length} ค่า`, e);
        if (spec === '=') { const X = args.map(ex); X.forEach(x => { if (!isNum(x.ty) && x.ty.k !== 'any') err(`${nm}() ใช้กับตัวเลขเท่านั้น`, e); }); const t = nm === 'abs' ? (X[0].ty.k === 'bool' ? TY.i32 : X[0].ty) : X.map(x => x.ty).reduce(common, X[0].ty); return {c: `$N.${nm}(${X.map(x => isInt(t) ? conv(x, t, e) : x.c)})`, ty: t}; }
        if (spec === 'fmt') return {c: `$N.${nm}(${args.map(natArg)})`, ty: TY.i32};
        const intArgs = ['delay', 'map', 'digitalWrite', 'pinMode', 'ledcWrite', 'analogWrite', 'delayMicroseconds', 'dacWrite', 'random', 'vTaskDelay'].includes(nm);
        const A = args.map(a => intArgs ? (y => isNum(y.ty) || y.ty.k === 'any' ? conv(y, y.ty.k === 'int' && !y.ty.s ? TY.u32 : TY.i32, a) : err(`${nm}() ต้องส่งค่าเป็นตัวเลข`, a))(ex(a)) : natArg(a)).join(); const c = `$N.${nm}(${A})`; return {c: g ? `(yield* ${c})` : c, ty: rt(spec)};
      }
    }
    const x = ex(f); if (x.ty.k !== 'fn' && x.ty.k !== 'any') err(`"${src(f)}" ไม่ใช่ฟังก์ชัน เรียกด้วย () ไม่ได้`, e);
    return {c: `(yield* ${x.c}(${args.map((a, i) => x.ty.params?.[i] ? argFor(x.ty.params[i], a) : natArg(a))}))`, ty: x.ty.ret || TY.any};
  }
  function ctor(ty, args, e) {
    if (ty.k === 'str') { if (!args.length) return {c: `new $Str('')`, ty}; const x = ex(args[0]); return {c: `new $Str($S(${x.c},'${tag(x.ty)}'${args[1] ? ',' + ex(args[1]).c : ''})${args[1] && isInt(x.ty) ? '.toLowerCase()' : ''})`, ty}; }
    if (ty.k === 'cls') { const C = L.cls[ty.name]; if (C.min && args.length < C.min) err(`${ty.name} ต้องกำหนดค่าอย่างน้อย ${C.min} ค่าในวงเล็บ เช่น ${C.eg || ''}`, e); return {c: `new $C.${ty.name}(${args.map(natArg)})`, ty}; }
    if (ty.k === 'struct') { const M = ctors(ty.name).length; if (M) { const C = ctors(ty.name), g = C.find(q => args.length <= q.ps.length && args.length >= q.ps.filter(z => !z.d).length) || C[0]; return {c: `(yield* new T_${ty.name}().${g.js}(${userArgs(g, args, e, ty.name)}))`, ty}; } if (args.length) return {c: initCode({n: 'init', L: args, line: e.line}, ty, e.line), ty}; return {c: `new T_${ty.name}()`, ty}; }
    if (!args.length) return {c: zero(ty), ty}; return {c: conv(ex(args[0]), ty, e), ty};
  }
  const ctors = n => structs.get(n).ctors;
  const zero = t => t.k === 'str' ? `new $Str('')` : t.k === 'struct' ? `new T_${t.name}()` : t.k === 'cls' ? `new $C.${t.name}()` : t.k === 'arr' ? mkArr(t) : t.k === 'ptr' || t.k === 'fn' || t.k === 'any' ? 'null' : '0';
  const AK = t => t.k === 'int' && t.b < 64 ? kd(t) : t.k === 'bool' ? 'u8' : t.k === 'flt' ? 'f32' : isNum(t) ? 'f64' : null;
  const mkArr = (t, n = t.len) => { const k = AK(t.to); return k ? `$arr('${k}',${n})` : `$arrF(${n},()=>${zero(t.to)})`; };
  const cint = e => { const x = ex(e); if (x.lit != null) return x.lit; const v = constEval(e); if (v == null) err('ขนาดอาร์เรย์ต้องเป็นค่าคงที่', e); return v; };
  const constEval = e => { if (e.n === 'par') return constEval(e.a); if (e.n === 'num') return e.v; if (e.n === 'id') { const v = look(e.v); return v?.lit ?? v?.cv ?? (typeof L.konst[e.v] === 'number' ? L.konst[e.v] : null); } if (e.n === 'bin') { const a = constEval(e.a), b = constEval(e.b); if (a == null || b == null) return null; try { return Function(`return ${e.op === '/' ? 'Math.trunc' : ''}(${a}${e.op}(${b}))`)() | 0; } catch { return null; } } if (e.n === 'sizeof') { const t = e.ty || ex(e.a).ty; return t.k === 'struct' ? ssize(t.name) : szf(t); } return null; };
  const sizeArr = (t, init) => { if (t.k !== 'arr') return t; let len = t.n ? cint(t.n) : null; if (init?.n === 'init' && len == null) len = init.L.length; if (init?.n === 'str' && len == null) len = init.v.length + 1; if (len == null) len = t.len; if (init?.n === 'init' && len != null && init.L.length > len) err(`กำหนดค่า ${init.L.length} ตัว แต่อาร์เรย์มี ${len} ช่อง`, init); return {k: 'arr', to: sizeArr(t.to, init?.n === 'init' ? init.L[0] : null), len}; };
  function initCode(e, t, line) {
    if (e.n !== 'init') return copy(val(e, t), t, e);
    if (t.k === 'arr') { const n = t.len ?? e.L.length, k = AK(t.to); if (k) return `$arr('${k}',${n},[${e.L.map(x => val(x, t.to))}])`; return `$arrF(${n},()=>${zero(t.to)},[${e.L.map(x => t.to.k === 'arr' && x.n === 'str' ? chArr(x, t.to) : initCode(x, t.to, line))}])`; }
    if (t.k === 'struct') { if (ctors(t.name).length) return ctor(t, e.L, e).c; const F = []; for (let S = structs.get(t.name); S; S = structs.get(S.base)) F.unshift(...S.fields.entries()); if (e.L.length > F.length) err(`${t.name} มี ${F.length} สมาชิก แต่กำหนดค่ามา ${e.L.length}`, e); return `$ini(new T_${t.name}(),{${e.L.map((x, i) => { const [n, f] = x.des ? [x.des, field(t.name, x.des) || err(`${t.name} ไม่มีสมาชิก ${x.des}`, e)] : F[i]; return `f_${n}:${f.ty.k === 'arr' && x.n === 'str' ? chArr(x, f.ty) : initCode(x, f.ty, line)}`; })}})`; }
    if (t.k === 'cls') return ctor(t, e.L, e).c; if (!e.L.length) return zero(t); if (e.L.length === 1) return val(e.L[0], t); err('ค่าใน { } เกินชนิดข้อมูล', e);
  }
  const chArr = (x, t) => { if (t.len != null && x.v.length + 1 > t.len) err(`ข้อความยาว ${x.v.length} ไบต์ ใส่ใน char[${t.len}] ไม่พอ (ต้องเผื่อ 1 ช่องท้าย)`, x); return `$ca(${lit(x.v)},${t.len ?? x.v.length + 1})`; };
  /* declarations */
  function declVar(d, glob) {
    let ty = d.ty, code; const js = `u_${d.nm}`; if (scopes.at(-1).has(d.nm)) err(`ประกาศ "${d.nm}" ซ้ำ`, d); if (ty.k === 'void') err('ประกาศตัวแปรชนิด void ไม่ได้', d);
    if (ty.k === 'arr') { ty = sizeArr(ty, d.init); if (ty.len == null) err(`อาร์เรย์ "${d.nm}" ต้องระบุขนาด`, d); code = d.init ? d.init.n === 'str' ? chArr(d.init, ty) : d.init.n === 'init' ? initCode(d.init, ty, d.line) : err('กำหนดค่าอาร์เรย์ต้องใช้ { }', d) : mkArr(ty); }
    else if (ty.k === 'auto') { if (!d.init) err('auto ต้องกำหนดค่าเริ่มต้น', d); const x = ex(d.init); ty = x.ty.k === 'arr' ? P(x.ty.to) : x.ty; code = copy(x.c, ty, d.init); }
    else if (ty.k === 'any' && !d.init && !d.args) code = 'null';
    else if (d.ref) { if (!d.init) err('ตัวแปรอ้างอิง & ต้องกำหนดค่าเริ่มต้น', d); if (isObj(ty)) { def(d.nm, {js, ty}); return `const ${js}=${ex(d.init).c};`; } const r = ref(d.init); def(d.nm, {js: `${js}.a[${js}.i]`, p: js, ref: 1, ty}); return `const ${js}=${r.c};`; }
    else if (d.args) code = ctor(ty, d.args, d).c; else if (d.init) code = initCode(d.init, ty, d.line); else code = ty.k === 'struct' && ctors(ty.name).length ? ctor(ty, [], d).c : zero(ty);
    const v = {js, ty, konst: d.q.const || d.q.constexpr ? !isPtr(ty) || ty.k === 'arr' : 0}; if (v.konst && ty.k === 'arr') v.konst = 0;
    if (v.konst && isInt(ty) && d.init) { const x = d.init.n === 'init' ? {} : ex(d.init); if (x.lit != null) { v.lit = Number(Function('return ' + conv(x, ty, d))()); } else v.cv = d.init.n === 'init' ? null : constEval(d.init); }
    if (d.q.static && !glob) { const g = `s${++uid}_${d.nm}`; statics.push(`let ${g},${g}_i;`); v.js = g; def(d.nm, v); return `if(!${g}_i){${g}_i=1;${g}=${code};}`; }
    def(d.nm, v); return `let ${js}=${code};`;
  }
  /* statements */
  const FU = 'if(--$.f<0)yield;';
  const scoped = cb => { scopes.push(new Map()); try { return cb(); } finally { scopes.pop(); } };
  const body = s => s.n === 'block' ? st(s) : scoped(() => `{${st(s)}}`);
  function st(s) {
    const ln = `$.l=${s.line};`;
    switch (s.n) {
      case 'block': return scoped(() => `{${s.L.map(st).join('\n')}}`);
      case 'multi': return s.L.map(st).join('\n'); case 'empty': return ';';
      case 'expr': { const e = s.e; if (['id', 'num', 'str'].includes(e.n) || (e.n === 'bin' && BINP[e.op] === 6)) { const x = ex(e); if (x.ty.k === 'fn') warns.push({line: s.line, m: `"${src(e)}" ไม่ได้ถูกเรียก ลืมวงเล็บ () หรือไม่`}); else if (e.n === 'bin') warns.push({line: s.line, m: 'บรรทัดนี้เปรียบเทียบแล้วทิ้งผล ถ้าต้องการกำหนดค่าใช้ = ตัวเดียว'}); return `${ln}${x.c};`; } return `${ln}${ex(e).c};`; }
      case 'decl': return ln + s.D.map(d => declVar(d)).join('');
      case 'enum': enumDef(s); return ''; case 'struct': err('ย้าย struct/class ออกไปประกาศนอกฟังก์ชัน', s);
      case 'if': if (s.a.n === 'empty') warns.push({line: s.line, m: 'มี ; ต่อท้าย if (...) ทำให้เงื่อนไขไม่มีผล'}); return scoped(() => { let pre = '', c; if (s.c.n === 'decl') { pre = declVar(s.c.D[0]); c = `$truth(${look(s.c.D[0].nm).js})`; } else c = bool(s.c); return `${pre ? '{' : ''}${ln}${pre}if(${c})${body(s.a)}${s.b ? `else ${body(s.b)}` : ''}${pre ? '}' : ''}`; });
      case 'while': return `${ln}while(${bool(s.c)}){${FU}${body(s.a)}}`;
      case 'do': return `${ln}do{${FU}${body(s.a)}}while(${bool(s.c)});`;
      case 'for': if (s.a.n === 'empty' && s.c && !s.s) {} return scoped(() => { const i = s.i ? st(s.i) : ''; const c = s.c ? bool(s.c) : ''; return `{${ln}${i}for(;${c};${s.s ? ex(s.s).c : ''}){${FU}${body(s.a)}}}`; });
      case 'forr': return scoped(() => { const x = ex(s.e), t = tmp(), i = tmp(); if (!isPtr(x.ty) && x.ty.k !== 'str') err('วนซ้ำได้เฉพาะอาร์เรย์', s); const len = x.ty.len; if (len == null) err('ไม่ทราบขนาดอาร์เรย์นี้ ใช้ for แบบมีตัวนับแทน', s); const ty = s.ty.k === 'auto' ? x.ty.to : s.ty, js = `u_${s.nm}`, el = `${t}.a[${t}.i+${i}]`; def(s.nm, s.ref && !isObj(ty) ? {js: el, ty, ref: 1, p: `$pa(${t},${i})`} : {js, ty}); return `{${ln}${t}=${x.c};for(${i}=0;${i}<${len};${i}++){${FU}${s.ref && !isObj(ty) ? '' : `let ${js}=${s.ref ? el : copy(conv({c: el, ty: x.ty.to}, ty, s), ty)};`}${body(s.a)}}}`; });
      case 'switch': return scoped(() => { const x = ex(s.e); if (!isInt(x.ty) && x.ty.k !== 'any') err(`switch ใช้กับจำนวนเต็มหรือ char เท่านั้น (นี่คือ ${tname(x.ty)})`, s); return `${ln}switch(${x.c}){${s.C.map(c => { if (c.v) { const v = ex(c.v); return `case ${v.c}:${c.L.map(st).join('')}`; } return `default:${c.L.map(st).join('')}`; }).join('\n')}}`; });
      case 'break': return 'break;'; case 'continue': return 'continue;';
      case 'ret': if (!s.e) return 'return;'; if (fn.ret.k === 'void') { if (fn.main) err('ฟังก์ชันชนิด void คืนค่าไม่ได้', s); } return `${ln}return ${s.e.n === 'init' ? initCode(s.e, fn.ret, s.line) : fn.ret.k === 'any' ? ex(s.e).c : isObj(fn.ret) ? copy(conv(ex(s.e), fn.ret, s), fn.ret, s.e) : conv(ex(s.e), fn.ret, s)};`;
    }
    err('โต๊ะทดลองนี้ไม่รองรับคำสั่งนี้', s);
  }
  const enumDef = s => { let v = -1; for (const x of s.E) { v = x.v ? cint(x.v) : v + 1; const o = {ty: TY.i32, lit: v, js: String(v)}; if (!s.cls) def(x.nm, o); if (s.name) scopes.at(-1).set(`${s.name}::${x.nm}`, o); } };
  const always = s => !s ? false : s.n === 'ret' ? true : s.n === 'block' ? s.L.some(always) : s.n === 'if' ? always(s.a) && always(s.b) : s.n === 'while' ? s.c.n === 'num' && s.c.v : s.n === 'for' ? !s.c : s.n === 'switch' ? s.C.some(c => !c.v) : s.n === 'do';
  function funcBody(f) {
    return withFn({ret: f.ret, main: !f.lam}, () => scoped(() => { let pre = ''; f.ps.forEach((q, i) => { const js = `u_${q.name || '_' + i}`; if (q.ref && !isObj(q.ty)) { pre += `const ${js}=p${i};`; def(q.name, {js: `${js}.a[${js}.i]`, p: js, ref: 1, ty: q.ty}); } else { pre += `let ${js}=p${i};`; def(q.name, {js, ty: q.ty, konst: 0}); } });
      let il = ''; for (const x of f.il || []) { const F = field(curStruct, x.nm); if (F) il += `$this.f_${x.nm}=${x.a.length ? isObj(F.ty) ? ctor(F.ty, x.a, f).c : val(x.a[0], F.ty) : zero(F.ty)};`; else if (structs.has(x.nm)) { const C = ctors(x.nm); if (C.length) il += `yield* T_${x.nm}.prototype.${C[0].js}.call($this${x.a.length ? ',' : ''}${userArgs(C[0], x.a, f, x.nm)});`; } else err(`ไม่มีสมาชิก ${x.nm}`, f); }
      if (!f.lam && f.ret.k !== 'void' && !always(f.body)) warns.push({line: f.line, m: `ฟังก์ชัน ${f.nm || ''}() ต้องคืนค่าด้วย return ทุกกรณี`});
      return `if(--$.f<0)yield;${pre}${il}` + f.body.L.map(st).join('\n') + (f.nm === '$ctor' ? ';return $this;' : f.ret.k !== 'void' && f.ret.k !== 'any' ? `;return ${zero(f.ret)};` : ''); }));
  }
  /* pass 1: ชื่อฟังก์ชันและโครงสร้าง */
  for (const d of ast) {
    if (d.n === 'func' || d.n === 'proto') { const a = funcs.get(d.nm) || []; if (d.n === 'func') { const same = a.find(q => q.body && q.ps.length === d.ps.length); if (same) err(`ฟังก์ชัน ${d.nm}() ถูกเขียนซ้ำ (บรรทัด ${same.line})`, d); const pr = a.findIndex(q => !q.body && q.ps.length === d.ps.length); if (pr >= 0) { d.ps.forEach((q, i) => q.d ||= a[pr].ps[i].d); a.splice(pr, 1); } d.js = a.some(q => q.body) ? `u_${d.nm}$${d.ps.length}` : `u_${d.nm}`; } else { if (a.some(q => q.ps.length === d.ps.length)) continue; d.js = `u_${d.nm}`; } a.push(d); funcs.set(d.nm, a); }
    if (d.n === 'struct') { const S = {base: d.base, fields: new Map(d.F.map(f => [f.nm, f])), methods: new Map(), ctors: []}; for (const m of d.M) { if (m.nm === '$ctor') { m.js = `m_$ctor${S.ctors.length || ''}`; S.ctors.push(m); } S.methods.set(m.nm, m); } structs.set(d.name, S); }
  }
  for (const w of ['setup', 'loop']) if (!funcs.get(w)?.some(f => f.body)) err(`ไม่มีฟังก์ชัน ${w}() โปรแกรม Arduino ต้องมีทั้ง setup() และ loop()`, {line: 1});
  for (const [n, a] of funcs) for (const f of a) if (!f.body) err(`ประกาศ ${n}() ไว้ แต่ยังไม่ได้เขียนเนื้อฟังก์ชัน`, f);
  /* pass 2 */
  let out = [];
  const meth = (cls, m) => { const o = curStruct; curStruct = cls; const c = `T_${cls}.prototype.${m.js || 'm_' + m.nm}=function*(${m.ps.map((q, i) => 'p' + i)}){const $this=this;${funcBody(m)}};`; curStruct = o; return c; };
  const later = [];
  const code = withFn({ret: TY.void}, () => {
    for (const d of ast) switch (d.n) {
      case 'decl': { out.push(`$.l=${d.line};` + d.D.map(x => declVar(x, true)).join('')); break; }
      case 'enum': enumDef(d); break;
      case 'struct': { const S = structs.get(d.name); const F = d.F.map(f => { f.ty = sizeArr(f.ty, f.init); S.fields.set(f.nm, f); return `this.f_${f.nm}=${f.init ? f.init.n === 'str' && f.ty.k === 'arr' ? chArr(f.init, f.ty) : initCode(f.init, f.ty, f.line) : f.args ? ctor(f.ty, f.args, f).c : zero(f.ty)};`; }); if (F.join().includes('yield')) err('ค่าเริ่มต้นใน struct ต้องเป็นค่าคงที่', d); const all = F.length || d.base;
        out.push(`class T_${d.name}${d.base ? ` extends T_${d.base}` : ''}{constructor(){${d.base ? 'super();' : ''}${F.join('')}}$cp(){return new T_${d.name}().$set(this)}$set(o){${d.base ? 'super.$set(o);' : ''}${d.F.map(f => f.ty.k === 'str' ? `this.f_${f.nm}=new $Str(o.f_${f.nm}.s);` : f.ty.k === 'struct' ? `this.f_${f.nm}=o.f_${f.nm}.$cp();` : f.ty.k === 'arr' ? `this.f_${f.nm}=$ac(o.f_${f.nm});` : `this.f_${f.nm}=o.f_${f.nm};`).join('')}return this}}`);
        for (const m of d.M) if (m.body) later.push(() => meth(d.name, m)); break; }
      case 'meth': { const S = structs.get(d.cls) || err(`ไม่รู้จัก class ${d.cls}`, d); const m = d.nm === '$ctor' ? S.ctors.find(q => q.ps.length === d.ps.length) : S.methods.get(d.nm); if (!m) err(`class ${d.cls} ไม่ได้ประกาศ ${d.nm}()`, d); d.js = m.js; m.ps.forEach((q, i) => { if (q.d && d.ps[i]) d.ps[i].d = q.d; }); later.push(() => meth(d.cls, d)); break; }
      case 'func': later.push(() => `function* ${d.js}(${d.ps.map((q, i) => 'p' + i)}){${funcBody(d)}}`); break;
    }
    // ฟังก์ชันอาจใช้ตัวแปรที่ประกาศทีหลังไม่ได้ใน C++ แต่เราผ่อนปรนให้
    const fs = later.map(f => f()); const ms = fs.filter(x => x.startsWith('T_')), ff = fs.filter(x => !x.startsWith('T_'));
    const cls = out.filter(x => x.startsWith('class ')), rest = out.filter(x => !x.startsWith('class '));
    return `${ff.join('\n')}\n${statics.join('')}\n${cls.join('\n')}\n${ms.join('\n')}\n${rest.join('\n')}\n$.ready();yield* u_setup();for(;;){$.lp();if(--$.f<0)yield;yield* u_loop();}`;
  });
  return {js: code, warns, funcs};
}

/* ---------- runtime helpers ---------- */
class Ptr { constructor(a, i) { this.a = a; this.i = i; } }
class Str {
  constructor(s) { this.s = s; } set(s) { this.s = s; return this; } toString() { return this.s; }
  length() { return this.s.length; } charAt(i) { return this.s.charCodeAt(i) || 0; } setCharAt(i, c) { c = typeof c === 'number' ? String.fromCharCode(c) : c; if (i < this.s.length) this.s = this.s.slice(0, i) + c + this.s.slice(i + 1); }
  substring(a, b = this.s.length) { return new Str(this.s.substring(a, b)); } indexOf(x, f) { return this.s.indexOf(str(x), f); } lastIndexOf(x, f) { return this.s.lastIndexOf(str(x), f); }
  toInt() { return parseInt(this.s, 10) | 0; } toFloat() { return Math.fround(parseFloat(this.s) || 0); } toDouble() { return parseFloat(this.s) || 0; }
  equals(x) { return +(this.s === str(x)); } equalsIgnoreCase(x) { return +(this.s.toLowerCase() === str(x).toLowerCase()); } startsWith(x, o) { return +this.s.startsWith(str(x), o); } endsWith(x) { return +this.s.endsWith(str(x)); } compareTo(x) { x = str(x); return this.s < x ? -1 : +(this.s > x); }
  trim() { this.s = this.s.replace(/^[ \t-\r]+|[ \t-\r]+$/g, ''); } toLowerCase() { this.s = this.s.replace(/[A-Z]/g, c => c.toLowerCase()); } toUpperCase() { this.s = this.s.replace(/[a-z]/g, c => c.toUpperCase()); }
  replace(a, b) { a = str(a); if (a) this.s = this.s.split(a).join(str(b)); } remove(i, n = Infinity) { this.s = this.s.slice(0, i) + (n === Infinity ? '' : this.s.slice(i + n)); } concat(x) { this.s += str(x); return 1; } clear() { this.s = ''; }
  c_str() { return cstr(this.s); } begin() { return cstr(this.s); } isEmpty() { return +!this.s; } reserve() { return 1; } toCharArray(p, n) { put(p, this.s, n); } getBytes(p, n) { put(p, this.s, n); }
}
const cstr = s => { const a = new Uint8Array(s.length + 1); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Ptr(a, 0); };
const put = (p, s, n = Infinity) => { const m = Math.min(s.length, n - 1); if (p.i + m >= p.a.length) throw new Error('OVERFLOW'); for (let i = 0; i < m; i++) p.a[p.i + i] = s.charCodeAt(i); if (n > 0) p.a[p.i + m] = 0; return p; };
const str = x => { if (typeof x === 'string') return x; if (x instanceof Str) return x.s; if (x == null) return ''; if (x instanceof Ptr) { let s = '', a = x.a, i = x.i; for (; i < a.length && a[i]; i++) s += String.fromCharCode(a[i]); return s; } return typeof x.s === 'string' ? x.s : String(x); };
const f2s = (v, d = 2) => Number.isNaN(v) ? 'nan' : !Number.isFinite(v) ? (v < 0 ? '-inf' : 'inf') : Math.abs(v) > 4294967040 ? 'ovf' : v.toFixed(d);
const S = (v, t, f) => t === 's' ? str(v) : t === 'c' ? (f == null ? String.fromCharCode(v & 255) : S(v, 'i', f)) : t === 'f' ? f2s(v, f) : t === 'i' ? (f == null || f === 10 ? String(v) : (v < 0 ? v >>> 0 : v).toString(f).toUpperCase()) : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : f2s(v)) : str(v);
const LITS = new Map();
const H = {
  $Ptr: Ptr, $Str: Str, $S: S,
  $L: s => { let p = LITS.get(s); if (!p) LITS.set(s, p = cstr(s)); return p; },
  $ref: (g, s) => new Ptr(Object.defineProperty({length: 1}, 0, {get: g, set: s}), 0),
  $po: o => o.$p || (Object.defineProperty(o, '$p', {value: new Ptr([o], 0)}), o.$p),
  $dr: p => { if (p == null) throw new Error('NULLPTR'); return p instanceof Ptr ? p.a[p.i] : p; },
  $pa: (p, n) => { if (p == null) throw new Error('NULLPTR'); return new Ptr(p.a, p.i + n); }, $pe: (a, b) => a === b || (a != null && b != null && a.a === b.a && a.i === b.i), $pd: (a, b) => a.i - b.i,
  $ck: (p, i) => { if (p == null) throw new Error('NULLPTR'); const k = p.i + i; if (typeof k === 'number' && (k < 0 || k >= p.a.length)) throw new Error('OOB:' + i + ':' + (p.a.length - p.i)); return k; },
  $rd: (p, i) => { if (p == null) throw new Error('NULLPTR'); if (typeof p.i === 'string') return p.a[p.i]; const k = p.i + i; if (k < 0 || k >= p.a.length) throw new Error('OOB:' + i + ':' + (p.a.length - p.i)); return p.a[k]; },
  $sc: (s, i) => ({get v() { return s.s.charCodeAt(i) || 0; }, set v(c) { s.setCharAt(i, String.fromCharCode(c)); }}),
  $arr: (k, n, v) => { const a = new ({i8: Int8Array, u8: Uint8Array, i16: Int16Array, u16: Uint16Array, i32: Int32Array, u32: Uint32Array, f32: Float32Array, f64: Float64Array}[k])(n); if (v) a.set(v); return new Ptr(a, 0); },
  $arrF: (n, f, v = []) => { const a = []; for (let i = 0; i < n; i++) a.push(i < v.length ? v[i] : f()); return new Ptr(a, 0); },
  $ca: (s, n) => { const p = new Ptr(new Uint8Array(n), 0); for (let i = 0; i < s.length; i++) p.a[i] = s.charCodeAt(i); return p; },
  $ac: p => new Ptr(Array.isArray(p.a) ? p.a.map(x => x instanceof Str ? new Str(x.s) : x?.$cp ? x.$cp() : x instanceof Ptr && !(x.a instanceof Uint8Array) ? H.$ac(x) : x) : p.a.slice(), p.i),
  $ini: (o, v) => Object.assign(o, v), $truth: v => v == null ? false : typeof v === 'object' ? (v.$bool ? !!v.$bool() : true) : !!v,
  $dv: (a, b) => { if (b === 0) throw new Error('DIV0'); return a / b; }, $md: (a, b) => { if (b === 0) throw new Error('DIV0'); return a % b; }, $f2u: v => v < 0 ? (Math.trunc(v) >>> 0) : v >= 4294967295 ? 4294967295 : Math.trunc(v),
};
function printf(fmt, args) {
  let k = 0; return str(fmt).replace(/%([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d+))?(hh|h|ll|l|z|j|t)?([diuxXoscfFeEgGpb%])/g, (m, fl, w, pr, len, c) => {
    if (c === '%') return '%'; if (w === '*') w = args[k++]; if (pr === '*') pr = args[k++]; let v = args[k++], s; const P = pr == null ? null : +pr;
    if (v instanceof Str && c !== 's') v = 0; if (v === undefined) return '?';
    switch (c) { case 'd': case 'i': s = String(Math.trunc(Number(v)) || 0); if (!/ll/.test(len || '') && Math.abs(v) > 2147483647) s = String(v | 0); break; case 'u': s = String(v < 0 ? v >>> 0 : Math.trunc(v)); break; case 'x': case 'X': s = (v < 0 ? v >>> 0 : Math.trunc(v)).toString(16); if (c === 'X') s = s.toUpperCase(); if (fl.includes('#')) s = '0x' + s; break; case 'o': s = (v >>> 0).toString(8); break; case 'b': s = (v >>> 0).toString(2); break; case 'c': s = String.fromCharCode(v & 255); break; case 's': s = v == null ? '(null)' : str(v); if (P != null) s = s.slice(0, P); break; case 'p': s = '0x3ffb0000'; break;
      case 'f': case 'F': s = Number.isFinite(v) ? Number(v).toFixed(P ?? 6) : Number.isNaN(v) ? 'nan' : v < 0 ? '-inf' : 'inf'; break; case 'e': case 'E': s = Number(v).toExponential(P ?? 6).replace(/e([+-])(\d)$/, 'e$10$2'); break; default: s = String(+Number(v).toPrecision(P || 6)); }
    if ('diuxX'.includes(c) && P != null) s = (s[0] === '-' ? '-' : '') + s.replace('-', '').padStart(P, '0'); if ('dfFeEgGi'.includes(c) && fl.includes('+') && s[0] !== '-') s = '+' + s; if (fl.includes(' ') && 'dfi'.includes(c) && s[0] !== '-') s = ' ' + s;
    w = +w || 0; if (s.length < w) s = fl.includes('-') ? s.padEnd(w) : fl.includes('0') && c !== 's' ? (/^[+-]/.test(s) ? s[0] + s.slice(1).padStart(w - 1, '0') : s.padStart(w, '0')) : s.padStart(w); return s;
  });
}
const compile = (src, L) => { const {toks, incs} = preprocess(lex(src), L.headers); if (!toks.length) throw new CErr('ยังไม่มีโค้ด', 1); const ast = parse(toks, L.cls); const g = gen(ast, L); g.incs = incs; return g; };
globalThis.CPP = {compile, CErr, Ptr, Str, str, cstr, put, printf, H, utf8, dec: s => { try { return decodeURIComponent(escape(s)); } catch { return s; } }};
})();
