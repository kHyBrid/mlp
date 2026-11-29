// 星光熠熠格子填充游戏
// 地图中的 # 表示障碍物，. 表示可以行走的格子。

const LEVELS = [
    {
        name: "第一关：起点",
        map: [
            "..........",
            "..##......",
            "......#...",
            "....#.....",
            ".#....#...",
            ".#........",
            "......##..",
            "....#.....",
            "..........",
            "...#......"
        ],
        start: { x: 0, y: 0 }
    },
    {
        name: "第二关：绕行",
        map: [
            "..........",
            ".##...#...",
            "...#......",
            ".....##...",
            "..#.......",
            "..#...#...",
            "......#...",
            "....#.....",
            "......##..",
            ".........."
        ],
        start: { x: 0, y: 0 }
    },
    {
        name: "第三关：迷宫",
        map: [
            "............",
            "..##........",
            "......#.....",
            "....#....##.",
            ".#....#.....",
            ".#..........",
            ".....##.....",
            "....#.......",
            "..........#.",
            "...#........",
            "...........#",
            "............"
        ],
        start: { x: 0, y: 0 }
    }
];

const TILE_SIZE = 48;
const HEAD_IMAGE_PATH = "assets/head.png";
const DIRECTIONS = {
    up: { x: 0, y: -1, angle: -Math.PI / 2 },
    right: { x: 1, y: 0, angle: 0 },
    down: { x: 0, y: 1, angle: Math.PI / 2 },
    left: { x: -1, y: 0, angle: Math.PI }
};

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const levelSelect = document.getElementById("levelSelect");
const levelName = document.getElementById("levelName");
const statusText = document.getElementById("gameStatus");
const filledCount = document.getElementById("filledCount");
const totalCount = document.getElementById("totalCount");
const trailLength = document.getElementById("trailLength");
const progressBar = document.getElementById("progressBar");
const undoButton = document.getElementById("undoButton");
const pauseButton = document.getElementById("pauseButton");
const restartButton = document.getElementById("restartButton");

const headImage = new Image();
let hasHeadImage = false;
headImage.onload = () => {
    hasHeadImage = true;
    drawBoard();
};
headImage.onerror = () => {
    hasHeadImage = false;
    drawBoard();
};
headImage.src = HEAD_IMAGE_PATH;

let levelIndex = 0;
let map = [];
let rows = 0;
let cols = 0;
let obstacles = new Set();
let visited = new Set();
let path = [];
let openCellCount = 0;
let paused = false;
let won = false;
let facing = DIRECTIONS.right;
let messageTimer = null;

function cellKey(x, y) {
    return `${x},${y}`;
}

function setStatus(message) {
    statusText.textContent = message;
}

function showTemporaryMessage(message) {
    setStatus(message);
    if (messageTimer) {
        window.clearTimeout(messageTimer);
    }
    messageTimer = window.setTimeout(() => {
        if (won) {
            setStatus("完成！星光熠熠填满了整张地图。");
        } else if (paused) {
            setStatus("游戏已暂停。");
        } else {
            setStatus("使用方向键或 WASD 移动");
        }
    }, 1300);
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
                obstacles.add(cellKey(x, y));
            }
        }
    }

    openCellCount = rows * cols - obstacles.size;
    canvas.width = cols * TILE_SIZE;
    canvas.height = rows * TILE_SIZE;

    path = [{ x: level.start.x, y: level.start.y }];
    visited = new Set([cellKey(level.start.x, level.start.y)]);
    facing = DIRECTIONS.right;
    paused = false;
    won = false;

    levelName.textContent = level.name;
    levelSelect.value = String(index);
    pauseButton.textContent = "暂停";
    setStatus("使用方向键或 WASD 移动");
    updateStats();
    drawBoard();
}

function updateStats() {
    filledCount.textContent = String(visited.size);
    totalCount.textContent = String(openCellCount);
    trailLength.textContent = String(path.length);
    const percent = openCellCount > 0 ? (visited.size / openCellCount) * 100 : 0;
    progressBar.style.width = `${percent}%`;
    undoButton.disabled = path.length <= 1 || paused;
    restartButton.disabled = false;
    levelSelect.disabled = false;
}

function drawRoundedBlock(x, y, size, color) {
    const inset = size * 0.12;
    const left = x * size + inset;
    const top = y * size + inset;
    const width = size - inset * 2;
    const height = size - inset * 2;
    const radius = size * 0.12;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(left + radius, top);
    ctx.lineTo(left + width - radius, top);
    ctx.quadraticCurveTo(left + width, top, left + width, top + radius);
    ctx.lineTo(left + width, top + height - radius);
    ctx.quadraticCurveTo(left + width, top + height, left + width - radius, top + height);
    ctx.lineTo(left + radius, top + height);
    ctx.quadraticCurveTo(left, top + height, left, top + height - radius);
    ctx.lineTo(left, top + radius);
    ctx.quadraticCurveTo(left, top, left + radius, top);
    ctx.closePath();
    ctx.fill();
}

function drawObstacle(x, y) {
    const inset = 4;
    const left = x * TILE_SIZE + inset;
    const top = y * TILE_SIZE + inset;
    const size = TILE_SIZE - inset * 2;

    ctx.fillStyle = "#76518F";
    ctx.fillRect(left, top, size, size);
    ctx.strokeStyle = "#493858";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left + 1, top + 1, size - 2, size - 2);
    ctx.fillStyle = "#E9B5D0";
    ctx.font = `${TILE_SIZE * 0.45}px Georgia`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦", x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2 + 1);
}

