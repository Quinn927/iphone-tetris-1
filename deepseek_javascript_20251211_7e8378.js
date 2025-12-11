// 俄罗斯方块游戏 - iPhone优化版
// 作者：阿问 | 玩家：Chovy

// ==================== 游戏配置 ====================
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 25; // iPhone上稍小的方块

// 方块颜色主题
const COLOR_THEMES = {
    classic: ['#FF0D72', '#0DC2FF', '#0DFF72', '#F538FF', '#FF8E0D', '#FFE138', '#3877FF'],
    neon: ['#FF0080', '#00FFEA', '#39FF14', '#FF00FF', '#FFFF00', '#FF6B35', '#00B4FF'],
    pastel: ['#FFB6C1', '#87CEEB', '#98FB98', '#DDA0DD', '#FFD700', '#FFA07A', '#B0E0E6']
};

// 方块形状
const SHAPES = [
    [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]], // I
    [[2,0,0], [2,2,2], [0,0,0]], // J
    [[0,0,3], [3,3,3], [0,0,0]], // L
    [[4,4], [4,4]], // O
    [[0,5,5], [5,5,0], [0,0,0]], // S
    [[0,6,0], [6,6,6], [0,0,0]], // T
    [[7,7,0], [0,7,7], [0,0,0]]  // Z
];

// ==================== 游戏状态 ====================
let board = [];
let score = 0;
let level = 1;
let lines = 0;
let highScore = 0;
let gameOver = false;
let isPaused = false;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

// 当前和下一个方块
let player = { pos: {x: 0, y: 0}, matrix: null };
let nextPiece = null;
let currentColorTheme = 'classic';

// DOM元素
const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');

// 游戏设置
const settings = {
    vibration: true,
    sound: true,
    difficulty: 2
};

// ==================== 工具函数 ====================
function createMatrix(w, h) {
    const matrix = [];
    while (h--) matrix.push(new Array(w).fill(0));
    return matrix;
}

function createPiece(type) {
    const shape = type === undefined ? 
        SHAPES[Math.floor(Math.random() * SHAPES.length)] : 
        SHAPES[type];
    
    return {
        matrix: shape,
        pos: { x: Math.floor(COLS/2) - Math.floor(shape[0].length/2), y: 0 }
    };
}

// ==================== 绘制函数 ====================
function drawBlock(ctx, x, y, colorIndex) {
    const colors = COLOR_THEMES[currentColorTheme];
    const color = colors[colorIndex - 1] || '#FFFFFF';
    
    // 绘制方块主体
    ctx.fillStyle = color;
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    
    // 3D效果
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, 3);
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, 3, BLOCK_SIZE);
    
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x * BLOCK_SIZE + BLOCK_SIZE - 3, y * BLOCK_SIZE, 3, BLOCK_SIZE);
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE + BLOCK_SIZE - 3, BLOCK_SIZE, 3);
    
    // 边框
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
}

function drawBoard() {
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 绘制背景网格
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 0.5;
    for (let x = 0; x < COLS; x++) {
        for (let y = 0; y < ROWS; y++) {
            ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        }
    }
    
    // 绘制已固定的方块
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (board[y][x]) {
                drawBlock(ctx, x, y, board[y][x]);
            }
        }
    }
    
    // 绘制当前下落的方块
    if (player.matrix) {
        for (let y = 0; y < player.matrix.length; y++) {
            for (let x = 0; x < player.matrix[y].length; x++) {
                if (player.matrix[y][x]) {
                    drawBlock(ctx, 
                        x + player.pos.x, 
                        y + player.pos.y, 
                        player.matrix[y][x]
                    );
                }
            }
        }
    }
}

function drawNextPiece() {
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    
    if (!nextPiece) return;
    
    const offsetX = (4 - nextPiece.matrix[0].length) * 10;
    const offsetY = (4 - nextPiece.matrix.length) * 10;
    
    for (let y = 0; y < nextPiece.matrix.length; y++) {
        for (let x = 0; x < nextPiece.matrix[y].length; x++) {
            if (nextPiece.matrix[y][x]) {
                const colors = COLOR_THEMES[currentColorTheme];
                nextCtx.fillStyle = colors[nextPiece.matrix[y][x] - 1];
                nextCtx.fillRect(
                    x * 15 + offsetX, 
                    y * 15 + offsetY, 
                    14, 14
                );
                
                nextCtx.strokeStyle = 'rgba(255,255,255,0.5)';
                nextCtx.strokeRect(
                    x * 15 + offsetX, 
                    y * 15 + offsetY, 
                    14, 14
                );
            }
        }
    }
}

