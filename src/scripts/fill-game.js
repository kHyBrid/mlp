// 星光熠熠 · 一笔画
// . = 可走格；# = 障碍物。每个可走格只能经过一次。

const LEVELS = [
    {
        name: "星光小径",
        map: [
            "....#",
            "#....",
            ".....",
            "....#",
            "..#.."
        ],
        start: { x: 0, y: 0 }
    },
    {
        name: "紫色回廊",
        map: [
            "...#..",
            "......",
            "....#.",
            "...#..",
            ".#.#..",
            "...##."
        ],
        start: { x: 0, y: 0 }
    }
];

const CELL_SIZE = 64;
const gameRoot = document.getElementById("gameRoot");
const HEAD_IMAGE_PATH = gameRoot?.dataset.headImage || "";

const DIRECTIONS = {
    up:    { x: 0, y: -1, angle: -Math.PI / 2 },
    right: { x: 1, y: 0, angle: 0 },
    down:  { x: 0, y: 1, angle: Math.PI / 2 },
    left:  { x: -1, y: 0, angle: Math.PI }
};

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const levelSelect = document.getElementById("levelSelect");
const progressCount = document.getElementById("progressCount");
const gameStatus = document.getElementById("gameStatus");
const undoButton = document.getElementById("undoButton");
const restartButton = document.getElementById("restartButton");

const headImage = new Image();
let hasHeadImage = false;
headImage.onload = () => {
    hasHeadImage = true;
    drawBoard();
};
headImage.onerror = () => {
    hasHeadImage = false;
};
if (HEAD_IMAGE_PATH) {
    headImage.src = HEAD_IMAGE_PATH;
}

let levelIndex = 0;
let map = [];
let rows = 0;
let cols = 0;
let obstacles = new Set();
let visited = new Set();
let path = [];
let openCellCount = 0;
let facing = DIRECTIONS.right;
let won = false;

function keyOf(x, y) {
    return `${x},${y}`;
}

function setStatus(message) {
    gameStatus.textContent = message;
}

function loadLevel(index) {
    levelIndex = index;
    const level = LEVELS[levelIndex];
    map = level.map;
    rows = map.length;
    cols = map[0].length;
    obstacles = new Set();

    for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
            if (map[y][x] === "#") {
                obstacles.add(keyOf(x, y));
            }
        }
    }

    openCellCount = rows * cols - obstacles.size;
    canvas.width = cols * CELL_SIZE;
    canvas.height = rows * CELL_SIZE;

    path = [{ x: level.start.x, y: level.start.y }];
    visited = new Set([keyOf(level.start.x, level.start.y)]);
    facing = DIRECTIONS.right;
    won = false;

    levelSelect.value = String(index);
    setStatus("方向键 / WASD 移动，每个格子只能经过一次。");
    updateInterface();
    drawBoard();
}

function updateInterface() {
    progressCount.textContent = `已填 ${visited.size} / ${openCellCount} 格`;
    undoButton.disabled = path.length <= 1;
    levelSelect.disabled = false;
}

function drawCellBackground() {
    for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
            ctx.fillStyle = (x + y) % 2 === 0 ? "#FBF9FC" : "#F5EFF8";
            ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
    }
}

