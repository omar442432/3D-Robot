// Set to false for the required part only (no floor, antenna, camera...)
const EXTRAS = true;

// =====================================
// 1. Setup WebGL
// =====================================

// Get the Canvas and enable WebGL
const canvas = document.getElementById("canvas");
const gl = canvas.getContext("webgl");
gl.enable(gl.DEPTH_TEST);   // So that near parts cover far ones

// =====================================
// 2. Cube Vertices
// =====================================

// The base cube: 6 faces, each square face = 2 triangles
// Each vertex = 3 position values (x,y,z) + 3 face direction values (for lighting)
const vertices = new Float32Array([
    // Front
    -0.5,-0.5, 0.5,  0,0,1,    0.5,-0.5, 0.5,  0,0,1,    0.5, 0.5, 0.5,  0,0,1,
    -0.5,-0.5, 0.5,  0,0,1,    0.5, 0.5, 0.5,  0,0,1,   -0.5, 0.5, 0.5,  0,0,1,
    // Back
     0.5,-0.5,-0.5,  0,0,-1,  -0.5,-0.5,-0.5,  0,0,-1,  -0.5, 0.5,-0.5,  0,0,-1,
     0.5,-0.5,-0.5,  0,0,-1,  -0.5, 0.5,-0.5,  0,0,-1,   0.5, 0.5,-0.5,  0,0,-1,
    // Right
     0.5,-0.5, 0.5,  1,0,0,    0.5,-0.5,-0.5,  1,0,0,    0.5, 0.5,-0.5,  1,0,0,
     0.5,-0.5, 0.5,  1,0,0,    0.5, 0.5,-0.5,  1,0,0,    0.5, 0.5, 0.5,  1,0,0,
    // Left
    -0.5,-0.5,-0.5, -1,0,0,   -0.5,-0.5, 0.5, -1,0,0,   -0.5, 0.5, 0.5, -1,0,0,
    -0.5,-0.5,-0.5, -1,0,0,   -0.5, 0.5, 0.5, -1,0,0,   -0.5, 0.5,-0.5, -1,0,0,
    // Top
    -0.5, 0.5, 0.5,  0,1,0,    0.5, 0.5, 0.5,  0,1,0,    0.5, 0.5,-0.5,  0,1,0,
    -0.5, 0.5, 0.5,  0,1,0,    0.5, 0.5,-0.5,  0,1,0,   -0.5, 0.5,-0.5,  0,1,0,
    // Bottom
    -0.5,-0.5,-0.5,  0,-1,0,   0.5,-0.5,-0.5,  0,-1,0,   0.5,-0.5, 0.5,  0,-1,0,
    -0.5,-0.5,-0.5,  0,-1,0,   0.5,-0.5, 0.5,  0,-1,0,  -0.5,-0.5, 0.5,  0,-1,0
]);

// =====================================
// 3. Vertex Shader
// =====================================

// Takes the coordinates of each vertex
// and applies the Transformation Matrix to it
const vertexShaderSource = `
attribute vec3 position;
attribute vec3 normal;

uniform mat4 transform;   // Position of the part on the screen
uniform mat4 model;       // Position of the part in the world (for lighting)

varying vec3 vNormal;

void main() {
    vNormal = mat3(model) * normal;
    gl_Position = transform * vec4(position, 1.0);
}
`;

// =====================================
// 4. Fragment Shader
// =====================================