// ==================== 游戏逻辑 ====================
function collide(board, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; y++) {
        for (let x = 0; x < m[y].length; x++) {
            if (m[y][x] && 
                (board[y + o.y] && board[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function merge(board, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                board[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function rotate(matrix, dir) {
    const result = matrix.map((_, i) => 
        matrix.map(col => col[i])
    );
    return dir > 0 ? result.map(row => row.reverse()) : result.reverse();
}

function playerRotate(dir) {
    if (isPaused || gameOver) return;
    
    const pos = player.pos.x;
    const original = player.matrix;
    
    player.matrix = rotate(player.matrix, dir);
    
    // 碰撞修正
    while (collide(board, player)) {
        player.pos.x += 1;
        if (player.pos.x - pos > 2) {
            player.pos.x = pos;
            player.matrix = original;
            return;
        }
    }
    
    if (settings.vibration && navigator.vibrate) {
        navigator.vibrate(20);
    }
}

function playerMove(dir) {
    if (isPaused || gameOver) return;
    
    player.pos.x += dir;
    if (collide(board, player)) {
        player.pos.x -= dir;
    }
}

function playerDrop() {
    if (isPaused || gameOver) return;
    
    player.pos.y++;
    if (collide(board, player)) {
        player.pos.y--;
        merge(board, player);
        resetPlayer();
        sweep();
        updateScore();
    }
    dropCounter = 0;
}

function playerHardDrop() {
    if (isPaused || gameOver) return;
    
    while (!collide(board, player)) {
        player.pos.y++;
    }
    player.pos.y--;
    merge(board, player);
    resetPlayer();
    sweep();
    updateScore();
    dropCounter = 0;
}

function resetPlayer() {
    player.matrix = nextPiece ? nextPiece.matrix : createPiece().matrix;
    player.pos.y = 0;
    player.pos.x = Math.floor(COLS/2) - Math.floor(player.matrix[0].length/2);
    
    nextPiece = createPiece();
    drawNextPiece();
    
    if (collide(board, player)) {
        gameOver = true;
        showGameOver();
    }
}

function sweep() {
    let rowCount = 0;
    
    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== 0)) {
            const row = board.splice(y, 1)[0].fill(0);
            board.unshift(row);
            y++;
            rowCount++;
        }
    }
    
    if (rowCount > 0) {
        // 更新分数
        lines += rowCount;
        const points = [100, 300, 500, 800][rowCount - 1] || 1000;
        score += points * level;
        
        // 更新等级
        level = Math.floor(lines / 10) + 1;
        dropInterval = Math.max(100, 1000 - (level - 1) * 100 - (settings.difficulty - 1) * 200);
        
        // 震动反馈
        if (settings.vibration && navigator.vibrate) {
            navigator.vibrate([50, 30, 50]);
        }
        
        // 更新最高分
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('tetris-highscore', highScore);
        }
    }
}

// ==================== UI更新 ====================
function updateScore() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
    document.getElementById('high-score').textContent = highScore;
}

function showGameOver() {
    document.getElementById('overlay-title').textContent = '游戏结束！';
    document.getElementById('overlay-text').textContent = `最终分数: ${score}`;
    document.getElementById('game-overlay').style.display = 'flex';
}

function showPause() {
    document.getElementById('overlay-title').textContent = '游戏暂停';
    document.getElementById('overlay-text').textContent = '点击继续游戏';
    document.getElementById('game-overlay').style.display = 'flex';
}

function hideOverlay() {
    document.getElementById('game-overlay').style.display = 'none';
}

// ==================== 触摸控制 ====================
class TouchControls {
    constructor() {
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.touchStartTime = 0;
        this.init();
    }
    
    init() {
        // 按钮控制
        document.querySelectorAll('.control-btn').forEach(btn => {
            const action = btn.getAttribute('data-action');
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.handleAction(action);
                this.addPressEffect(btn);
            });
            
            btn.addEventListener('touchend', () => {
                this.removePressEffect(btn);
            });
        });
        
        // 滑动手势
        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this.touchStartX = touch.clientX;
            this.touchStartY = touch.clientY;
            this.touchStartTime = Date.now();
        }, { passive: false });
        
        canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            if (!this.touchStartX) return;
            
            const touch = e.changedTouches[0];
            const deltaX = touch.clientX - this.touchStartX;
            const deltaY = touch.clientY - this.touchStartY;
            const deltaTime = Date.now() - this.touchStartTime;
            
            // 判断手势类型
            if (deltaTime < 300) { // 短时间手势
                const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
                
                if (distance > 20) { // 有效滑动
                    if (Math.abs(deltaX) > Math.abs(deltaY)) {
                        // 水平滑动
                        deltaX > 0 ? this.handleAction('right') : this.handleAction('left');
                    } else {
                        // 垂直滑动
                        deltaY > 0 ? this.handleAction('down') : this.handleAction('rotate');
                    }
                } else {
                    // 轻点 - 直接落下
                    this.handleAction('drop');
                }
            }
            
            this.touchStartX = this.touchStartY = 0;
        }, { passive: false });
    }
    
    handleAction(action) {
        if (gameOver) return;
        
        switch(action) {
            case 'rotate': playerRotate(1); break;
            case 'left': playerMove(-1); break;
            case 'right': playerMove(1); break;
            case 'down': 
                playerDrop();
                score += 1;
                updateScore();
                break;
            case 'drop':
                playerHardDrop();
                score += 2;
                updateScore();
                break;
        }
        
        drawBoard();
        
        // 震动反馈
        if (settings.vibration && navigator.vibrate) {
            navigator.vibrate(10);
        }
    }
    
    addPressEffect(btn) {
        btn.style.transform = 'scale(0.95)';
        btn.style.opacity = '0.8';
    }
    
    removePressEffect(btn) {
        setTimeout(() => {
            btn.style.transform = '';
            btn.style.opacity = '';
        }, 100);
    }
}

