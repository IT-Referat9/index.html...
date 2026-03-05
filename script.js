const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Canvas scaling for sharp pixels
canvas.width = 800;
canvas.height = 450;

// GAME CONFIG
const STAGES = [
    { name: "RAM-FOREST", color: "#00ff41", wall: "#0a330a", floor: "#001a00", bugRate: 0.15, goal: 3 },
    { name: "DISK-DESERT", color: "#ff8c00", wall: "#442200", floor: "#1a0d00", bugRate: 0.20, goal: 4 },
    { name: "CPU-CORE", color: "#ff3131", wall: "#440000", floor: "#1a0000", bugRate: 0.25, goal: 5 }
];

// Initial Game State
const gameState = {
    screen: 'world', // 'world', 'combat', 'victory', 'gameover'
    currentStage: 0,
    enemiesDefeated: 0,
    portalVisible: false,
    healsPerSector: 5,
    isPlayerTurn: true, // ENFORCED TURNS
    player: {
        x: 5,
        y: 3,
        level: 1,
        hp: 30,
        maxHp: 30,
        logic: 8,
        xp: 0
    },
    map: [],
    tileSize: 50
};

// Animation State
const anims = {
    playerX: 0,
    playerY: 0,
    enemyX: 0,
    enemyY: 0,
    playerPulse: 0,
    flashAlpha: 0,
    shake: 0
};

// Map Generation
function initMap() {
    const rows = canvas.height / gameState.tileSize;
    const cols = canvas.width / gameState.tileSize;
    gameState.enemiesDefeated = 0;
    gameState.portalVisible = false;
    gameState.healsPerSector = 5;

    for (let r = 0; r < rows; r++) {
        gameState.map[r] = [];
        for (let c = 0; c < cols; c++) {
            let type = 0;
            if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) type = 1;
            else if (Math.random() < 0.3) type = 2;

            gameState.map[r][c] = type;
        }
    }
    gameState.player.x = 2;
    gameState.player.y = 2;
}

// Combat Data
let currentEnemy = null;
const bugPool = [
    { name: "GLITCH-KNIGHT", hp: 12, maxHp: 12, logic: 4, xp: 6, color: '#ff3131', stage: 0 },
    { name: "ERROR-WASP", hp: 8, maxHp: 8, logic: 3, xp: 4, color: '#ffcc00', stage: 0 },
    { name: "NULL-POINTER", hp: 20, maxHp: 20, logic: 6, xp: 12, color: '#ff55ff', stage: 1 },
    { name: "STACK-OVERFLOW", hp: 25, maxHp: 25, logic: 8, xp: 15, color: '#ff0000', stage: 2 }
];

const BOSS = { name: "BLUE SCREEN OF DEATH", hp: 60, maxHp: 60, logic: 12, xp: 100, color: '#0000ff', isBoss: true };

// UI Updates
function updateUI() {
    document.getElementById('player-hp').innerText = `${gameState.player.hp}/${gameState.player.maxHp}`;
    document.getElementById('player-lvl').innerText = gameState.player.level;
    document.getElementById('player-xp').innerText = gameState.player.xp;
    document.getElementById('heals-left').innerText = gameState.healsPerSector;

    const stage = STAGES[gameState.currentStage];
    if (gameState.screen === 'world') {
        let msg = `SEKTOR: ${stage.name} | BUGS ELIMINIERT: ${gameState.enemiesDefeated}/${stage.goal}`;
        if (gameState.portalVisible) msg = "PORTAL GEÖFFNET! Finde den Ausgang (Lila Feld).";
        document.getElementById('dialog-text').innerText = msg;
    }
}

// Global Animation Loop
function gameLoop() {
    updateAnims();
    draw();
    requestAnimationFrame(gameLoop);
}

function updateAnims() {
    anims.playerX *= 0.8;
    anims.playerY *= 0.8;
    anims.enemyX *= 0.8;
    anims.enemyY *= 0.8;
    anims.playerPulse *= 0.9;
    anims.flashAlpha *= 0.8;
    if (anims.shake > 0) anims.shake -= 1;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (gameState.screen === 'world') drawWorld();
    else if (gameState.screen === 'combat') drawCombat();
    else if (gameState.screen === 'victory') drawEndScreen("SYSTEM GEREINIGT!", "#00ff41", "Du hast das System gerettet. Alle Bugs wurden eliminiert.");
    else if (gameState.screen === 'gameover') drawEndScreen("SYSTEM HALTED", "#ff3131", "Der Blue Screen hat gewonnen. System-Neustart erforderlich.");

    updateUI();
}

