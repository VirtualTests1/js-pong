
const canvas = document.getElementById("myCanvas");
const ctx = canvas.getContext("2d"); 

// Constants
const CANVAS_HEIGHT = canvas.height;
const CANVAS_WIDTH = canvas.width;

const BOARD_Y = 50;
const BOARD_P1_X = 300;
const BOARD_P2_X = 500;

const PADDLE_WIDTH = 20;
const PADDLE_START_Y = (CANVAS_HEIGHT - 100) / 2;
const PADDLE_STEP = 3;

const BALL_R = 15;
const BALL_START_X = CANVAS_WIDTH / 2;
const BALL_START_Y = CANVAS_HEIGHT / 2;
const STATE_CHANGE_INTERVAL = 20;

const UP_ACTION = "up";
const DOWN_ACTION = "down";
const STOP_ACTION = "stop";

const P1_UP_BUTTON = "KeyW";
const P1_DOWN_BUTTON = "KeyS";
const P2_UP_BUTTON = "ArrowUp";
const P2_DOWN_BUTTON = "ArrowDown";
const PAUSE_BUTTON = "KeyB";

// Game Configuration
const config = {
  gameMode: 'multi',
  winningScore: 11,
  difficulty: 'normal',
  paddleSize: 'normal',
  speedIncrease: true,
  mouseControl: false
};

// Difficulty settings
const difficultySettings = {
  easy: { dx: 2.5, dy: 1, speedMultiplier: 1.02, aiSpeed: 1.5 },
  normal: { dx: 4.5, dy: 1.5, speedMultiplier: 1.05, aiSpeed: 2.5 },
  hard: { dx: 6.5, dy: 2.5, speedMultiplier: 1.08, aiSpeed: 4 }
};

const paddleSizeSettings = {
  small: 60,
  normal: 100,
  large: 140
};

// Game State
let paused = false;
let gameEnded = false;
let gamesWon = { p1: 0, p2: 0 };
let PADDLE_HEIGHT = 100;
let BALL_START_DX = 4.5;
let BALL_START_DY = 1.5;
let PADDLE_P1_X = 10;
let PADDLE_P2_X = 770;
let initialDirection = 1;
let lastWinner = null;
let animationFrame = 0;

// Mouse tracking - global
let mouseY = 0;

// Utils
function coerceIn(value, min, max) {
  if (value <= min) {
    return min;
  } else if (value >= max) {
    return max;
  } else {
    return value;
  }
}

function isInBetween(value, min, max) {
  return value >= min && value <= max;
}

// Drawing functions
ctx.font = "30px Arial";

function drawPoints(text, x) {
  ctx.fillText(text, x, BOARD_Y);
}

function drawGamesWon(text, x) {
  ctx.font = "16px Arial";
  ctx.fillText(text, x, BOARD_Y + 25);
  ctx.font = "30px Arial";
}

function drawCircle(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2, true);
  ctx.closePath();
  ctx.fill();
}

function clearCanvas() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

// Draw center line
function drawCenterLine() {
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(CANVAS_WIDTH / 2, 0);
  ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT);
  ctx.stroke();
  ctx.setLineDash([]);
}