function drawBody() {
    const points = path.map((point) => ({
        x: point.x * CELL_SIZE + CELL_SIZE / 2,
        y: point.y * CELL_SIZE + CELL_SIZE / 2
    }));

    if (points.length === 1) {
        ctx.beginPath();
        ctx.arc(points[0].x, points[0].y, CELL_SIZE * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = "#B69ACD";
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#76518F";
        ctx.stroke();
        return;
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 深紫色外轮廓与薰衣草紫主体，表现一条连续且不重叠的身体。
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = "#76518F";
    ctx.lineWidth = CELL_SIZE * 0.58;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = "#B69ACD";
    ctx.lineWidth = CELL_SIZE * 0.48;
    ctx.stroke();

    // 细浅色中线，让身体更容易与格子背景区分。
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = "#E9DDF2";
    ctx.lineWidth = CELL_SIZE * 0.07;
    ctx.stroke();
}

function drawObstacle(x, y) {
    const inset = 5;
    const left = x * CELL_SIZE + inset;
    const top = y * CELL_SIZE + inset;
    const size = CELL_SIZE - inset * 2;

    ctx.fillStyle = "#493858";
    ctx.fillRect(left, top, size, size);
    ctx.fillStyle = "#43B9A7";
    ctx.font = `${CELL_SIZE * 0.42}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦", x * CELL_SIZE + CELL_SIZE / 2, y * CELL_SIZE + CELL_SIZE / 2 + 1);
}

function drawHead() {
    const head = path[path.length - 1];
    if (!head) return;

    const centerX = head.x * CELL_SIZE + CELL_SIZE / 2;
    const centerY = head.y * CELL_SIZE + CELL_SIZE / 2;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(facing.angle);

    if (hasHeadImage) {
        // 素材默认朝右，移动时随方向旋转。
        const size = CELL_SIZE * 0.88;
        ctx.drawImage(headImage, -size / 2, -size / 2, size, size);
    } else {
        // 未添加角色图片时的占位头部。
        ctx.beginPath();
        ctx.arc(0, 0, CELL_SIZE * 0.31, 0, Math.PI * 2);
        ctx.fillStyle = "#76518F";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#493858";
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `bold ${CELL_SIZE * 0.38}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("S", 0, 1);
    }

    ctx.restore();
}

function drawGrid() {
    ctx.strokeStyle = "#D9CBE3";
    ctx.lineWidth = 1;

    for (let x = 0; x <= cols; x += 1) {
        ctx.beginPath();
        ctx.moveTo(x * CELL_SIZE + 0.5, 0);
        ctx.lineTo(x * CELL_SIZE + 0.5, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y <= rows; y += 1) {
        ctx.beginPath();
        ctx.moveTo(0, y * CELL_SIZE + 0.5);
        ctx.lineTo(canvas.width, y * CELL_SIZE + 0.5);
        ctx.stroke();
    }
}

function drawWinMessage() {
    ctx.fillStyle = "rgba(73, 56, 88, 0.82)";
    ctx.fillRect(0, canvas.height / 2 - 34, canvas.width, 68);
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 23px Arial, Microsoft YaHei, sans-serif";
    ctx.fillText("完成！", canvas.width / 2, canvas.height / 2);
}

function drawBoard() {
    if (!ctx || !map.length) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawCellBackground();
    drawBody();

    obstacles.forEach((key) => {
        const [x, y] = key.split(",").map(Number);
        drawObstacle(x, y);
    });

    drawGrid();
    drawHead();

    if (won) drawWinMessage();
}

function legalMovesFrom(point) {
    return Object.entries(DIRECTIONS).filter(([, direction]) => {
        const x = point.x + direction.x;
        const y = point.y + direction.y;
        return x >= 0 && x < cols && y >= 0 && y < rows
            && !obstacles.has(keyOf(x, y))
            && !visited.has(keyOf(x, y));
    });
}

function move(directionName) {
    if (won) return;
    const direction = DIRECTIONS[directionName];
    if (!direction) return;

    const head = path[path.length - 1];
    const next = { x: head.x + direction.x, y: head.y + direction.y };

    if (next.x < 0 || next.x >= cols || next.y < 0 || next.y >= rows) {
        setStatus("到边界了，换个方向。 ");
        return;
    }

    const nextKey = keyOf(next.x, next.y);
    if (obstacles.has(nextKey)) {
        setStatus("这里有障碍物，不能通过。");
        return;
    }

    if (visited.has(nextKey)) {
        setStatus("身体不能重叠！撤销一步或换个方向。");
        return;
    }

    facing = direction;
    path.push(next);
    visited.add(nextKey);

    if (visited.size === openCellCount) {
        won = true;
        setStatus("完成！你用一笔走遍了所有空格。");
    } else if (legalMovesFrom(next).length === 0) {
        setStatus("前面没有可走的格子，可以撤销一步。");
    } else {
        setStatus("方向键 / WASD 移动，每个格子只能经过一次。");
    }

    updateInterface();
    drawBoard();
}

function undoMove() {
    if (path.length <= 1) return;

    const removed = path.pop();
    visited.delete(keyOf(removed.x, removed.y));
    const previous = path[path.length - 1];
    const before = path[path.length - 2];

    if (before) {
        const dx = previous.x - before.x;
        const dy = previous.y - before.y;
        if (dx === 1) facing = DIRECTIONS.right;
        else if (dx === -1) facing = DIRECTIONS.left;
        else if (dy === 1) facing = DIRECTIONS.down;
        else if (dy === -1) facing = DIRECTIONS.up;
    }

    won = false;
    setStatus("已撤销一步。");
    updateInterface();
    drawBoard();
}

undoButton.addEventListener("click", undoMove);
restartButton.addEventListener("click", () => loadLevel(levelIndex));
levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value)));

document.querySelectorAll("[data-direction]").forEach((button) => {
    button.addEventListener("click", () => move(button.dataset.direction));
});

document.addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLInputElement
        || event.target instanceof HTMLSelectElement
        || event.target instanceof HTMLTextAreaElement) {
        return;
    }

    const key = event.key.toLowerCase();
    const keyMap = {
        arrowup: "up", w: "up",
        arrowright: "right", d: "right",
        arrowdown: "down", s: "down",
        arrowleft: "left", a: "left"
    };

    if (keyMap[key]) {
        event.preventDefault();
        move(keyMap[key]);
    }
});

loadLevel(0);