function drawWorld() {
    const stage = STAGES[gameState.currentStage];
    const time = performance.now();

    gameState.map.forEach((row, r) => {
        row.forEach((tile, c) => {
            const x = c * gameState.tileSize;
            const y = r * gameState.tileSize;

            if (tile === 1) {
                ctx.fillStyle = stage.wall;
                ctx.fillRect(x + 2, y + 2, gameState.tileSize - 4, gameState.tileSize - 4);
                ctx.strokeStyle = stage.color;
                ctx.strokeRect(x + 5, y + 5, gameState.tileSize - 10, gameState.tileSize - 10);
            } else if (tile === 2) {
                ctx.save();
                ctx.translate(x + gameState.tileSize / 2, y + gameState.tileSize / 2);
                ctx.rotate(time * 0.001);

                ctx.fillStyle = stage.floor;
                ctx.fillRect(-gameState.tileSize / 2, -gameState.tileSize / 2, gameState.tileSize, gameState.tileSize);

                ctx.strokeStyle = stage.color;
                ctx.globalAlpha = 0.3;
                ctx.strokeRect(-gameState.tileSize / 2 + 5, -gameState.tileSize / 2 + 5, gameState.tileSize - 10, gameState.tileSize - 10);

                ctx.fillStyle = stage.color;
                ctx.font = '16px VT323';
                ctx.globalAlpha = 0.8;
                ctx.textAlign = 'center';
                const binaryValue = (Math.floor(time / 200) + r + c) % 2 === 0 ? '0' : '1';
                ctx.fillText(binaryValue, 0, 8);
                ctx.restore();
            } else if (tile === 3) {
                ctx.fillStyle = '#ff00ff';
                ctx.shadowBlur = 15;
                ctx.shadowColor = '#ff00ff';
                ctx.fillRect(x + 10, y + 10, gameState.tileSize - 20, gameState.tileSize - 20);
                ctx.shadowBlur = 0;
            } else {
                ctx.strokeStyle = stage.floor;
                ctx.strokeRect(x, y, gameState.tileSize, gameState.tileSize);
            }
        });
    });

    const px = gameState.player.x * gameState.tileSize;
    const py = gameState.player.y * gameState.tileSize;
    ctx.fillStyle = '#00f2ff';
    ctx.fillRect(px + 12, py + 12, gameState.tileSize - 24, gameState.tileSize - 24);
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#00f2ff';
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(px + 14, py + 14, gameState.tileSize - 28, gameState.tileSize - 28);
    ctx.shadowBlur = 0;
}

function drawCombat() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let shakeX = (Math.random() - 0.5) * anims.shake;
    let shakeY = (Math.random() - 0.5) * anims.shake;

    const pBaseX = 150 + anims.playerX + shakeX;
    const pBaseY = 180 + anims.playerY + shakeY;

    ctx.fillStyle = '#00f2ff';
    if (anims.playerPulse > 0) {
        ctx.shadowBlur = 20 * anims.playerPulse;
        ctx.shadowColor = '#00ff41';
    }
    ctx.fillRect(pBaseX, pBaseY, 100, 100);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.strokeRect(pBaseX + 5, pBaseY + 5, 90, 90);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#00f2ff';
    ctx.font = '24px VT323';
    ctx.fillText('HELD (SYSTEM)', pBaseX, pBaseY + 130);

    if (currentEnemy) {
        ctx.fillStyle = currentEnemy.color;
        const eX = currentEnemy.isBoss ? 500 : 550;
        const eY = currentEnemy.isBoss ? 100 : 160;
        const eW = currentEnemy.isBoss ? 200 : 140;
        const eH = currentEnemy.isBoss ? 200 : 140;

        const animEX = eX + anims.enemyX + shakeX;
        const animEY = eY + anims.enemyY + shakeY;

        ctx.fillRect(animEX, animEY, eW, eH);
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(animEX + 5, animEY + 5, eW - 10, eH - 10);

        ctx.fillStyle = '#fff';
        ctx.font = '28px VT323';
        ctx.fillText(currentEnemy.name, animEX, animEY + eH + 40);

        ctx.fillStyle = '#440000';
        ctx.fillRect(eX, eY - 30, eW, 15);
        ctx.fillStyle = '#ff3131';
        ctx.fillRect(eX, eY - 30, (currentEnemy.hp / currentEnemy.maxHp) * eW, 15);
    }

    if (anims.flashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${anims.flashAlpha})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
}

function drawEndScreen(title, color, sub) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.font = '60px VT323';
    ctx.textAlign = 'center';
    ctx.fillText(title, canvas.width / 2, 200);
    ctx.font = '24px VT323';
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, canvas.width / 2, 260);
    ctx.fillText("Drücke F5 für einen Neustart", canvas.width / 2, 320);
    ctx.textAlign = 'left';
}

// Combat Mechanics
function startCombat(boss = false) {
    gameState.screen = 'combat';
    gameState.isPlayerTurn = true; // Player always starts
    if (boss) currentEnemy = { ...BOSS };
    else currentEnemy = { ...bugPool.filter(b => b.stage <= gameState.currentStage)[Math.floor(Math.random() * bugPool.length % bugPool.filter(b => b.stage <= gameState.currentStage).length)] };

    document.getElementById('action-menu').classList.remove('hidden');
    document.getElementById('dialog-text').innerText = `${currentEnemy.isBoss ? '!!! TERMINAL DANGER !!!' : 'BUG DETECTED:'} ${currentEnemy.name} greift an!`;
}

