# 3D Robot Simulation

A Computer Graphics project: a 3D robot made of separate parts (cubes), displayed on a web page using **WebGL**. Every part moves independently using transformation matrices (Translation / Rotation / Scaling).

---

## 1. Project Idea

- The robot consists of: **head, body, eyes, arms, elbows, legs**.
- Each part is a cube whose size, color and position are controlled by matrices.
- Parts are linked in a parent/child hierarchy: when the arm moves, the elbow moves with it, and when the body moves, every part moves with it.
- The code follows the structure of the lab (section) code: same section order and function names, then extended.

## 2. Tools Used

| Tool | Purpose |
|---|---|
| Visual Studio Code | Writing the code |
| HTML | Page, canvas and buttons |
| CSS | Page styling |
| JavaScript | Matrices, movement and control |
| WebGL | 3D rendering |
| Google Chrome | Running the project |
| Live Server (VS Code extension) | Running the project in the browser easily |

## 3. Files

```
Robot/
├── index.html   ← page, canvas and control buttons
├── style.css    ← page and button styling
├── script.js    ← all drawing and movement code (WebGL + JavaScript)
└── README.md    ← this file
```

> The three files (`index.html`, `style.css`, `script.js`) must be in the **same folder**.

## 4. How to Run

1. Open **VS Code** and install the **Live Server** extension (by Ritwick Dey) once.
2. Open the project folder with **File → Open Folder**.
3. Right-click `index.html` → **Open with Live Server** (or click **Go Live** in the status bar).
4. **Chrome** opens automatically and the robot appears.

If the page is blank: press **F12** → **Console** tab and read the red error message (usually a wrong file name or a file that is not in the same folder).

## 5. Controls

The buttons are labeled in Arabic in the page. Their functions:

| Button | Function |
|---|---|
| Head left / right | Rotate the head |
| Left / right arm, up / down | Raise and lower each arm independently |
| Left / right elbow, + / - | Bend each elbow independently |
| Left / right leg, forward / back | Move each leg independently |
| Robot left / right | Move the whole robot (Translation) |
| Enlarge / Shrink | Change the size of the whole robot (Scaling) |
| **Walk / Stop** | Start and stop the walking motion |
| **Reset** | Return the robot to its original pose |

Extra shortcuts: **arrow keys** (left and right) to move the robot, and **mouse drag** on the canvas to rotate the camera.

## 6. Code Structure in `script.js`

The sections follow the same order as the lab code:

| Section | Name | Description |
|---|---|---|
| 1 | Setup WebGL | Get the canvas, enable WebGL and the depth test |
| 2 | Cube Vertices | Cube points: 6 faces, each face is 2 triangles (36 vertices) |
| 3 | Vertex Shader | Applies the matrix to every vertex |
| 4 | Fragment Shader | Sets the color and applies lighting |
| 5 | Create Shader Function | Creates and compiles a shader |
| 6 | Create WebGL Program | Links the shaders into one program |
| 7 | Create Buffer | Sends the vertices to the GPU |
| 8 | Connect Buffer to Shader | Connects the data to the shader variables |
| 9 | Robot Values | Part angles and their limits |
| 10 | Matrices | Translation, Scaling, Rotation, Perspective and multiplication |
| 11 | Draw One Part | Draws a single cube (one part) |
| 12 | Draw Robot | Draws the whole robot in hierarchical order |
| 13 | Controls | The `move` function used by the buttons |
| 14 | Walk | Walking motion |
| 15 | Reset | Restore the original pose |
| 16 | ★ Extras | Camera rotation by dragging and keyboard arrows |

## 7. Key Concepts (for the discussion)

**A) A square/cube is made of triangles.** WebGL draws triangles only. Each face of the cube is a square made of two triangles, so the cube is 6 faces = 12 triangles = 36 vertices.

**B) Matrices.** Every transformation is a 4×4 matrix:
- `translation(x, y, z)` for moving.
- `rotationX / Y / Z(degrees)` for rotating.
- `scaling(x, y, z)` for enlarging and shrinking.
- `multiply` and `multiplyAll` for multiplying matrices one after another.

**C) Parent/child hierarchy.** Each part takes its parent's matrix, then multiplies its own movement on top:

```js
const armJoint   = multiplyAll(root, translation(...), rotationZ(...));              // arm from the body
const elbowJoint = multiplyAll(armJoint, translation(0, -1.1, 0), rotationX(...));   // elbow from the arm
```

That is why the elbow and the hand move together with the arm.

**D) Shaders.**
- The Vertex Shader multiplies every vertex by the `transform` matrix.
- The Fragment Shader takes `color` and darkens faces pointing away from the light (using `normal`).

**E) Walking.** The `walkStep` function repeats every 30 ms. It computes `swing = Math.sin(walkTime)` and adds it to the leg and arm angles with opposite signs on the two sides, so the limbs move alternately.

## 8. Extra Features (★)

Controlled by a single variable at the top of `script.js`:

```js
const EXTRAS = true;   // false = required part only
```

Extras: floor with grid and shadow, belt and chest light, antenna, the robot turns toward its walking direction and bobs, camera rotation by dragging, keyboard arrows. All of them are marked with ★ in the code.

## 9. Easy Modifications

- **Change a part's color:** edit the color code (for example `'#3b82f6'`) in that part's `drawPart` call inside `draw()`.
- **Change a part's size:** edit the numbers in `size` (width, height, depth).
- **Walking speed:** change `0.1` in `walkTime += 0.1` or the `30` in `setInterval`.
- **Movement limits:** edit `limits` in section 9.

## 10. Notes

- Works on any browser that supports WebGL (Chrome recommended).
- No external libraries: plain JavaScript and WebGL.