// Draw victory effect on canvas
function drawVictoryEffect() {
  if (!lastWinner) return;
  
  animationFrame++;
  const pulse = Math.sin(animationFrame * 0.05) * 0.3 + 0.7;
  const xOffset = Math.sin(animationFrame * 0.03) * 5;
  
  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = lastWinner === 'p1' ? '#3498db' : '#e74c3c';
  ctx.fillRect(0, 0, CANVAS_WIDTH / 2, CANVAS_HEIGHT);
  ctx.restore();
  
  ctx.save();
  ctx.font = "bold 48px Arial";
  ctx.textAlign = "center";
  ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.8)";
  ctx.lineWidth = 3;
  
  const sideText = lastWinner === 'p1' ? 'LEFT SIDE' : 'RIGHT SIDE';
  ctx.strokeText(sideText + ' WINS!', CANVAS_WIDTH / 2 + xOffset, CANVAS_HEIGHT / 2);
  ctx.fillText(sideText + ' WINS!', CANVAS_WIDTH / 2 + xOffset, CANVAS_HEIGHT / 2);
  
  ctx.font = "24px Arial";
  ctx.fillStyle = `rgba(255, 255, 255, ${pulse * 0.8})`;
  ctx.strokeText("Press B to continue or click buttons below", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
  ctx.fillText("Press B to continue or click buttons below", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
  
  ctx.restore();
}

// Draw mouse cursor indicator
function drawMouseIndicator() {
  if (!config.mouseControl || gameEnded) return;
  
  const rect = canvas.getBoundingClientRect();
  const scaleY = CANVAS_HEIGHT / rect.height;
  const mouseCanvasY = mouseY * scaleY;
  
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(0, mouseCanvasY);
  ctx.lineTo(CANVAS_WIDTH, mouseCanvasY);
  ctx.stroke();
  ctx.setLineDash([]);
  
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.beginPath();
  ctx.arc(30, mouseCanvasY, 5, 0, Math.PI * 2, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Input - Keyboard
window.addEventListener('keydown', function (event) {
  const code = event.code;
  if (code === P1_UP_BUTTON) {
    p1.action = UP_ACTION;
  } else if (code === P1_DOWN_BUTTON) {
    p1.action = DOWN_ACTION;
  } else if (code === P2_UP_BUTTON) {
    p2.action = UP_ACTION;
  } else if (code === P2_DOWN_BUTTON) {
    p2.action = DOWN_ACTION;
  } else if (code === PAUSE_BUTTON) {
    paused = !paused;
  }
});

window.addEventListener('keyup', function (event) {
  const code = event.code;
  if ((code === P1_UP_BUTTON && p1.action === UP_ACTION) || (code === P1_DOWN_BUTTON && p1.action === DOWN_ACTION)) {
    p1.action = STOP_ACTION;
  } else if ((code === P2_UP_BUTTON && p2.action === UP_ACTION) || (code === P2_DOWN_BUTTON && p2.action === DOWN_ACTION)) {
    p2.action = STOP_ACTION;
  }
});

// Input - Mouse (Global tracking)
document.addEventListener('mousemove', function (event) {
  if (!config.mouseControl) return;
  
  const rect = canvas.getBoundingClientRect();
  
  const relativeMouseY = event.clientY - rect.top;
  
  const scaleY = CANVAS_HEIGHT / rect.height;
  const targetY = relativeMouseY * scaleY - PADDLE_HEIGHT / 2;
  
  p1.paddle.setY(targetY);
  mouseY = relativeMouseY;
});

// Also track when mouse leaves/enters window
document.addEventListener('mouseleave', function (event) {
});

document.addEventListener('mouseenter', function (event) {
});

// AI Controller
function updateAI() {
  if (config.gameMode !== 'single') return;
  
  const aiSpeed = difficultySettings[config.difficulty].aiSpeed;
  const ballCenterY = ball.y;
  const paddleCenterY = p2.paddle.y + PADDLE_HEIGHT / 2;
  const diff = ballCenterY - paddleCenterY;
  
  if (Math.abs(diff) > 5) {
    if (diff > 0) {
      p2.paddle.stepDown(aiSpeed);
    } else {
      p2.paddle.stepUp(aiSpeed);
    }
  }
}

// Objects
function Ball() {
  return {
    x: BALL_START_X,
    y: BALL_START_Y,
    dx: BALL_START_DX,
    dy: BALL_START_DY,
    moveByStep: function () {
      this.x += this.dx;
      this.y += this.dy;
    },
    shouldBounceFromTopWall: function () {
      return this.y < BALL_R && this.dy < 0;
    },
    shouldBounceFromBottomWall: function () {
      return this.y + BALL_R > CANVAS_HEIGHT && this.dy > 0;
    },
    bounceFromWall: function () {
      this.dy = -this.dy;
    },
    bounceFromPaddle: function () {
      this.dx = -this.dx;
      
      if (config.speedIncrease) {
        const multiplier = difficultySettings[config.difficulty].speedMultiplier;
        this.dx *= multiplier;
        this.dy *= multiplier;
      }
    },
    moveToStart: function () {
      this.x = BALL_START_X;
      this.y = BALL_START_Y;
      this.dx = BALL_START_DX * initialDirection;
      this.dy = BALL_START_DY;
    },
    isOutsideOnLeft: function () {
      return this.x + BALL_R < 0;
    },
    isOutsideOnRight: function () {
      return this.x - BALL_R > CANVAS_WIDTH;
    },
    isOnTheSameHeightAsPaddle: function (paddleY) {
      return isInBetween(this.y, paddleY, paddleY + PADDLE_HEIGHT);
    },
    shouldBounceFromLeftPaddle: function () {
      return this.dx < 0 &&
        isInBetween(this.x - BALL_R, PADDLE_P1_X, PADDLE_P1_X + PADDLE_WIDTH) &&
        this.isOnTheSameHeightAsPaddle(p1.paddle.y);
    },
    shouldBounceFromRightPaddle: function () {
      return this.dx > 0 &&
        isInBetween(this.x + BALL_R, PADDLE_P2_X, PADDLE_P2_X + PADDLE_WIDTH) &&
        this.isOnTheSameHeightAsPaddle(p2.paddle.y);
    },
    draw: function () {
      drawCircle(this.x, this.y, BALL_R);
    }
  }
}

function Player(paddleX, boardX) {
  return {
    points: 0,
    boardX: boardX,
    action: STOP_ACTION,
    paddle: {
      x: paddleX,
      y: PADDLE_START_Y,
      setY: function (newY) {
        const maxPaddleY = 0;
        const minPaddleY = CANVAS_HEIGHT - PADDLE_HEIGHT;
        this.y = coerceIn(newY, maxPaddleY, minPaddleY);
      },
      stepDown: function (speed = PADDLE_STEP) {
        this.setY(this.y + speed);
      },
      stepUp: function (speed = PADDLE_STEP) {
        this.setY(this.y - speed);
      },
      draw: function () {
        ctx.fillRect(this.x, this.y, PADDLE_WIDTH, PADDLE_HEIGHT);
      }
    },
    makeAction: function () {
      if (this.action === UP_ACTION) {
        this.paddle.stepUp();
      } else if (this.action === DOWN_ACTION) {
        this.paddle.stepDown();
      }
    },
    drawPoints: function () {
      drawPoints(this.points.toString(), this.boardX);
    },
    drawGamesWon: function (playerLabel) {
      const label = playerLabel === 'p1' ? 'P1' : 'P2';
      const games = playerLabel === 'p1' ? gamesWon.p1 : gamesWon.p2;
      drawGamesWon(`${label}: ${games} games`, this.boardX - 20);
    },
    draw: function () {
      this.drawPoints();
      this.paddle.draw();
    }
  }
}

// Game Logic
function checkWinningCondition() {
  if (gameEnded) return;
  
  if (p1.points >= config.winningScore) {
    endGame('p1', 'Player 1');
  } else if (p2.points >= config.winningScore) {
    endGame('p2', config.gameMode === 'single' ? 'AI' : 'Player 2');
  }
}

function endGame(side, winnerName) {
  gameEnded = true;
  paused = true;
  lastWinner = side;
  animationFrame = 0;
  
  if (side === 'p1') {
    gamesWon.p1++;
  } else {
    gamesWon.p2++;
  }
  
  showVictoryPopup(winnerName);
}

function showVictoryPopup(winner) {
  const popup = document.getElementById('victoryPopup');
  const winnerText = document.getElementById('winnerText');
  winnerText.textContent = `${winner} Wins this Game!`;
  popup.classList.add('active');
}

function hideVictoryPopup() {
  document.getElementById('victoryPopup').classList.remove('active');
}

function resetGame() {
  hideVictoryPopup();
  gameEnded = false;
  paused = false;
  lastWinner = null;
  animationFrame = 0;
  
  PADDLE_HEIGHT = paddleSizeSettings[config.paddleSize];
  BALL_START_DX = difficultySettings[config.difficulty].dx;
  BALL_START_DY = difficultySettings[config.difficulty].dy;
  
  p1.points = 0;
  p2.points = 0;
  p1.paddle.y = (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2;
  p2.paddle.y = (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2;
  
  initialDirection *= -1;
  ball.moveToStart();
}

function fullReset() {
  gamesWon = { p1: 0, p2: 0 };
  initialDirection = 1;
  resetGame();
}

// State
let ball;
let p1;
let p2;

function initGame() {
  PADDLE_HEIGHT = paddleSizeSettings[config.paddleSize];
  BALL_START_DX = difficultySettings[config.difficulty].dx;
  BALL_START_DY = difficultySettings[config.difficulty].dy;
  
  ball = Ball();
  p1 = Player(PADDLE_P1_X, BOARD_P1_X);
  p2 = Player(PADDLE_P2_X, BOARD_P2_X);
  
  p1.paddle.y = (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2;
  p2.paddle.y = (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2;
}

function movePaddles() {
  if (!config.mouseControl) {
    p1.makeAction();
  }
  
  if (config.gameMode === 'multi') {
    p2.makeAction();
  }
}

function moveBall() {
  if (ball.shouldBounceFromTopWall() || ball.shouldBounceFromBottomWall()) {
    ball.bounceFromWall();
  }
  if (ball.shouldBounceFromLeftPaddle() || ball.shouldBounceFromRightPaddle()) {
    ball.bounceFromPaddle();
  }

  if (ball.isOutsideOnLeft()) {
    ball.moveToStart();
    p2.points++;
    checkWinningCondition();
  } else if (ball.isOutsideOnRight()) {
    ball.moveToStart();
    p1.points++;
    checkWinningCondition();
  }

  ball.moveByStep();
}

function updateState() {
  updateAI();
  moveBall();
  movePaddles();
}

function drawState() {
  clearCanvas();
  drawCenterLine();
  ball.draw();
  p1.draw();
  p2.draw();
  p1.drawGamesWon('p1');
  p2.drawGamesWon('p2');
  drawMouseIndicator();
  
  if (gameEnded) {
    drawVictoryEffect();
  }
}

function updateAndDrawState() {
  if (!paused || gameEnded) {
    if (!paused && !gameEnded) {
      updateState();
    }
    drawState();
  }
}

// Settings UI
function updateSettings() {
  config.gameMode = document.getElementById('gameMode').value;
  config.winningScore = parseInt(document.getElementById('winningScore').value);
  config.difficulty = document.getElementById('difficulty').value;
  config.paddleSize = document.getElementById('paddleSize').value;
  config.speedIncrease = document.getElementById('speedIncrease').checked;
  config.mouseControl = document.getElementById('mouseControl').checked;
  
  fullReset();
}

// Initialize
initGame();
setInterval(updateAndDrawState, STATE_CHANGE_INTERVAL);

// Attach to window for global access
window.resetGame = resetGame;
window.fullReset = fullReset;
window.updateSettings = updateSettings;
window.hideVictoryPopup = hideVictoryPopup;

// Debug
window.addEventListener('keydown', function(event) {
  console.log('keydown ' + event.code);
});