function handleCombatEnd(win) {
    if (win) {
        if (currentEnemy.isBoss) {
            gameState.screen = 'victory';
        } else {
            gameState.screen = 'world';
            gameState.enemiesDefeated++;
            gameState.player.xp += currentEnemy.xp;
            document.getElementById('dialog-text').innerText = `PATCH OK! +${currentEnemy.xp} XP.`;
            checkLevelProgress();
            checkPlayerLevel();
        }
    } else gameState.screen = 'gameover';

    document.getElementById('action-menu').classList.add('hidden');
    currentEnemy = null;
}

function checkLevelProgress() {
    if (gameState.enemiesDefeated >= STAGES[gameState.currentStage].goal && !gameState.portalVisible) {
        gameState.portalVisible = true;
        gameState.map[7][14] = 3;
    }
}

function checkPlayerLevel() {
    const nextLevelXp = gameState.player.level * 15;
    if (gameState.player.xp >= nextLevelXp) {
        gameState.player.level++;
        gameState.player.xp -= nextLevelXp;
        gameState.player.maxHp += 10;
        gameState.player.hp = gameState.player.maxHp;
        gameState.player.logic += 3;
        document.getElementById('dialog-text').innerText += ` | UPGRADE V${gameState.player.level}.0 aktiv!`;
    }
}

function enemyTurn() {
    if (!currentEnemy) return;

    // Animation: Enemy dashes forward
    anims.enemyX = -40;
    setTimeout(() => {
        anims.shake = 10;
        const damage = Math.floor(currentEnemy.logic * (0.7 + Math.random() * 0.6));
        gameState.player.hp -= damage;
        document.getElementById('dialog-text').innerText = `${currentEnemy.name} sendet schädliche Daten! -${damage} HP.`;

        if (gameState.player.hp <= 0) {
            handleCombatEnd(false);
        } else {
            // Restore player's turn
            gameState.isPlayerTurn = true;
        }
    }, 200);
}

// Button Handlers
document.getElementById('btn-patch').onclick = () => {
    if (gameState.screen !== 'combat' || !gameState.isPlayerTurn || anims.playerX > 1) return;

    gameState.isPlayerTurn = false; // Lock turn
    anims.playerX = 60; // Dash Forward

    setTimeout(() => {
        anims.flashAlpha = 0.5;
        anims.shake = 15;
        const dmg = Math.floor(gameState.player.logic * (0.8 + Math.random() * 0.4));
        currentEnemy.hp -= dmg;
        document.getElementById('dialog-text').innerText = `PATCH: ${currentEnemy.name} verliert ${dmg} HP.`;

        if (currentEnemy.hp <= 0) {
            setTimeout(() => handleCombatEnd(true), 600);
        } else {
            document.getElementById('dialog-text').innerText += ` (Gegnerzug...)`;
            setTimeout(enemyTurn, 1000); // Pass to enemy
        }
    }, 200);
};

document.getElementById('btn-clean').onclick = () => {
    if (gameState.screen !== 'combat' || !gameState.isPlayerTurn) return;
    if (gameState.healsPerSector <= 0) {
        document.getElementById('dialog-text').innerText = "ERROR: Keine Heilungs-Ressourcen übrig!";
        return;
    }

    gameState.isPlayerTurn = false; // Lock turn
    anims.playerPulse = 1.0;
    gameState.player.hp = Math.min(gameState.player.hp + 5, gameState.player.maxHp);
    gameState.healsPerSector--;
    document.getElementById('dialog-text').innerText = `CLEAN: +5 HP. (${gameState.healsPerSector} übrig) (Gegnerzug...)`;

    setTimeout(enemyTurn, 1000); // Pass to enemy
};

document.getElementById('btn-scan').onclick = () => {
    if (gameState.screen !== 'combat') return;
    // Scan doesn't cost a turn, just gives info
    document.getElementById('dialog-text').innerText = `INFO: ${currentEnemy.name} | Logik: ${currentEnemy.logic} | XP: ${currentEnemy.xp}`;
};

// Controls
window.addEventListener('keydown', (e) => {
    if (gameState.screen !== 'world') return;
    let nx = gameState.player.x;
    let ny = gameState.player.y;
    if (e.key === 'ArrowUp') ny--; if (e.key === 'ArrowDown') ny++;
    if (e.key === 'ArrowLeft') nx--; if (e.key === 'ArrowRight') nx++;
    if (gameState.map[ny] && gameState.map[ny][nx] !== 1) {
        const tile = gameState.map[ny][nx];
        gameState.player.x = nx; gameState.player.y = ny;
        if (tile === 2 && Math.random() < 0.3) startCombat();
        else if (tile === 3) {
            if (gameState.currentStage < STAGES.length - 1) { gameState.currentStage++; initMap(); }
            else startCombat(true);
        }
    }
});

// Initialization
initMap();
gameLoop();
