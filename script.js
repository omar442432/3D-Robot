// اجعلها false لو عايز المطلوب بس (من غير الأرضية والأنتين والكاميرا...)
const EXTRAS = true;

// =====================================
// 1. Setup WebGL
// =====================================

// بنجيب الـ Canvas ونفعل WebGL
const canvas = document.getElementById("canvas");
const gl = canvas.getContext("webgl");
gl.enable(gl.DEPTH_TEST);   // عشان الأجزاء القريبة تغطي البعيدة

// =====================================
// 2. Cube Vertices
// =====================================

// المكعب الأصلي: 6 وجوه، كل وجه مربع = مثلثين
// كل نقطة = 3 أرقام مكان (x,y,z) + 3 أرقام اتجاه الوجه (للإضاءة)
const vertices = new Float32Array([
    // أمام
    -0.5,-0.5, 0.5,  0,0,1,    0.5,-0.5, 0.5,  0,0,1,    0.5, 0.5, 0.5,  0,0,1,
    -0.5,-0.5, 0.5,  0,0,1,    0.5, 0.5, 0.5,  0,0,1,   -0.5, 0.5, 0.5,  0,0,1,
    // خلف
     0.5,-0.5,-0.5,  0,0,-1,  -0.5,-0.5,-0.5,  0,0,-1,  -0.5, 0.5,-0.5,  0,0,-1,
     0.5,-0.5,-0.5,  0,0,-1,  -0.5, 0.5,-0.5,  0,0,-1,   0.5, 0.5,-0.5,  0,0,-1,
    // يمين
     0.5,-0.5, 0.5,  1,0,0,    0.5,-0.5,-0.5,  1,0,0,    0.5, 0.5,-0.5,  1,0,0,
     0.5,-0.5, 0.5,  1,0,0,    0.5, 0.5,-0.5,  1,0,0,    0.5, 0.5, 0.5,  1,0,0,
    // شمال
    -0.5,-0.5,-0.5, -1,0,0,   -0.5,-0.5, 0.5, -1,0,0,   -0.5, 0.5, 0.5, -1,0,0,
    -0.5,-0.5,-0.5, -1,0,0,   -0.5, 0.5, 0.5, -1,0,0,   -0.5, 0.5,-0.5, -1,0,0,
    // فوق
    -0.5, 0.5, 0.5,  0,1,0,    0.5, 0.5, 0.5,  0,1,0,    0.5, 0.5,-0.5,  0,1,0,
    -0.5, 0.5, 0.5,  0,1,0,    0.5, 0.5,-0.5,  0,1,0,   -0.5, 0.5,-0.5,  0,1,0,
    // تحت
    -0.5,-0.5,-0.5,  0,-1,0,   0.5,-0.5,-0.5,  0,-1,0,   0.5,-0.5, 0.5,  0,-1,0,
    -0.5,-0.5,-0.5,  0,-1,0,   0.5,-0.5, 0.5,  0,-1,0,  -0.5,-0.5, 0.5,  0,-1,0
]);

// =====================================
// 3. Vertex Shader
// =====================================

// بياخد إحداثيات كل نقطة
// ويطبق عليها Transformation Matrix
const vertexShaderSource = `
attribute vec3 position;
attribute vec3 normal;

uniform mat4 transform;   // مكان الجزء على الشاشة
uniform mat4 model;       // مكان الجزء في العالم (للإضاءة)

varying vec3 vNormal;

void main() {
    vNormal = mat3(model) * normal;
    gl_Position = transform * vec4(position, 1.0);
}
`;

// =====================================
// 4. Fragment Shader
// =====================================

// بيحدد لون كل جزء، ويغمّق الوجه البعيد عن الضوء
const fragmentShaderSource = `
precision mediump float;

varying vec3 vNormal;
uniform vec3 color;
uniform float glow;   // 1 = الجزء منوّر (زي العينين)

void main() {
    float light = max(dot(normalize(vNormal), normalize(vec3(0.5, 1.0, 0.8))), 0.0);
    vec3 shaded = color * (0.3 + 0.7 * light);
    gl_FragColor = vec4(mix(shaded, color, glow), 1.0);
}
`;

