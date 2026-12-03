
// --------------------------------
// SELECT HTML ELEMENTS
// --------------------------------

let boxes = document.querySelectorAll(".box");
let reset = document.querySelector("#reset");
let newGameBtn = document.querySelector("#new-btn");
let msgContainer = document.querySelector(".msg-container");
let msg = document.querySelector("#msg");
let turn = document.querySelector("#turn");

let themeBtn = document.querySelector("#theme-btn");
let soundBtn = document.querySelector("#sound-btn");

let oScore = document.querySelector("#o-score");
let xScore = document.querySelector("#x-score");
let drawScore = document.querySelector("#draw-score");
let totalGames = document.querySelector("#total-games");

let playerOInput = document.querySelector("#player-o");
let playerXInput = document.querySelector("#player-x");

let serverStatus = document.querySelector("#server-status");
let historyList = document.querySelector("#history");
let leaderboardList = document.querySelector("#leaderboard");

const API_URL = "/api/games";

let turn0 = true;
let gameOver = false;
let soundOn = true;
let audioContext;

// --------------------------------
// WINNING PATTERNS
// --------------------------------

const winPatterns = [
    [0, 1, 2],
    [0, 3, 6],
    [0, 4, 8],
    [1, 4, 7],
    [2, 5, 8],
    [2, 4, 6],
    [3, 4, 5],
    [6, 7, 8]
];

// --------------------------------
// SOUND EFFECTS
// --------------------------------

const playSound = (frequency, duration = 0.15) => {

    if (!soundOn) return;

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

const playMoveSound = () => playSound(450, 0.12);

const playWinSound = () => {
    playSound(523, 0.2);
    setTimeout(() => playSound(659, 0.2), 150);
    setTimeout(() => playSound(784, 0.3), 300);
};

const playDrawSound = () => {
    playSound(300, 0.3);
    setTimeout(() => playSound(250, 0.3), 200);
};

soundBtn.addEventListener("click", () => {

    soundOn = !soundOn;

    soundBtn.innerText = soundOn
        ? "🔊 Sound On"
        : "🔇 Sound Off";

    if (soundOn) playMoveSound();
});

// --------------------------------
// DARK / LIGHT MODE
// --------------------------------

const savedTheme = localStorage.getItem("ticTacToeTheme");

if (savedTheme === "dark") {
    document.body.classList.add("dark-mode");
    themeBtn.innerText = "☀️ Light Mode";
}

themeBtn.addEventListener("click", () => {

    document.body.classList.toggle("dark-mode");

    const isDark =
        document.body.classList.contains("dark-mode");

    themeBtn.innerText = isDark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    localStorage.setItem(
        "ticTacToeTheme",
        isDark ? "dark" : "light"
    );
});

// --------------------------------
// FETCH DATA FROM BACKEND
// --------------------------------

const loadDashboard = async () => {

    try {

        const [statsResponse, historyResponse, leaderboardResponse] =
            await Promise.all([
                fetch(`${API_URL}/stats`),
                fetch(API_URL),
                fetch(`${API_URL}/leaderboard`)
            ]);

        if (
            !statsResponse.ok ||
            !historyResponse.ok ||
            !leaderboardResponse.ok
        ) {
            throw new Error("Unable to load game data");
        }

        const stats = await statsResponse.json();
        const history = await historyResponse.json();
        const leaderboard = await leaderboardResponse.json();

        // Update scoreboard
        oScore.innerText = stats.oWins;
        xScore.innerText = stats.xWins;
        drawScore.innerText = stats.draws;

        totalGames.innerText =
            `Total Games: ${stats.totalGames}`;

        // Update history
        historyList.innerHTML = "";

        if (history.length === 0) {

            const item = document.createElement("li");
            item.innerText = "No games played yet.";
            historyList.appendChild(item);

        } else {

            history.forEach((game) => {

                const item = document.createElement("li");

                let resultText;

                if (game.result === "draw") {
                    resultText =
                        `${game.playerO} vs ${game.playerX} - Draw`;
                } else {

                    const winnerName =
                        game.winner === "O"
                            ? game.playerO
                            : game.playerX;

                    resultText =
                        `${winnerName} won (${game.winner})`;
                }

                const date = new Date(game.playedAt)
                    .toLocaleString();

                item.innerText = `${resultText} | ${date}`;

                historyList.appendChild(item);
            });
        }

        // Update leaderboard
        leaderboardList.innerHTML = "";

        if (leaderboard.length === 0) {

            const item = document.createElement("li");
            item.innerText = "No winners yet.";
            leaderboardList.appendChild(item);

        } else {

            leaderboard.forEach((player) => {

                const item = document.createElement("li");

                item.innerText =
                    `${player._id} - ${player.wins} Wins`;

                leaderboardList.appendChild(item);
            });
        }

        serverStatus.innerText = "🟢 Database Connected";

    } catch (error) {

        console.error(error);

        serverStatus.innerText =
            "🔴 Cannot connect to database. Check backend server.";

    }
};

// --------------------------------
// SAVE GAME TO DATABASE
// --------------------------------

const saveGame = async (winner, result) => {

    const gameData = {
        playerO: playerOInput.value.trim() || "Player O",
        playerX: playerXInput.value.trim() || "Player X",
        winner: winner,
        result: result
    };

    try {

        serverStatus.innerText = "Saving match...";

        const response = await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(gameData)

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Could not save match");
        }

        serverStatus.innerText = "🟢 Match saved successfully!";

        // Refresh scoreboard, history and leaderboard
        await loadDashboard();

    } catch (error) {

        console.error(error);

        serverStatus.innerText =
            "⚠️ Match could not be saved. Check your connection.";

    }
};

