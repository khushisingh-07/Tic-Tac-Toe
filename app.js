
let boxes = document.querySelectorAll(".box");
let reset = document.querySelector("#reset");
let newGameBtn = document.querySelector("#new-btn");
let msgContainer = document.querySelector(".msg-container");
let msg = document.querySelector("#msg");
let turn = document.querySelector("#turn");

// New elements
let themeBtn = document.querySelector("#theme-btn");
let soundBtn = document.querySelector("#sound-btn");
let oScore = document.querySelector("#o-score");
let xScore = document.querySelector("#x-score");
let drawScore = document.querySelector("#draw-score");

let turn0 = true;
let gameOver = false;

// Winning patterns
const winPatterns = [
    [0, 1, 2],
    [0, 3, 6],
    [0, 4, 8],
    [1, 4, 7],
    [2, 5, 8],
    [2, 4, 6],
    [3, 4, 5],
    [6, 7, 8],
];

// -----------------------------
// SCOREBOARD WITH LOCAL STORAGE
// -----------------------------

let scores = JSON.parse(localStorage.getItem("ticTacToeScores")) || {
    O: 0,
    X: 0,
    draws: 0
};

const updateScoreboard = () => {
    oScore.innerText = scores.O;
    xScore.innerText = scores.X;
    drawScore.innerText = scores.draws;

    localStorage.setItem(
        "ticTacToeScores",
        JSON.stringify(scores)
    );
};

updateScoreboard();

// -----------------------------
// SOUND EFFECTS
// -----------------------------

let soundOn = true;
let audioContext;

const playSound = (frequency, duration = 0.15) => {

    if (!soundOn) return;

    // Create audio context after a user interaction
    const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    if (!audioContext) {
        audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = "sine";

    gain.gain.setValueAtTime(
        0.2,
        audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + duration
    );

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
};

const playMoveSound = () => {
    playSound(450, 0.12);
};

const playWinSound = () => {
    playSound(523, 0.2);

    setTimeout(() => playSound(659, 0.2), 150);
    setTimeout(() => playSound(784, 0.3), 300);
};

const playDrawSound = () => {
    playSound(300, 0.3);

    setTimeout(() => playSound(250, 0.3), 200);
};

// Mute / Unmute
soundBtn.addEventListener("click", () => {

    soundOn = !soundOn;

    soundBtn.innerText = soundOn
        ? "🔊 Sound On"
        : "🔇 Sound Off";

    if (soundOn) {
        playMoveSound();
    }
});

// -----------------------------
// DARK / LIGHT MODE
// -----------------------------

themeBtn.addEventListener("click", () => {

    document.body.classList.toggle("dark-mode");

    const isDark =
        document.body.classList.contains("dark-mode");

    themeBtn.innerText = isDark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    localStorage.setItem("ticTacToeTheme", isDark ? "dark" : "light");
});

// Load saved theme
if (localStorage.getItem("ticTacToeTheme") === "dark") {
    document.body.classList.add("dark-mode");
    themeBtn.innerText = "☀️ Light Mode";
}

// -----------------------------
// RESET GAME
// -----------------------------

const resetGame = () => {

    turn0 = true;
    gameOver = false;

    enableBoxes();

    msgContainer.classList.add("hide");

    turn.innerText = "O's Turn";
};

// -----------------------------
// PLAYER MOVE
// -----------------------------

boxes.forEach((box) => {

    box.addEventListener("click", () => {

        // Stop clicking after game ends
        if (gameOver || box.disabled) return;

        let currentPlayer;

        if (turn0) {
            currentPlayer = "O";
            box.innerText = "O";
            turn0 = false;

            box.classList.add("o-symbol");
        } else {
            currentPlayer = "X";
            box.innerText = "X";
            turn0 = true;

            box.classList.add("x-symbol");
        }

        // Symbol animation
        box.classList.add("animate");

        box.disabled = true;

        // Play move sound
        playMoveSound();

        // Update turn indicator
        turn.innerText = turn0 ? "O's Turn" : "X's Turn";

        // Check winner
        let winnerFound = checkWinner();

        // Check draw
        if (!winnerFound) {
            checkDraw();
        }

    });

});

// -----------------------------
// DISABLE BOXES
// -----------------------------

const disableBoxes = () => {

    for (let box of boxes) {
        box.disabled = true;
    }
};

// -----------------------------
// ENABLE BOXES
// -----------------------------

const enableBoxes = () => {

    for (let box of boxes) {

        box.disabled = false;
        box.innerText = "";

        box.classList.remove(
            "winner",
            "x-symbol",
            "o-symbol",
            "animate"
        );
    }
};

// -----------------------------
// CONFETTI EFFECT
// -----------------------------

const startConfetti = () => {

    if (typeof confetti !== "function") return;

    confetti({
        particleCount: 100,
        spread: 70,
        origin: { x: 0.1, y: 0.6 }
    });

    confetti({
        particleCount: 100,
        spread: 70,
        origin: { x: 0.9, y: 0.6 }
    });
};

// -----------------------------
// SHOW WINNER
// -----------------------------

const showWinner = (winner, pattern) => {

    msg.innerText = `Congratulations! Winner is ${winner}`;

    msgContainer.classList.remove("hide");

    // Highlight winning boxes
    pattern.forEach((index) => {
        boxes[index].classList.add("winner");
    });

    turn.innerText = `${winner} Wins!`;

    gameOver = true;

    disableBoxes();

    // Update winner score
    scores[winner]++;
    updateScoreboard();

    // Play winning sound
    playWinSound();

    // Confetti
    startConfetti();
};

// -----------------------------
// CHECK WINNER
// -----------------------------

const checkWinner = () => {

    for (let pattern of winPatterns) {

        let pos1Val = boxes[pattern[0]].innerText;
        let pos2Val = boxes[pattern[1]].innerText;
        let pos3Val = boxes[pattern[2]].innerText;

        if (
            pos1Val !== "" &&
            pos2Val !== "" &&
            pos3Val !== ""
        ) {

            if (
                pos1Val === pos2Val &&
                pos2Val === pos3Val
            ) {

                showWinner(pos1Val, pattern);

                return true;
            }
        }
    }

    return false;
};

// -----------------------------
// CHECK DRAW
// -----------------------------

const checkDraw = () => {

    let isDraw = true;

    for (let box of boxes) {

        if (box.innerText === "") {
            isDraw = false;
            break;
        }
    }

    if (isDraw) {

        msg.innerText = "It's a Draw!";

        msgContainer.classList.remove("hide");

        turn.innerText = "Game Over!";

        gameOver = true;

        // Update draw score
        scores.draws++;
        updateScoreboard();

        // Draw sound
        playDrawSound();

        disableBoxes();
    }
};

// -----------------------------
// BUTTON EVENTS
// -----------------------------

newGameBtn.addEventListener("click", resetGame);
reset.addEventListener("click", resetGame);