// =====================================
// 5. Create Shader Function
// =====================================

function createShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
}

// =====================================
// 6. Create WebGL Program
// =====================================

const vs = createShader(gl.VERTEX_SHADER, vertexShaderSource);
const fs = createShader(gl.FRAGMENT_SHADER, fragmentShaderSource);

const program = gl.createProgram();
gl.attachShader(program, vs);
gl.attachShader(program, fs);
gl.linkProgram(program);
gl.useProgram(program);

// =====================================
// 7. Create Buffer
// =====================================

// إرسال إحداثيات المكعب للـ GPU
const buffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

// =====================================
// 8. Connect Buffer to Shader
// =====================================

// ربط المكان بمتغير position (أول 3 أرقام في كل نقطة)
const position = gl.getAttribLocation(program, "position");
gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
gl.enableVertexAttribArray(position);

// ربط الاتجاه بمتغير normal (تاني 3 أرقام)
const normal = gl.getAttribLocation(program, "normal");
gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
gl.enableVertexAttribArray(normal);

// بنجيب أماكن المتغيرات اللي هنبعتلها قيم
const transformLocation = gl.getUniformLocation(program, "transform");
const modelLocation = gl.getUniformLocation(program, "model");
const colorLocation = gl.getUniformLocation(program, "color");
const glowLocation = gl.getUniformLocation(program, "glow");

// =====================================
// 9. Robot Values
// =====================================

// زوايا الأجزاء بالدرجات + مكان الروبوت وحجمه
const robot = {
    head: 0,
    leftArm: 0,    rightArm: 0,
    leftElbow: 10, rightElbow: 10,
    leftLeg: 0,    rightLeg: 0,
    x: 0,          // Translation
    size: 1        // Scaling
};

const start = { ...robot };   // نسخة للـ Reset

// أقل وأكبر قيمة لكل جزء
const limits = {
    head: [-70, 70],
    leftArm: [0, 150],   rightArm: [0, 150],
    leftElbow: [0, 120], rightElbow: [0, 120],
    leftLeg: [-40, 40],  rightLeg: [-40, 40],
    x: [-4.5, 4.5],
    size: [0.7, 1.3]
};

let walking = false;
let walkTime = 0;
let swing = 0;          // حركة المشي (من -1 لـ 1)
let direction = 1;
let walkTimer;

let camYaw = 25;        // دوران الكاميرا
let camPitch = 15;
let turn = 0;           // ★ لفة الروبوت وقت المشي
let bob = 0;            // ★ نطّة الروبوت وقت المشي

let viewProjection;

// =====================================
// 10. Matrices (Translation / Scaling / Rotation)
// =====================================

// كلها Column-major زي السكشن

function translation(x, y, z) {
    return [1,0,0,0,  0,1,0,0,  0,0,1,0,  x,y,z,1];
}

function scaling(x, y, z) {
    return [x,0,0,0,  0,y,0,0,  0,0,z,0,  0,0,0,1];
}

function rotationX(degrees) {
    const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [1,0,0,0,  0,c,s,0,  0,-s,c,0,  0,0,0,1];
}

function rotationY(degrees) {
    const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [c,0,-s,0,  0,1,0,0,  s,0,c,0,  0,0,0,1];
}

function rotationZ(degrees) {
    const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [c,s,0,0,  -s,c,0,0,  0,0,1,0,  0,0,0,1];
}

// المنظور: بيخلي البعيد يبان أصغر
function perspective(fovDegrees, aspect, near, far) {
    const f = 1 / Math.tan(fovDegrees * Math.PI / 360);
    return [f / aspect,0,0,0,  0,f,0,0,
            0,0,(far + near) / (near - far),-1,  0,0,2 * far * near / (near - far),0];
}

// ضرب مصفوفتين
function multiply(a, b) {
    const r = [];
    for (let col = 0; col < 4; col++) {
        for (let row = 0; row < 4; row++) {
            r[col * 4 + row] = a[row] * b[col * 4]
                             + a[4 + row] * b[col * 4 + 1]
                             + a[8 + row] * b[col * 4 + 2]
                             + a[12 + row] * b[col * 4 + 3];
        }
    }
    return r;
}