// --------------------------------
// PLAYER MOVE
// --------------------------------

boxes.forEach((box) => {

    box.addEventListener("click", () => {

        if (gameOver || box.disabled) return;

        let currentPlayer;

        if (turn0) {

            currentPlayer = "O";

            box.innerText = "O";
            box.classList.add("o-symbol");

            turn0 = false;

        } else {

            currentPlayer = "X";

            box.innerText = "X";
            box.classList.add("x-symbol");

            turn0 = true;
        }

        box.disabled = true;

        // Symbol animation
        box.classList.add("animate");

        // Move sound
        playMoveSound();

        // Update turn
        const nextPlayer = turn0 ? "O" : "X";

        turn.innerText = `${nextPlayer}'s Turn`;

        // Check winner
        const winnerFound = checkWinner();

        // Check draw
        if (!winnerFound) {
            checkDraw();
        }

    });

});

// --------------------------------
// DISABLE BOXES
// --------------------------------

const disableBoxes = () => {

    boxes.forEach((box) => {
        box.disabled = true;
    });
};

// --------------------------------
// ENABLE BOXES
// --------------------------------

const enableBoxes = () => {

    boxes.forEach((box) => {

        box.disabled = false;
        box.innerText = "";

        box.classList.remove(
            "winner",
            "x-symbol",
            "o-symbol",
            "animate"
        );

    });
};

// --------------------------------
// CONFETTI
// --------------------------------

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

// --------------------------------
// SHOW WINNER
// --------------------------------

const showWinner = (winner, pattern) => {

    gameOver = true;

    const winnerName =
        winner === "O"
            ? playerOInput.value.trim() || "Player O"
            : playerXInput.value.trim() || "Player X";

    msg.innerText =
        `Congratulations! ${winnerName} Wins!`;

    msgContainer.classList.remove("hide");

    // Highlight winning boxes
    pattern.forEach((index) => {
        boxes[index].classList.add("winner");
    });

    turn.innerText = `${winnerName} Wins!`;

    disableBoxes();

    // Sound and confetti
    playWinSound();
    startConfetti();

    // Save result in MongoDB
    saveGame(winner, "win");

};

// --------------------------------
// CHECK WINNER
// --------------------------------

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

// --------------------------------
// CHECK DRAW
// --------------------------------

const checkDraw = () => {

    let isDraw = true;

    for (let box of boxes) {

        if (box.innerText === "") {
            isDraw = false;
            break;
        }
    }

    if (isDraw) {

        gameOver = true;

        msg.innerText = "It's a Draw!";

        msgContainer.classList.remove("hide");

        turn.innerText = "Game Over!";

        disableBoxes();

        playDrawSound();

        // Save draw in MongoDB
        saveGame(null, "draw");
    }
};

// --------------------------------
// RESET GAME
// --------------------------------

const resetGame = () => {

    turn0 = true;
    gameOver = false;

    enableBoxes();

    msgContainer.classList.add("hide");

    turn.innerText = "O's Turn";
};

newGameBtn.addEventListener("click", resetGame);
reset.addEventListener("click", resetGame);

// --------------------------------
// INITIALIZE APPLICATION
// --------------------------------

loadDashboard();
