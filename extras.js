// ============ extras.js : المميزات الإضافية (مش مطلوبة) ============
// بتشتغل فوق core.js. لو مسحت الملف ده الروبوت يفضل شغال بالمطلوب بس.

// 1) الأرضية والشبكة والظل
extra.floor = function () {
  draw(I, [0, -3.55, 0], [14, .1, 14], '#1a2234');
  for (let i = -6; i <= 6; i += 2) {
    draw(I, [0, -3.49, i], [14, .01, .04], '#2d3a55');
    draw(I, [i, -3.49, 0], [.04, .01, 14], '#2d3a55');
  }
  draw(I, [s.x, -3.48, 0], [2.6 * s.size, .01, 1.8 * s.size], '#0a0e17');
};

// 2) تفاصيل على الجسم (حزام ومصباح الصدر) وعلى الرأس (الأنتين)
extra.body = function (root) {
  draw(root, [0, -.8, 0], [1.66, .2, 1.06], '#1e3a8a');
  draw(root, [0, .3, .51], [.5, .5, .04], '#22d3ee', 1);
};
extra.head = function (mh) {
  draw(mh, [0, 1.1, 0], [.08, .3, .08], '#94a3b8');
  draw(mh, [0, 1.33, 0], [.16, .16, .16], '#ef4444', 1);
};

// 3) الروبوت بيلف ناحية اتجاه مشيه وبينطّ شوية
extra.update = function (walking, direction) {
  turn += ((walking ? direction * 90 : 0) - turn) * .1;
  bob = walking ? Math.abs(Math.cos(t)) * .1 : 0;
};

// 4) أزرار التكبير والتصغير (Scaling)
const ui2 = document.getElementById('ui-extra');
makeBtn(ui2, 'تكبير الروبوت', 'size', .02);
makeBtn(ui2, 'تصغير الروبوت', 'size', -.02);

// 5) تدوير الكاميرا بالسحب
document.getElementById('hint').textContent = 'اسحب على الشاشة لتدوير الكاميرا';
let drag = null;
cv.onpointerdown = e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
cv.onpointerup = () => drag = null;
cv.onpointermove = e => {
  if (!drag) return;
  yaw += (e.clientX - drag[0]) * .5;
  pitch = Math.min(70, Math.max(-10, pitch + (e.clientY - drag[1]) * .5));
  drag = [e.clientX, e.clientY];
};
extra.reset = function () { yaw = 25; pitch = 15; };

// 6) التحكم بأسهم الكيبورد
addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') step('x', -.2);
  if (e.key === 'ArrowRight') step('x', .2);
});