// ضرب أكتر من مصفوفة ورا بعض
function multiplyAll(...matrices) {
    return matrices.reduce(multiply);
}

const identity = translation(0, 0, 0);

// =====================================
// 11. Draw One Part
// =====================================

function hexToRgb(hex) {
    return [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255);
}

// بيرسم مكعب واحد (جزء من الروبوت)
// joint = مصفوفة المفصل، offset = مكانه جواه، size = حجمه
function drawPart(joint, offset, size, color, glow) {
    const local = multiplyAll(
        translation(offset[0], offset[1], offset[2]),
        scaling(size[0], size[1], size[2])
    );
    const matrix = multiplyAll(viewProjection, joint, local);

    gl.uniformMatrix4fv(transformLocation, false, new Float32Array(matrix));
    gl.uniformMatrix4fv(modelLocation, false, new Float32Array(joint));
    gl.uniform3fv(colorLocation, hexToRgb(color));
    gl.uniform1f(glowLocation, glow || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
}

// =====================================
// 12. Draw Robot
// =====================================

function draw() {

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.055, 0.075, 0.125, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // الكاميرا
    viewProjection = multiplyAll(
        perspective(40, 800 / 500, 0.1, 60),
        translation(0, 0.8, -15),
        rotationX(camPitch),
        rotationY(camYaw)
    );

    // ★ إضافي: الأرضية والشبكة والظل
    if (EXTRAS) {
        drawPart(identity, [0, -3.55, 0], [14, 0.1, 14], '#1a2234');
        for (let i = -6; i <= 6; i += 2) {
            drawPart(identity, [0, -3.49, i], [14, 0.01, 0.04], '#2d3a55');
            drawPart(identity, [i, -3.49, 0], [0.04, 0.01, 14], '#2d3a55');
        }
        drawPart(identity, [robot.x, -3.48, 0], [2.6 * robot.size, 0.01, 1.8 * robot.size], '#0a0e17');
    }

    // الروبوت كله: Translation + لفة + Scaling
    const s = robot.size;
    const root = multiplyAll(
        translation(robot.x, bob + 3.4 * (s - 1), 0),
        rotationY(turn),
        scaling(s, s, s)
    );

    // الجسم
    drawPart(root, [0, 0, 0], [1.6, 2, 1], '#3b82f6');

    // ★ إضافي: حزام ومصباح الصدر
    if (EXTRAS) {
        drawPart(root, [0, -0.8, 0], [1.66, 0.2, 1.06], '#1e3a8a');
        drawPart(root, [0, 0.3, 0.51], [0.5, 0.5, 0.04], '#22d3ee', 1);
    }

    // الرأس (بيلف حوالين رقبته)
    const headJoint = multiplyAll(root, translation(0, 1, 0), rotationY(robot.head));
    drawPart(headJoint, [0, 0.5, 0], [1.1, 0.9, 1], '#e5e7eb');

    // العينين
    drawPart(headJoint, [-0.27, 0.55, 0.52], [0.22, 0.22, 0.06], '#22d3ee', 1);
    drawPart(headJoint, [ 0.27, 0.55, 0.52], [0.22, 0.22, 0.06], '#22d3ee', 1);

    // ★ إضافي: الأنتين
    if (EXTRAS) {
        drawPart(headJoint, [0, 1.1, 0], [0.08, 0.3, 0.08], '#94a3b8');
        drawPart(headJoint, [0, 1.33, 0], [0.16, 0.16, 0.16], '#ef4444', 1);
    }

    // side = -1 للشمال و +1 لليمين (بيعكس اتجاه الدوران)
    // phase = حركة المشي (عكس بعض في الجهتين)
    const sides = [
        { side: -1, arm: robot.leftArm,  elbow: robot.leftElbow,  leg: robot.leftLeg,  phase: swing },
        { side:  1, arm: robot.rightArm, elbow: robot.rightElbow, leg: robot.rightLeg, phase: -swing }
    ];

    for (const p of sides) {

        // الذراع (بتلف حوالين الكتف)
        const armJoint = multiplyAll(
            root, translation(p.side * 1.05, 0.8, 0),
            rotationX(25 * p.phase), rotationZ(p.side * p.arm)
        );
        drawPart(armJoint, [0, -0.55, 0], [0.4, 1.1, 0.4], '#64748b');

        // الكوع (بياخد حركة الذراع وبعدها حركته هو)
        const elbowJoint = multiplyAll(
            armJoint, translation(0, -1.1, 0),
            rotationX(-p.elbow - (walking ? 15 : 0))
        );
        drawPart(elbowJoint, [0, -0.5, 0], [0.35, 1, 0.35], '#94a3b8');
        drawPart(elbowJoint, [0, -1.1, 0], [0.42, 0.25, 0.42], '#f59e0b');   // اليد

        // الرجل (بتلف حوالين الورك)
        const legJoint = multiplyAll(
            root, translation(p.side * 0.45, -1, 0),
            rotationX(-(p.leg + 30 * p.phase))
        );
        drawPart(legJoint, [0, -0.6, 0], [0.5, 1.2, 0.5], '#475569');

        // الركبة والقدم
        const kneeJoint = multiplyAll(
            legJoint, translation(0, -1.2, 0),
            rotationX(40 * Math.max(0, -p.phase))
        );
        drawPart(kneeJoint, [0, -0.55, 0], [0.45, 1.1, 0.45], '#64748b');
        drawPart(kneeJoint, [0, -1.15, 0.15], [0.55, 0.2, 0.8], '#f59e0b');
    }
}

// =====================================
// 13. Controls
// =====================================

// بيغيّر قيمة جزء ويمنعها تعدّي الحدود، وبعدين يرسم من جديد
function move(name, amount) {
    const min = limits[name][0];
    const max = limits[name][1];
    robot[name] = Math.min(max, Math.max(min, robot[name] + amount));
    draw();
}

// =====================================
// 14. Walk
// =====================================

// خطوة مشي واحدة (بتتكرر كل 30 ملي ثانية)
function walkStep() {
    walkTime += 0.1;
    swing = Math.sin(walkTime);
    robot.x += direction * 0.03;
    if (Math.abs(robot.x) > 4.5) direction = -direction;

    // ★ إضافي: الروبوت بيلف ناحية اتجاهه وبينطّ
    if (EXTRAS) {
        turn += (direction * 90 - turn) * 0.1;
        bob = Math.abs(Math.cos(walkTime)) * 0.1;
    }
    draw();
}

function toggleWalk() {
    walking = !walking;
    document.getElementById("walkBtn").textContent = walking ? "Stop" : "Walk";

    if (walking) {
        walkTimer = setInterval(walkStep, 30);
    } else {
        clearInterval(walkTimer);
        swing = 0;
        turn = 0;
        bob = 0;
        draw();
    }
}

// =====================================
// 15. Reset
// =====================================

// إرجاع الروبوت لحالته الأصلية
function resetRobot() {
    clearInterval(walkTimer);
    Object.assign(robot, start);
    walking = false;
    swing = 0;
    turn = 0;
    bob = 0;
    camYaw = 25;
    camPitch = 15;
    document.getElementById("walkBtn").textContent = "Walk";
    draw();
}

// =====================================
// 16. ★ إضافي: تدوير الكاميرا بالسحب وأسهم الكيبورد
// =====================================

if (EXTRAS) {
    let dragging = false, lastX = 0, lastY = 0;

    canvas.onpointerdown = function (e) {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
    };

    canvas.onpointerup = function () { dragging = false; };

    canvas.onpointermove = function (e) {
        if (!dragging) return;
        camYaw += (e.clientX - lastX) * 0.5;
        camPitch = Math.min(70, Math.max(-10, camPitch + (e.clientY - lastY) * 0.5));
        lastX = e.clientX;
        lastY = e.clientY;
        draw();
    };

    addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") move('x', -0.2);
        if (e.key === "ArrowRight") move('x', 0.2);
    });
}

// رسم الروبوت أول ما الصفحة تفتح
draw();