// Sets the color of each part and darkens faces pointing away from the light
const fragmentShaderSource = `
precision mediump float;

varying vec3 vNormal;
uniform vec3 color;
uniform float glow;   // 1 = the part glows (like the eyes)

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

// Send the cube coordinates to the GPU
const buffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

// =====================================
// 8. Connect Buffer to Shader
// =====================================

// Connect position data to the position variable (first 3 values of each vertex)
const position = gl.getAttribLocation(program, "position");
gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
gl.enableVertexAttribArray(position);

// Connect direction data to the normal variable (second 3 values)
const normal = gl.getAttribLocation(program, "normal");
gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
gl.enableVertexAttribArray(normal);

// Get the locations of the variables we will send values to
const transformLocation = gl.getUniformLocation(program, "transform");
const modelLocation = gl.getUniformLocation(program, "model");
const colorLocation = gl.getUniformLocation(program, "color");
const glowLocation = gl.getUniformLocation(program, "glow");

// =====================================
// 9. Robot Values
// =====================================

// Part angles in degrees + robot position and size
const robot = {
    head: 0,
    leftArm: 0,    rightArm: 0,
    leftElbow: 10, rightElbow: 10,
    leftLeg: 0,    rightLeg: 0,
    x: 0,          // Translation
    size: 1        // Scaling
};

const start = { ...robot };   // Copy used by Reset

// Minimum and maximum value for each part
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
let swing = 0;          // Walking motion (from -1 to 1)
let direction = 1;
let walkTimer;

let camYaw = 25;        // Camera rotation
let camPitch = 15;
let turn = 0;           // ★ Robot turn while walking
let bob = 0;            // ★ Robot bounce while walking

let viewProjection;

// =====================================
// 10. Matrices (Translation / Scaling / Rotation)
// =====================================

// All are Column-major, like in the lab section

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

// Perspective: makes far objects look smaller
function perspective(fovDegrees, aspect, near, far) {
    const f = 1 / Math.tan(fovDegrees * Math.PI / 360);
    return [f / aspect,0,0,0,  0,f,0,0,
            0,0,(far + near) / (near - far),-1,  0,0,2 * far * near / (near - far),0];
}

// Multiply two matrices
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

// Multiply several matrices one after another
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

// Draws a single cube (one part of the robot)
// joint = joint matrix, offset = position inside it, size = its size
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

    // Camera
    viewProjection = multiplyAll(
        perspective(40, 800 / 500, 0.1, 60),
        translation(0, 0.8, -15),
        rotationX(camPitch),
        rotationY(camYaw)
    );

    // ★ Extra: floor, grid and shadow
    if (EXTRAS) {
        drawPart(identity, [0, -3.55, 0], [14, 0.1, 14], '#1a2234');
        for (let i = -6; i <= 6; i += 2) {
            drawPart(identity, [0, -3.49, i], [14, 0.01, 0.04], '#2d3a55');
            drawPart(identity, [i, -3.49, 0], [0.04, 0.01, 14], '#2d3a55');
        }
        drawPart(identity, [robot.x, -3.48, 0], [2.6 * robot.size, 0.01, 1.8 * robot.size], '#0a0e17');
    }

    // The whole robot: Translation + turn + Scaling
    const s = robot.size;
    const root = multiplyAll(
        translation(robot.x, bob + 3.4 * (s - 1), 0),
        rotationY(turn),
        scaling(s, s, s)
    );

    // Body
    drawPart(root, [0, 0, 0], [1.6, 2, 1], '#3b82f6');

    // ★ Extra: belt and chest light
    if (EXTRAS) {
        drawPart(root, [0, -0.8, 0], [1.66, 0.2, 1.06], '#1e3a8a');
        drawPart(root, [0, 0.3, 0.51], [0.5, 0.5, 0.04], '#22d3ee', 1);
    }

    // Head (rotates around its neck)
    const headJoint = multiplyAll(root, translation(0, 1, 0), rotationY(robot.head));
    drawPart(headJoint, [0, 0.5, 0], [1.1, 0.9, 1], '#e5e7eb');

    // Eyes
    drawPart(headJoint, [-0.27, 0.55, 0.52], [0.22, 0.22, 0.06], '#22d3ee', 1);
    drawPart(headJoint, [ 0.27, 0.55, 0.52], [0.22, 0.22, 0.06], '#22d3ee', 1);

    // ★ Extra: antenna
    if (EXTRAS) {
        drawPart(headJoint, [0, 1.1, 0], [0.08, 0.3, 0.08], '#94a3b8');
        drawPart(headJoint, [0, 1.33, 0], [0.16, 0.16, 0.16], '#ef4444', 1);
    }

    // side = -1 for left and +1 for right (flips the rotation direction)
    // phase = walking motion (opposite on the two sides)
    const sides = [
        { side: -1, arm: robot.leftArm,  elbow: robot.leftElbow,  leg: robot.leftLeg,  phase: swing },
        { side:  1, arm: robot.rightArm, elbow: robot.rightElbow, leg: robot.rightLeg, phase: -swing }
    ];

    for (const p of sides) {

        // Arm (rotates around the shoulder)
        const armJoint = multiplyAll(
            root, translation(p.side * 1.05, 0.8, 0),
            rotationX(25 * p.phase), rotationZ(p.side * p.arm)
        );
        drawPart(armJoint, [0, -0.55, 0], [0.4, 1.1, 0.4], '#64748b');

        // Elbow (takes the arm's movement, then adds its own)
        const elbowJoint = multiplyAll(
            armJoint, translation(0, -1.1, 0),
            rotationX(-p.elbow - (walking ? 15 : 0))
        );
        drawPart(elbowJoint, [0, -0.5, 0], [0.35, 1, 0.35], '#94a3b8');
        drawPart(elbowJoint, [0, -1.1, 0], [0.42, 0.25, 0.42], '#f59e0b');   // Hand

        // Leg (rotates around the hip)
        const legJoint = multiplyAll(
            root, translation(p.side * 0.45, -1, 0),
            rotationX(-(p.leg + 30 * p.phase))
        );
        drawPart(legJoint, [0, -0.6, 0], [0.5, 1.2, 0.5], '#475569');

        // Knee and foot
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

// Changes a part's value, keeps it within the limits, then redraws
function move(name, amount) {
    const min = limits[name][0];
    const max = limits[name][1];
    robot[name] = Math.min(max, Math.max(min, robot[name] + amount));
    draw();
}

// =====================================
// 14. Walk
// =====================================

// One walking step (repeats every 30 milliseconds)
function walkStep() {
    walkTime += 0.1;
    swing = Math.sin(walkTime);
    robot.x += direction * 0.03;
    if (Math.abs(robot.x) > 4.5) direction = -direction;

    // ★ Extra: the robot turns toward its direction and bounces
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

// Return the robot to its original pose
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
// 16. ★ Extras: camera rotation by dragging and keyboard arrows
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

// Draw the robot when the page opens
draw();
