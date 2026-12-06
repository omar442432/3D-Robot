// ============ core.js : الجزء المطلوب في المشروع ============

// ---------- 1) WebGL والـ Shaders ----------
const cv = document.getElementById('c');
const gl = cv.getContext('webgl');

const vs = `attribute vec3 p; attribute vec3 n; uniform mat4 mvp; uniform mat4 mdl; varying vec3 vn;
void main(){ vn = mat3(mdl) * n; gl_Position = mvp * vec4(p,1.); }`;
const fs = `precision mediump float; varying vec3 vn; uniform vec3 col; uniform float emi;
void main(){ float d = max(dot(normalize(vn), normalize(vec3(.5,1.,.8))), 0.);
  vec3 c = col * (.32 + .68 * d); gl_FragColor = vec4(mix(c, col, emi), 1.); }`;

function sh(type, src) { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
const pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
gl.linkProgram(pr); gl.useProgram(pr);
gl.enable(gl.DEPTH_TEST);

// ---------- 2) Buffer: المكعب (6 وجوه × مثلثين) ----------
const data = [];
[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]].forEach(n => {
  const u = Math.abs(n[1]) ? [1,0,0] : [0,1,0];
  const v = [n[1]*u[2]-n[2]*u[1], n[2]*u[0]-n[0]*u[2], n[0]*u[1]-n[1]*u[0]];
  const q = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a, b]) => [0,1,2].map(i => .5 * (n[i] + a*u[i] + b*v[i])));
  [0,1,2,0,2,3].forEach(i => data.push(...q[i], ...n));
});
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
['p', 'n'].forEach((name, i) => {
  const l = gl.getAttribLocation(pr, name);
  gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, i * 12);
});
const U = n => gl.getUniformLocation(pr, n);
const uMvp = U('mvp'), uMdl = U('mdl'), uCol = U('col'), uEmi = U('emi');

// ---------- 3) المصفوفات: Translation / Scaling / Rotation / Perspective ----------
const T = (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
const S = (x, y, z) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1];
const rad = d => d * Math.PI / 180;
const Rx = d => { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; };
const Ry = d => { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; };
const Rz = d => { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; };
// ضرب مصفوفتين، وchain بتضرب أكتر من مصفوفة ورا بعض
const mul = (a, b) => { const r = []; for (let c = 0; c < 4; c++) for (let w = 0; w < 4; w++)
  r[c*4+w] = a[w]*b[c*4] + a[4+w]*b[c*4+1] + a[8+w]*b[c*4+2] + a[12+w]*b[c*4+3]; return r; };
const chain = (...m) => m.reduce(mul);
const I = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const f = 1 / Math.tan(rad(40) / 2), nr = .1, fr = 60, asp = 800 / 500;
const P = [f/asp,0,0,0, 0,f,0,0, 0,0,(fr+nr)/(nr-fr),-1, 0,0,2*fr*nr/(nr-fr),0];

// ---------- 4) رسم جزء واحد (مكعب بحجم ولون ومكان) ----------
const hex = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16) / 255);
let VP;
function draw(M, off, size, col, emi = 0) {
  gl.uniformMatrix4fv(uMdl, false, M);
  gl.uniformMatrix4fv(uMvp, false, chain(VP, M, T(...off), S(...size)));
  gl.uniform3fv(uCol, hex(col)); gl.uniform1f(uEmi, emi);
  gl.drawArrays(gl.TRIANGLES, 0, 36);
}

// ---------- 5) حالة الروبوت (زوايا كل جزء) ----------
const def = {head:0, armL:0, armR:0, elL:10, elR:10, legL:0, legR:0, x:0, size:1};
const s = {...def};
const lim = {head:[-70,70], armL:[0,150], armR:[0,150], elL:[0,120], elR:[0,120],
             legL:[-40,40], legR:[-40,40], x:[-4.5,4.5], size:[.7,1.3]};
let walk = false, t = 0, dir = 1, yaw = 25, pitch = 15;
let turn = 0, bob = 0;            // الإضافات بتغيّرهم (اللف والنطّة أثناء المشي)

// نقاط ربط للمميزات الإضافية (فاضية هنا، وextras.js بيملاها)
const extra = { update(){}, floor(){}, body(root){}, head(mh){}, reset(){} };