// ==================== 游戏控制 ====================
function togglePause() {
    if (gameOver) return;
    
    isPaused = !isPaused;
    if (isPaused) {
        showPause();
        document.getElementById('pause-btn').innerHTML = '<i class="fas fa-play"></i><span>继续</span>';
    } else {
        hideOverlay();
        document.getElementById('pause-btn').innerHTML = '<i class="fas fa-pause"></i><span>暂停</span>';
        lastTime = performance.now();
    }
}

function resumeGame() {
    isPaused = false;
    hideOverlay();
    document.getElementById('pause-btn').innerHTML = '<i class="fas fa-pause"></i><span>暂停</span>';
    lastTime = performance.now();
}

function restartGame() {
    board = createMatrix(COLS, ROWS);
    score = 0;
    level = 1;
    lines = 0;
    gameOver = false;
    isPaused = false;
    dropInterval = 1000;
    
    nextPiece = createPiece();
    resetPlayer();
    hideOverlay();
    updateScore();
    drawNextPiece();
    
    document.getElementById('pause-btn').innerHTML = '<i class="fas fa-pause"></i><span>暂停</span>';
}

// ==================== 设置管理 ====================
function loadSettings() {
    const saved = localStorage.getItem('tetris-settings');
    if (saved) {
        Object.assign(settings, JSON.parse(saved));
    }
    
    const savedHighScore = localStorage.getItem('tetris-highscore');
    if (savedHighScore) {
        highScore = parseInt(savedHighScore);
        document.getElementById('high-score').textContent = highScore;
    }
    
    // 更新UI
    document.getElementById('vibration').checked = settings.vibration;
    document.getElementById('sound').checked = settings.sound;
    document.getElementById('difficulty').value = settings.difficulty;
    
    // 颜色主题
    const themeSelect = document.getElementById('color-theme');
    themeSelect.value = currentColorTheme;
    themeSelect.addEventListener('change', (e) => {
        currentColorTheme = e.target.value;
        drawBoard();
        drawNextPiece();
    });
}

function saveSettings() {
    settings.vibration = document.getElementById('vibration').checked;
    settings.sound = document.getElementById('sound').checked;
    settings.difficulty = parseInt(document.getElementById('difficulty').value);
    currentColorTheme = document.getElementById('color-theme').value;
    
    localStorage.setItem('tetris-settings', JSON.stringify(settings));
    
    // 更新游戏难度
    dropInterval = Math.max(100, 1000 - (level - 1) * 100 - (settings.difficulty - 1) * 200);
    
    alert('设置已保存！');
    hideSettings();
}

// ==================== 游戏循环 ====================
function update(time = 0) {
    const deltaTime = time - lastTime;
    lastTime = time;
    
    if (!isPaused && !gameOver) {
        dropCounter += deltaTime;
        if (dropCounter > dropInterval) {
            playerDrop();
        }
    }
    
    drawBoard();
    requestAnimationFrame(update);
}

// ==================== 初始化 ====================
function initGame() {
    // 设置Canvas尺寸
    canvas.width = COLS * BLOCK_SIZE;
    canvas.height = ROWS * BLOCK_SIZE;
    nextCanvas.width = 80;
    nextCanvas.height = 80;
    
    // 加载设置
    loadSettings();
    
    // 初始化游戏
    board = createMatrix(COLS, ROWS);
    nextPiece = createPiece();
    resetPlayer();
    updateScore();
    drawNextPiece();
    
    // 初始化触摸控制
    new TouchControls();
    
    // 键盘控制（连接外置键盘时）
    document.addEventListener('keydown', (e) => {
        if (gameOver) return;
        
        switch(e.keyCode) {
            case 37: playerMove(-1); break; // 左箭头
            case 39: playerMove(1); break;  // 右箭头
            case 40: playerDrop(); break;   // 下箭头
            case 38: playerRotate(1); break; // 上箭头
            case 32: playerHardDrop(); break; // 空格
            case 80: togglePause(); break;  // P键
        }
        
        drawBoard();
    });
    
    // 开始游戏循环
    update();
    
    console.log('俄罗斯方块游戏已加载！');
    console.log('控制方式：触摸按钮/滑动手势/键盘方向键');
}

// ==================== 全局导出 ====================
window.initGame = initGame;
window.resumeGame = resumeGame;
window.restartGame = restartGame;
window.togglePause = togglePause;
window.saveSettings = saveSettings;
window.hideSettings = () => document.getElementById('settings-panel').classList.remove('show');
window.showSettings = () => document.getElementById('settings-panel').classList.add('show');
window.hideHelp = () => document.getElementById('help-panel').classList.remove('show');
window.showHelp = () => document.getElementById('help-panel').classList.add('show');

// 页面加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
} else {
    initGame();
}