function drawBody() {
    if (path.length === 0) return;

    // 先把走过的格子染成浅紫色。
    visited.forEach((key) => {
        const [x, y] = key.split(",").map(Number);
        drawRoundedBlock(x, y, TILE_SIZE, "#E5D7EF");
    });

    // 再用连续线条画出身体，让拐弯处保持圆润。
    const points = path.map((point) => ({
        x: point.x * TILE_SIZE + TILE_SIZE / 2,
        y: point.y * TILE_SIZE + TILE_SIZE / 2
    }));

    if (points.length === 1) {
        ctx.beginPath();
        ctx.arc(points[0].x, points[0].y, TILE_SIZE * 0.31, 0, Math.PI * 2);
        ctx.fillStyle = "#A987C5";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#76518F";
        ctx.stroke();
        return;
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = "#76518F";
    ctx.lineWidth = TILE_SIZE * 0.72;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = "#B69ACD";
    ctx.lineWidth = TILE_SIZE * 0.59;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = "#E9DDF2";
    ctx.lineWidth = TILE_SIZE * 0.15;
    ctx.stroke();
}

function drawHead() {
    const head = path[path.length - 1];
    if (!head) return;

    const centerX = head.x * TILE_SIZE + TILE_SIZE / 2;
    const centerY = head.y * TILE_SIZE + TILE_SIZE / 2;
    const angle = facing.angle;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(angle);

    if (hasHeadImage) {
        // 图片默认应当朝右；移动方向变化时会随之旋转。
        const size = TILE_SIZE * 1.18;
        ctx.drawImage(headImage, -size / 2, -size / 2, size, size);
    } else {
        // 未放入角色图片时使用简易占位图形，不影响游戏运行。
        ctx.beginPath();
        ctx.arc(0, 0, TILE_SIZE * 0.39, 0, Math.PI * 2);
        ctx.fillStyle = "#76518F";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#493858";
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `bold ${TILE_SIZE * 0.43}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("S", 0, 1);
    }
    ctx.restore();
}

function drawOverlay(title, subtitle) {
    ctx.fillStyle = "rgba(73, 56, 88, 0.72)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 28px Arial, Microsoft YaHei, sans-serif";
    ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 14);
    ctx.font = "16px Arial, Microsoft YaHei, sans-serif";
    ctx.fillStyle = "#F2E7F7";
    ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 22);
}

function drawBoard() {
    if (!ctx || !map.length) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#FBF9FC";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 棋盘底色和格线。
    for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
            ctx.fillStyle = (x + y) % 2 === 0 ? "#FBF9FC" : "#F6F0F8";
            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
    }

    drawBody();

    obstacles.forEach((key) => {
        const [x, y] = key.split(",").map(Number);
        drawObstacle(x, y);
    });

    ctx.strokeStyle = "#D8C9E0";
    ctx.lineWidth = 1;
    for (let x = 0; x <= cols; x += 1) {
        ctx.beginPath();
        ctx.moveTo(x * TILE_SIZE + 0.5, 0);
        ctx.lineTo(x * TILE_SIZE + 0.5, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= rows; y += 1) {
        ctx.beginPath();
        ctx.moveTo(0, y * TILE_SIZE + 0.5);
        ctx.lineTo(canvas.width, y * TILE_SIZE + 0.5);
        ctx.stroke();
    }

    drawHead();

    if (paused) {
        drawOverlay("暂停中", "点击“继续”或按空格键");
    } else if (won) {
        drawOverlay("太棒了！", "星光熠熠填满了整张地图");
    }
}

function move(directionName) {
    if (paused || won) return;
    const direction = DIRECTIONS[directionName];
    if (!direction) return;

    const head = path[path.length - 1];
    const next = { x: head.x + direction.x, y: head.y + direction.y };

    if (next.x < 0 || next.x >= cols || next.y < 0 || next.y >= rows) {
        showTemporaryMessage("已经到达边界，换个方向吧。");
        return;
    }

    const nextKey = cellKey(next.x, next.y);
    if (obstacles.has(nextKey)) {
        showTemporaryMessage("前面有障碍物，不能通过。");
        return;
    }

    facing = direction;
    path.push(next);
    visited.add(nextKey);

    if (visited.size === openCellCount) {
        won = true;
        setStatus("完成！星光熠熠填满了整张地图。");
    }

    updateStats();
    drawBoard();
}

function undoMove() {
    if (paused || path.length <= 1) return;
    path.pop();
    visited = new Set(path.map((point) => cellKey(point.x, point.y)));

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
    updateStats();
    drawBoard();
}

function togglePause() {
    if (won) return;
    paused = !paused;
    pauseButton.textContent = paused ? "继续" : "暂停";
    setStatus(paused ? "游戏已暂停。" : "使用方向键或 WASD 移动");
    updateStats();
    drawBoard();
}

undoButton.addEventListener("click", undoMove);
pauseButton.addEventListener("click", togglePause);
restartButton.addEventListener("click", () => loadLevel(levelIndex));
levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value)));

document.querySelectorAll("[data-direction]").forEach((button) => {
    button.addEventListener("click", () => move(button.dataset.direction));
});

document.addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement) {
        return;
    }

    const key = event.key.toLowerCase();
    const keyMap = {
        arrowup: "up", w: "up",
        arrowright: "right", d: "right",
        arrowdown: "down", s: "down",
        arrowleft: "left", a: "left"
    };

    if (key === " ") {
        event.preventDefault();
        togglePause();
        return;
    }

    if (keyMap[key]) {
        event.preventDefault();
        move(keyMap[key]);
    }
});

loadLevel(0);