// ---------- 6) رسم الروبوت كل فريم ----------
function frame() {
  gl.viewport(0, 0, 800, 500);
  gl.clearColor(.055, .075, .125, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  VP = chain(P, T(0, .8, -15), Rx(pitch), Ry(yaw));       // الكاميرا

  let w = 0;                                               // حركة المشي
  if (walk) { t += .1; w = Math.sin(t); s.x += dir * .03; if (Math.abs(s.x) > lim.x[1]) dir = -dir; }
  extra.update(walk, dir);
  extra.floor();

  const z = s.size;
  const root = chain(T(s.x, bob + 3.4 * (z - 1), 0), Ry(turn), S(z, z, z));
  draw(root, [0, 0, 0], [1.6, 2, 1], '#3b82f6');                       // الجسم
  extra.body(root);

  const mh = chain(root, T(0, 1, 0), Ry(s.head));                      // الرأس
  draw(mh, [0, .5, 0], [1.1, .9, 1], '#e5e7eb');
  draw(mh, [-.27, .55, .52], [.22, .22, .06], '#22d3ee', 1);           // العينان
  draw(mh, [.27, .55, .52], [.22, .22, .06], '#22d3ee', 1);
  extra.head(mh);

  [[-1, s.armL, s.elL, s.legL, w], [1, s.armR, s.elR, s.legR, -w]].forEach(([d, A, E, L, ph]) => {
    const arm = chain(root, T(d * 1.05, .8, 0), Rx(walk ? 25 * ph : 0), Rz(d * A));      // الذراع
    draw(arm, [0, -.55, 0], [.4, 1.1, .4], '#64748b');
    const el = chain(arm, T(0, -1.1, 0), Rx(-E - (walk ? 15 : 0)));                     // الكوع
    draw(el, [0, -.5, 0], [.35, 1, .35], '#94a3b8');
    draw(el, [0, -1.1, 0], [.42, .25, .42], '#f59e0b');                                  // اليد
    const leg = chain(root, T(d * .45, -1, 0), Rx(-(L + (walk ? 30 * ph : 0))));         // الرجل
    draw(leg, [0, -.6, 0], [.5, 1.2, .5], '#475569');
    const kn = chain(leg, T(0, -1.2, 0), Rx(walk ? 40 * Math.max(0, -ph) : 0));          // الركبة
    draw(kn, [0, -.55, 0], [.45, 1.1, .45], '#64748b');
    draw(kn, [0, -1.15, .15], [.55, .2, .8], '#f59e0b');                                 // القدم
  });
  requestAnimationFrame(frame);
}

// ---------- 7) الأزرار المطلوبة ----------
const step = (k, d) => { s[k] = Math.min(lim[k][1], Math.max(lim[k][0], s[k] + d)); };
function makeBtn(box, txt, k, d) {              // زرار بيفضل شغال طول ما بتضغط عليه
  const b = document.createElement('button'); b.textContent = txt; let iv;
  b.onpointerdown = e => { e.preventDefault(); step(k, d); iv = setInterval(() => step(k, d), 40); };
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearInterval(iv);
  box.appendChild(b);
}
const ui = document.getElementById('ui');
[
  ['الرأس شمال','head',-5], ['الرأس يمين','head',5],
  ['ذراع شمال فوق','armL',5], ['ذراع شمال تحت','armL',-5],
  ['ذراع يمين فوق','armR',5], ['ذراع يمين تحت','armR',-5],
  ['كوع شمال +','elL',5], ['كوع شمال -','elL',-5],
  ['كوع يمين +','elR',5], ['كوع يمين -','elR',-5],
  ['رجل شمال أمام','legL',3], ['رجل شمال خلف','legL',-3],
  ['رجل يمين أمام','legR',3], ['رجل يمين خلف','legR',-3],
  ['الروبوت شمال','x',-.1], ['الروبوت يمين','x',.1]
].forEach(b => makeBtn(ui, ...b));

const wb = document.createElement('button'); wb.className = 'main'; wb.textContent = 'Walk';
wb.onclick = () => { walk = !walk; wb.textContent = walk ? 'Stop' : 'Walk'; };
const rb = document.createElement('button'); rb.className = 'main'; rb.textContent = 'Reset';
rb.onclick = () => { Object.assign(s, def); walk = false; turn = 0; wb.textContent = 'Walk'; extra.reset(); };
ui.append(wb, rb);

requestAnimationFrame(frame);
