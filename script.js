/* ==========================================================================
   Classic Klondike Solitaire — Game Engine & UI Controller
   Pure Vanilla ES6+ JavaScript | No External Libraries Required
   ========================================================================== */

(() => {
  "use strict";

  // --------------------------------------------------------------------------
  // Constants & Configuration
  // --------------------------------------------------------------------------
  const SUITS = ["spades", "hearts", "clubs", "diamonds"];
  const SUIT_SYMBOLS = {
    spades: "♠",
    hearts: "♥",
    clubs: "♣",
    diamonds: "♦",
  };
  const SUIT_COLORS = {
    spades: "black",
    clubs: "black",
    hearts: "red",
    diamonds: "red",
  };
  const RANK_LABELS = {
    1: "A",
    2: "2",
    3: "3",
    4: "4",
    5: "5",
    6: "6",
    7: "7",
    8: "8",
    9: "9",
    10: "10",
    11: "J",
    12: "Q",
    13: "K",
  };

  // Standard pip coordinates (% within card-center) for ranks 2–10
  const PIP_LAYOUTS = {
    2: [[50, 16, false], [50, 84, true]],
    3: [[50, 16, false], [50, 50, false], [50, 84, true]],
    4: [[28, 16, false], [72, 16, false], [28, 84, true], [72, 84, true]],
    5: [[28, 16, false], [72, 16, false], [50, 50, false], [28, 84, true], [72, 84, true]],
    6: [[28, 16, false], [72, 16, false], [28, 50, false], [72, 50, false], [28, 84, true], [72, 84, true]],
    7: [[28, 16, false], [72, 16, false], [50, 33, false], [28, 50, false], [72, 50, false], [28, 84, true], [72, 84, true]],
    8: [[28, 16, false], [72, 16, false], [50, 33, false], [28, 50, false], [72, 50, false], [50, 67, true], [28, 84, true], [72, 84, true]],
    9: [[28, 14, false], [72, 14, false], [28, 38, false], [72, 38, false], [50, 50, false], [28, 62, true], [72, 62, true], [28, 86, true], [72, 86, true]],
    10: [[28, 14, false], [72, 14, false], [50, 26, false], [28, 38, false], [72, 38, false], [28, 62, true], [72, 62, true], [50, 74, true], [28, 86, true], [72, 86, true]],
  };

  const STORAGE_KEYS = {
    STATS: "klondike_solitaire_stats_v1",
    SETTINGS: "klondike_solitaire_settings_v1",
    SAVE: "klondike_solitaire_save_v1",
  };

  // --------------------------------------------------------------------------
  // Application State
  // --------------------------------------------------------------------------
  const state = {
    stock: [],
    waste: [],
    foundations: [[], [], [], []],
    tableau: [[], [], [], [], [], [], []],
    initialDeal: null,
    undoStack: [],
    score: 0,
    moves: 0,
    seconds: 0,
    stockPassCount: 0,
    hasStartedPlay: false,
    isPaused: false,
    isWon: false,
    isAutoCompleting: false,
    selected: null, // { pileType, pileIndex, cardIndex, cards }
    timerId: null,
    autoCompleteTimerId: null,
    hintTimeoutId: null,
    toastTimeoutId: null,
    confettiAnimationId: null,
    lastClickInfo: { cardId: null, time: 0 },
  };

  const stats = {
    bestScore: 0,
    gamesPlayed: 0,
    gamesWon: 0,
  };

  const settings = {
    theme: "light",
    cardBack: "royal-blue",
    soundEnabled: true,
  };

  // Dragging interaction state
  let dragState = null;
  let suppressSlotClickUntil = 0;

  // Confirm modal callback
  let pendingConfirmAction = null;

  // Lazy-initialized Web Audio API context
  let audioCtx = null;

  // --------------------------------------------------------------------------
  // DOM Element References
  // --------------------------------------------------------------------------
  const dom = {
    hudScore: document.getElementById("hud-score"),
    hudMoves: document.getElementById("hud-moves"),
    hudTimer: document.getElementById("hud-timer"),
    hudBestScore: document.getElementById("hud-best-score"),
    stockPile: document.getElementById("stock-pile"),
    stockCount: document.getElementById("stock-count"),
    wastePile: document.getElementById("waste-pile"),
    foundationPiles: Array.from({ length: 4 }, (_, i) => document.getElementById(`foundation-${i}`)),
    tableauPiles: Array.from({ length: 7 }, (_, i) => document.getElementById(`tableau-${i}`)),
    gameBoard: document.getElementById("game-board"),
    dragLayer: document.getElementById("drag-layer"),
    pauseOverlay: document.getElementById("pause-overlay"),
    toastMessage: document.getElementById("toast-message"),

    // Toolbar buttons
    btnNewGame: document.getElementById("btn-new-game"),
    btnRestart: document.getElementById("btn-restart"),
    btnUndo: document.getElementById("btn-undo"),
    btnHint: document.getElementById("btn-hint"),
    btnAutoComplete: document.getElementById("btn-auto-complete"),
    btnPause: document.getElementById("btn-pause"),
    pauseIcon: document.getElementById("pause-icon"),
    btnResume: document.getElementById("btn-resume"),
    btnSound: document.getElementById("btn-sound"),
    soundIcon: document.getElementById("sound-icon"),
    btnStats: document.getElementById("btn-stats"),
    btnHelp: document.getElementById("btn-help"),
    btnSettings: document.getElementById("btn-settings"),

    // Welcome modal
    welcomeModal: document.getElementById("welcome-modal"),
    welcomeBestScore: document.getElementById("welcome-best-score"),
    welcomeGamesPlayed: document.getElementById("welcome-games-played"),
    welcomeWinRate: document.getElementById("welcome-win-rate"),
    btnPlayGame: document.getElementById("btn-play-game"),
    btnContinueGame: document.getElementById("btn-continue-game"),
    btnWelcomeRules: document.getElementById("btn-welcome-rules"),
    btnWelcomeSettings: document.getElementById("btn-welcome-settings"),

    // Win modal
    winModal: document.getElementById("win-modal"),
    winScore: document.getElementById("win-score"),
    winMoves: document.getElementById("win-moves"),
    winTime: document.getElementById("win-time"),
    winBest: document.getElementById("win-best"),
    newRecordPill: document.getElementById("new-record-pill"),
    confettiCanvas: document.getElementById("confetti-canvas"),
    btnWinNewGame: document.getElementById("btn-win-new-game"),
    btnWinStats: document.getElementById("btn-win-stats"),

    // Stats modal
    statsModal: document.getElementById("stats-modal"),
    statCurrentScore: document.getElementById("stat-current-score"),
    statCurrentMoves: document.getElementById("stat-current-moves"),
    statCurrentTime: document.getElementById("stat-current-time"),
    statBestScore: document.getElementById("stat-best-score"),
    statGamesPlayed: document.getElementById("stat-games-played"),
    statGamesWon: document.getElementById("stat-games-won"),
    statWinPercent: document.getElementById("stat-win-percent"),
    btnResetStats: document.getElementById("btn-reset-stats"),

    // Help & Settings & Confirm modals
    helpModal: document.getElementById("help-modal"),
    settingsModal: document.getElementById("settings-modal"),
    settingSoundToggle: document.getElementById("setting-sound-toggle"),
    confirmModal: document.getElementById("confirm-modal"),
    confirmTitle: document.getElementById("confirm-title"),
    confirmMessage: document.getElementById("confirm-message"),
    btnConfirmOk: document.getElementById("btn-confirm-ok"),
    btnConfirmCancel: document.getElementById("btn-confirm-cancel"),
  };

  // --------------------------------------------------------------------------
  // Utility Functions
  // --------------------------------------------------------------------------
  function cloneData(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function getWinPercentage() {
    if (stats.gamesPlayed === 0) return 0;
    return Math.round((stats.gamesWon / stats.gamesPlayed) * 100);
  }

  function showToast(message, durationMs = 2400) {
    clearTimeout(state.toastTimeoutId);
    dom.toastMessage.textContent = message;
    dom.toastMessage.classList.remove("hidden");
    state.toastTimeoutId = setTimeout(() => {
      dom.toastMessage.classList.add("hidden");
    }, durationMs);
  }

  // --------------------------------------------------------------------------
  // Synthesized Sound Effects (Web Audio API)
  // --------------------------------------------------------------------------
  function playSound(type) {
    if (!settings.soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;

      if (type === "move" || type === "flip") {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(type === "flip" ? 420 : 280, now);
        osc.frequency.exponentialRampToValueAtTime(type === "flip" ? 640 : 180, now + 0.06);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.075);
      } else if (type === "foundation") {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (type === "invalid") {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.linearRampToValueAtTime(115, now + 0.12);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === "win") {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          const start = now + idx * 0.1;
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.1, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(start);
          osc.stop(start + 0.36);
        });
      }
    } catch {
      // Ignore audio restrictions silently
    }
  }

  // --------------------------------------------------------------------------
  // LocalStorage Persistence (Stats, Settings & Saved Game)
  // --------------------------------------------------------------------------
  function loadStorage() {
    try {
      const savedStats = JSON.parse(localStorage.getItem(STORAGE_KEYS.STATS));
      if (savedStats && typeof savedStats === "object") {
        stats.bestScore = Number(savedStats.bestScore) || 0;
        stats.gamesPlayed = Number(savedStats.gamesPlayed) || 0;
        stats.gamesWon = Number(savedStats.gamesWon) || 0;
      }

      const savedSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS));
      if (savedSettings && typeof savedSettings === "object") {
        settings.theme = savedSettings.theme === "dark" ? "dark" : "light";
        settings.cardBack = savedSettings.cardBack || "royal-blue";
        settings.soundEnabled = savedSettings.soundEnabled !== false;
      }
    } catch {
      // Fall back to defaults if storage is inaccessible or corrupted
    }
  }

  function saveStats() {
    try {
      localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
    } catch {
      // Ignore quota errors
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }

  function saveCurrentGame() {
    if (state.isWon) {
      clearSavedGame();
      return;
    }
    try {
      const payload = {
        stock: state.stock,
        waste: state.waste,
        foundations: state.foundations,
        tableau: state.tableau,
        initialDeal: state.initialDeal,
        score: state.score,
        moves: state.moves,
        seconds: state.seconds,
        stockPassCount: state.stockPassCount,
        hasStartedPlay: state.hasStartedPlay,
      };
      localStorage.setItem(STORAGE_KEYS.SAVE, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }

  function loadSavedGame() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SAVE);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        !Array.isArray(parsed.stock) ||
        !Array.isArray(parsed.waste) ||
        !Array.isArray(parsed.foundations) ||
        !Array.isArray(parsed.tableau)
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function clearSavedGame() {
    try {
      localStorage.removeItem(STORAGE_KEYS.SAVE);
    } catch {
      // Ignore errors
    }
  }

  // --------------------------------------------------------------------------
  // Deck Creation, Shuffling & Dealing
  // --------------------------------------------------------------------------
  function createDeck() {
    const deck = [];
    for (const suit of SUITS) {
      for (let rank = 1; rank <= 13; rank++) {
        deck.push({
          id: `${suit}-${rank}`,
          suit,
          rank,
          color: SUIT_COLORS[suit],
          faceUp: false,
        });
      }
    }
    return deck;
  }

  function shuffleDeck(deck) {
    const copy = cloneData(deck);
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function dealFromDeck(deck) {
    const stock = [];
    const waste = [];
    const foundations = [[], [], [], []];
    const tableau = [[], [], [], [], [], [], []];

    let cursor = 0;
    for (let col = 0; col < 7; col++) {
      for (let row = 0; row <= col; row++) {
        const card = cloneData(deck[cursor++]);
        card.faceUp = row === col; // Only top card starts face-up
        tableau[col].push(card);
      }
    }

    while (cursor < deck.length) {
      const card = cloneData(deck[cursor++]);
      card.faceUp = false;
      stock.push(card);
    }

    return { stock, waste, foundations, tableau };
  }

  // --------------------------------------------------------------------------
  // Game Lifecycle (New Game, Restart, Restore, Timer, Pause)
  // --------------------------------------------------------------------------
  function startNewGame() {
    stopAutoComplete();
    stopConfetti();
    const shuffled = shuffleDeck(createDeck());
    const dealt = dealFromDeck(shuffled);

    state.initialDeal = cloneData(dealt);
    applyDealSnapshot(dealt);
    state.undoStack = [];
    state.score = 0;
    state.moves = 0;
    state.seconds = 0;
    state.stockPassCount = 0;
    state.hasStartedPlay = false;
    state.isPaused = false;
    state.isWon = false;
    state.selected = null;

    dom.winModal.classList.add("hidden");
    dom.pauseOverlay.classList.add("hidden");
    updatePauseButton();
    startTimer();
    renderAll(true);
    saveCurrentGame();
    playSound("flip");
  }

  function restartCurrentGame() {
    if (!state.initialDeal) {
      startNewGame();
      return;
    }
    stopAutoComplete();
    stopConfetti();
    applyDealSnapshot(cloneData(state.initialDeal));
    state.undoStack = [];
    state.score = 0;
    state.moves = 0;
    state.seconds = 0;
    state.stockPassCount = 0;
    state.hasStartedPlay = false;
    state.isPaused = false;
    state.isWon = false;
    state.selected = null;

    dom.winModal.classList.add("hidden");
    dom.pauseOverlay.classList.add("hidden");
    updatePauseButton();
    startTimer();
    renderAll(true);
    saveCurrentGame();
    showToast("Current deal restarted.");
  }

  function applyDealSnapshot(deal) {
    state.stock = cloneData(deal.stock);
    state.waste = cloneData(deal.waste);
    state.foundations = cloneData(deal.foundations);
    state.tableau = cloneData(deal.tableau);
  }

  function restoreSavedGame(saved) {
    stopAutoComplete();
    state.stock = saved.stock;
    state.waste = saved.waste;
    state.foundations = saved.foundations;
    state.tableau = saved.tableau;
    state.initialDeal = saved.initialDeal || cloneData({
      stock: saved.stock,
      waste: saved.waste,
      foundations: saved.foundations,
      tableau: saved.tableau,
    });
    state.undoStack = [];
    state.score = Number(saved.score) || 0;
    state.moves = Number(saved.moves) || 0;
    state.seconds = Number(saved.seconds) || 0;
    state.stockPassCount = Number(saved.stockPassCount) || 0;
    state.hasStartedPlay = Boolean(saved.hasStartedPlay);
    state.isPaused = false;
    state.isWon = false;
    state.selected = null;

    updatePauseButton();
    startTimer();
    renderAll(false);
  }

  function startTimer() {
    clearInterval(state.timerId);
    state.timerId = setInterval(() => {
      if (!state.isPaused && !state.isWon && isBoardInteractive()) {
        state.seconds += 1;
        dom.hudTimer.textContent = formatTime(state.seconds);
        if (state.seconds % 5 === 0) {
          saveCurrentGame();
        }
      }
    }, 1000);
  }

  function isBoardInteractive() {
    return (
      dom.welcomeModal.classList.contains("hidden") &&
      dom.winModal.classList.contains("hidden") &&
      dom.statsModal.classList.contains("hidden") &&
      dom.helpModal.classList.contains("hidden") &&
      dom.settingsModal.classList.contains("hidden") &&
      dom.confirmModal.classList.contains("hidden")
    );
  }

  function togglePause() {
    if (state.isWon || !dom.welcomeModal.classList.contains("hidden")) return;
    state.isPaused = !state.isPaused;
    state.selected = null;
    clearHighlights();
    dom.pauseOverlay.classList.toggle("hidden", !state.isPaused);
    updatePauseButton();
    renderAll(false);
  }

  function updatePauseButton() {
    dom.pauseIcon.textContent = state.isPaused ? "▶" : "⏸";
    dom.btnPause.title = state.isPaused ? "Resume Game (P)" : "Pause Game (P)";
  }

  function markPlayStarted() {
    if (!state.hasStartedPlay) {
      state.hasStartedPlay = true;
      stats.gamesPlayed += 1;
      saveStats();
      updateStatsUI();
    }
  }

  // --------------------------------------------------------------------------
  // Undo Stack Management
  // --------------------------------------------------------------------------
  function pushUndoSnapshot() {
    state.undoStack.push({
      stock: cloneData(state.stock),
      waste: cloneData(state.waste),
      foundations: cloneData(state.foundations),
      tableau: cloneData(state.tableau),
      score: state.score,
      moves: state.moves,
      stockPassCount: state.stockPassCount,
    });
  }

  function undoLastMove() {
    if (state.isPaused || state.isWon || state.isAutoCompleting) return;
    if (state.undoStack.length === 0) {
      showToast("Nothing to undo.");
      return;
    }

    const previous = state.undoStack.pop();
    state.stock = previous.stock;
    state.waste = previous.waste;
    state.foundations = previous.foundations;
    state.tableau = previous.tableau;
    state.score = previous.score;
    state.moves = previous.moves;
    state.stockPassCount = previous.stockPassCount;
    state.selected = null;

    clearHighlights();
    playSound("flip");
    renderAll(false);
    saveCurrentGame();
  }

  // --------------------------------------------------------------------------
  // Move Validation & Execution (Klondike Rules)
  // --------------------------------------------------------------------------
  function isValidSequence(cards) {
    if (!cards || cards.length === 0) return false;
    for (let i = 0; i < cards.length; i++) {
      if (!cards[i].faceUp) return false;
      if (i > 0) {
        const prev = cards[i - 1];
        const curr = cards[i];
        if (prev.color === curr.color || curr.rank !== prev.rank - 1) {
          return false;
        }
      }
    }
    return true;
  }

  function canMoveToFoundation(cards, foundationIndex) {
    if (!cards || cards.length !== 1) return false;
    const card = cards[0];
    if (!card.faceUp) return false;

    const targetSuit = SUITS[foundationIndex];
    if (card.suit !== targetSuit) return false;

    const pile = state.foundations[foundationIndex];
    if (pile.length === 0) {
      return card.rank === 1; // Only Ace on empty foundation
    }
    const topCard = pile[pile.length - 1];
    return card.rank === topCard.rank + 1;
  }

  function canMoveToTableau(cards, tableauIndex) {
    if (!isValidSequence(cards)) return false;
    const leadCard = cards[0];
    const column = state.tableau[tableauIndex];

    if (column.length === 0) {
      return leadCard.rank === 13; // Only King on empty column
    }

    const topCard = column[column.length - 1];
    if (!topCard.faceUp) return false;
    return leadCard.color !== topCard.color && leadCard.rank === topCard.rank - 1;
  }

  function canMove(source, targetType, targetIndex) {
    if (source.pileType === targetType && source.pileIndex === targetIndex) {
      return false;
    }
    if (targetType === "foundation") {
      return canMoveToFoundation(source.cards, targetIndex);
    }
    if (targetType === "tableau") {
      return canMoveToTableau(source.cards, targetIndex);
    }
    return false;
  }

  function executeMove(source, targetType, targetIndex, { silent = false } = {}) {
    if (!canMove(source, targetType, targetIndex)) return false;

    markPlayStarted();
    pushUndoSnapshot();
    clearHighlights();

    // Remove cards from source pile
    let movedCards = [];
    if (source.pileType === "waste") {
      movedCards = [state.waste.pop()];
    } else if (source.pileType === "foundation") {
      movedCards = [state.foundations[source.pileIndex].pop()];
    } else if (source.pileType === "tableau") {
      const col = state.tableau[source.pileIndex];
      movedCards = col.splice(source.cardIndex);
      // Auto-flip newly exposed hidden card
      if (col.length > 0 && !col[col.length - 1].faceUp) {
        col[col.length - 1].faceUp = true;
        state.score += 5;
      }
    }

    // Add cards to target pile & update score
    if (targetType === "foundation") {
      state.foundations[targetIndex].push(movedCards[0]);
      if (source.pileType === "waste" || source.pileType === "tableau") {
        state.score += 10;
      }
      if (!silent) playSound("foundation");
    } else if (targetType === "tableau") {
      state.tableau[targetIndex].push(...movedCards);
      if (source.pileType === "waste") {
        state.score += 5;
      } else if (source.pileType === "foundation") {
        state.score = Math.max(0, state.score - 15);
      }
      if (!silent) playSound("move");
    }

    state.moves += 1;
    state.selected = null;

    renderAll(false);
    checkWinCondition();
    saveCurrentGame();
    return true;
  }

  function drawFromStock() {
    if (state.isPaused || state.isWon || state.isAutoCompleting) return;

    clearHighlights();
    state.selected = null;

    if (state.stock.length > 0) {
      markPlayStarted();
      pushUndoSnapshot();
      const card = state.stock.pop();
      card.faceUp = true;
      state.waste.push(card);
      state.moves += 1;
      playSound("flip");
      renderAll(false);
      saveCurrentGame();
    } else if (state.waste.length > 0) {
      markPlayStarted();
      pushUndoSnapshot();
      state.stockPassCount += 1;
      // Recycle waste back into stock in original order
      while (state.waste.length > 0) {
        const card = state.waste.pop();
        card.faceUp = false;
        state.stock.push(card);
      }
      if (state.stockPassCount > 1) {
        state.score = Math.max(0, state.score - 100);
      }
      state.moves += 1;
      playSound("flip");
      renderAll(false);
      saveCurrentGame();
    } else {
      showToast("No cards left in Stock or Waste.");
      playSound("invalid");
    }
  }

  function trySmartAutoMove(source) {
    // 1. Prefer moving a single card to its matching foundation
    if (source.cards.length === 1) {
      const fIndex = SUITS.indexOf(source.cards[0].suit);
      if (source.pileType !== "foundation" && canMoveToFoundation(source.cards, fIndex)) {
        return executeMove(source, "foundation", fIndex);
      }
    }

    // 2. Otherwise try moving to a valid tableau column
    for (let col = 0; col < 7; col++) {
      if (source.pileType === "tableau" && source.pileIndex === col) continue;
      if (canMoveToTableau(source.cards, col)) {
        // Avoid pointless move of a King already at base of an empty-backed column to another empty column
        if (
          source.pileType === "tableau" &&
          source.cardIndex === 0 &&
          state.tableau[col].length === 0
        ) {
          continue;
        }
        return executeMove(source, "tableau", col);
      }
    }

    return false;
  }

  // --------------------------------------------------------------------------
  // Hint Engine
  // --------------------------------------------------------------------------
  function findBestHint() {
    // Priority 1: Waste or Tableau top -> Foundation
    if (state.waste.length > 0) {
      const card = state.waste[state.waste.length - 1];
      const fIdx = SUITS.indexOf(card.suit);
      const source = { pileType: "waste", pileIndex: 0, cardIndex: state.waste.length - 1, cards: [card] };
      if (canMoveToFoundation(source.cards, fIdx)) {
        return { source, targetType: "foundation", targetIndex: fIdx };
      }
    }

    for (let col = 0; col < 7; col++) {
      const pile = state.tableau[col];
      if (pile.length === 0) continue;
      const card = pile[pile.length - 1];
      const fIdx = SUITS.indexOf(card.suit);
      const source = { pileType: "tableau", pileIndex: col, cardIndex: pile.length - 1, cards: [card] };
      if (canMoveToFoundation(source.cards, fIdx)) {
        return { source, targetType: "foundation", targetIndex: fIdx };
      }
    }

    // Priority 2: Tableau -> Tableau that reveals a hidden card or frees an empty column usefully
    for (let col = 0; col < 7; col++) {
      const pile = state.tableau[col];
      const firstFaceUpIdx = pile.findIndex((c) => c.faceUp);
      if (firstFaceUpIdx === -1) continue;

      const movingSlice = pile.slice(firstFaceUpIdx);
      const source = { pileType: "tableau", pileIndex: col, cardIndex: firstFaceUpIdx, cards: movingSlice };

      for (let targetCol = 0; targetCol < 7; targetCol++) {
        if (targetCol === col) continue;
        if (!canMoveToTableau(movingSlice, targetCol)) continue;

        // Avoid moving a King from index 0 to another empty column
        if (firstFaceUpIdx === 0 && state.tableau[targetCol].length === 0) {
          continue;
        }
        // Only suggest freeing index 0 if there's a King available to use the empty slot
        if (firstFaceUpIdx === 0 && !hasPlayableKing(col)) {
          continue;
        }
        return { source, targetType: "tableau", targetIndex: targetCol };
      }
    }

    // Priority 3: Waste -> Tableau
    if (state.waste.length > 0) {
      const card = state.waste[state.waste.length - 1];
      const source = { pileType: "waste", pileIndex: 0, cardIndex: state.waste.length - 1, cards: [card] };
      for (let targetCol = 0; targetCol < 7; targetCol++) {
        if (canMoveToTableau(source.cards, targetCol)) {
          return { source, targetType: "tableau", targetIndex: targetCol };
        }
      }
    }

    // Priority 4: Draw from Stock or Recycle Waste
    if (state.stock.length > 0 || state.waste.length > 0) {
      return { source: { pileType: "stock" }, targetType: "stock", targetIndex: 0 };
    }

    return null;
  }

  function hasPlayableKing(excludeCol) {
    if (state.waste.length > 0 && state.waste[state.waste.length - 1].rank === 13) {
      return true;
    }
    return state.tableau.some((col, idx) => {
      if (idx === excludeCol) return false;
      const firstFaceUpIdx = col.findIndex((c) => c.faceUp);
      return firstFaceUpIdx > 0 && col[firstFaceUpIdx].rank === 13;
    });
  }

  function showHint() {
    if (state.isPaused || state.isWon || state.isAutoCompleting) return;
    clearHighlights();

    const hint = findBestHint();
    if (!hint) {
      showToast("No valid moves available. Try Undo or start a New Game.");
      playSound("invalid");
      return;
    }

    if (hint.targetType === "stock") {
      dom.stockPile.classList.add("hint-highlight");
      showToast(state.stock.length > 0 ? "Hint: Draw a card from Stock." : "Hint: Recycle Waste back to Stock.");
    } else {
      const srcEl = getCardElement(hint.source.pileType, hint.source.pileIndex, hint.source.cardIndex);
      const targetEl = getTargetHighlightElement(hint.targetType, hint.targetIndex);
      if (srcEl) srcEl.classList.add("hint-highlight");
      if (targetEl) targetEl.classList.add("hint-highlight");

      const lead = hint.source.cards[0];
      const cardName = `${RANK_LABELS[lead.rank]}${SUIT_SYMBOLS[lead.suit]}`;
      const destLabel = hint.targetType === "foundation" ? "Foundation" : `Column ${hint.targetIndex + 1}`;
      showToast(`Hint: Move ${cardName} to ${destLabel}.`);
    }

    state.hintTimeoutId = setTimeout(clearHighlights, 2200);
  }

  function clearHighlights() {
    clearTimeout(state.hintTimeoutId);
    document.querySelectorAll(".hint-highlight, .drop-target-valid").forEach((el) => {
      el.classList.remove("hint-highlight", "drop-target-valid");
    });
  }

  // --------------------------------------------------------------------------
  // Auto Complete & Win Detection
  // --------------------------------------------------------------------------
  function canAutoComplete() {
    if (state.isWon || state.isPaused || state.isAutoCompleting) return false;
    const totalInFoundations = state.foundations.reduce((sum, pile) => sum + pile.length, 0);
    if (totalInFoundations >= 52) return false;

    // Deterministic in Draw-1 once every tableau card is face-up
    return state.tableau.every((col) => col.every((card) => card.faceUp));
  }

  function startAutoComplete() {
    if (!canAutoComplete()) return;
    state.isAutoCompleting = true;
    state.selected = null;
    clearHighlights();
    dom.btnAutoComplete.disabled = true;

    let safetySteps = 0;
    const step = () => {
      if (state.isWon || safetySteps > 300) {
        stopAutoComplete();
        return;
      }
      safetySteps += 1;

      // 1. Try moving any exposed tableau card to foundation
      for (let col = 0; col < 7; col++) {
        const pile = state.tableau[col];
        if (pile.length === 0) continue;
        const topCard = pile[pile.length - 1];
        const fIdx = SUITS.indexOf(topCard.suit);
        const source = { pileType: "tableau", pileIndex: col, cardIndex: pile.length - 1, cards: [topCard] };
        if (canMoveToFoundation(source.cards, fIdx)) {
          executeMove(source, "foundation", fIdx);
          return;
        }
      }

      // 2. Try moving top waste card to foundation
      if (state.waste.length > 0) {
        const topWaste = state.waste[state.waste.length - 1];
        const fIdx = SUITS.indexOf(topWaste.suit);
        const source = { pileType: "waste", pileIndex: 0, cardIndex: state.waste.length - 1, cards: [topWaste] };
        if (canMoveToFoundation(source.cards, fIdx)) {
          executeMove(source, "foundation", fIdx);
          return;
        }
      }

      // 3. Otherwise cycle stock/waste to surface remaining cards
      if (state.stock.length > 0 || state.waste.length > 0) {
        drawFromStock();
        return;
      }

      stopAutoComplete();
    };

    state.autoCompleteTimerId = setInterval(step, 95);
  }

  function stopAutoComplete() {
    clearInterval(state.autoCompleteTimerId);
    state.autoCompleteTimerId = null;
    state.isAutoCompleting = false;
    dom.btnAutoComplete.disabled = false;
  }

  function checkWinCondition() {
    const totalFoundationCards = state.foundations.reduce((sum, pile) => sum + pile.length, 0);
    if (totalFoundationCards !== 52 || state.isWon) return;

    state.isWon = true;
    stopAutoComplete();
    clearInterval(state.timerId);
    clearSavedGame();

    stats.gamesWon += 1;
    const isNewRecord = state.score > stats.bestScore;
    if (isNewRecord) {
      stats.bestScore = state.score;
    }
    saveStats();
    updateStatsUI();

    dom.winScore.textContent = state.score;
    dom.winMoves.textContent = state.moves;
    dom.winTime.textContent = formatTime(state.seconds);
    dom.winBest.textContent = stats.bestScore;
    dom.newRecordPill.classList.toggle("hidden", !isNewRecord);

    playSound("win");
    dom.winModal.classList.remove("hidden");
    launchConfetti();
  }

  // --------------------------------------------------------------------------
  // Confetti Victory Animation
  // --------------------------------------------------------------------------
  function launchConfetti() {
    const canvas = dom.confettiCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#f5b942", "#22c55e", "#ef4444", "#38bdf8", "#ffffff", "#a855f7"];
    const particles = Array.from({ length: 110 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      vx: -2 + Math.random() * 4,
      vy: 2.5 + Math.random() * 4,
      angle: Math.random() * Math.PI * 2,
      spin: -0.1 + Math.random() * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    function drawFrame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;
        if (p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      state.confettiAnimationId = requestAnimationFrame(drawFrame);
    }

    drawFrame();
  }

  function stopConfetti() {
    cancelAnimationFrame(state.confettiAnimationId);
    state.confettiAnimationId = null;
    const ctx = dom.confettiCanvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, dom.confettiCanvas.width, dom.confettiCanvas.height);
    }
  }

  // --------------------------------------------------------------------------
  // Rendering Engine
  // --------------------------------------------------------------------------
  function createCardElement(card, pileType, pileIndex, cardIndex, animateDeal) {
    const el = document.createElement("div");
    el.className = `card ${card.faceUp ? "face-up" : "face-down"} ${card.color}`;
    if (animateDeal) el.classList.add("card-enter");

    el.dataset.cardId = card.id;
    el.dataset.pileType = pileType;
    el.dataset.pileIndex = String(pileIndex);
    el.dataset.cardIndex = String(cardIndex);

    if (!card.faceUp) {
      const back = document.createElement("div");
      back.className = "card-back-pattern";
      el.appendChild(back);
      return el;
    }

    const rankText = RANK_LABELS[card.rank];
    const suitSymbol = SUIT_SYMBOLS[card.suit];

    el.setAttribute("aria-label", `${rankText} of ${card.suit}`);

    const topCorner = document.createElement("div");
    topCorner.className = "card-corner card-corner-top";
    topCorner.innerHTML = `<span class="card-rank">${rankText}</span><span class="card-suit-small">${suitSymbol}</span>`;

    const bottomCorner = document.createElement("div");
    bottomCorner.className = "card-corner card-corner-bottom";
    bottomCorner.innerHTML = `<span class="card-rank">${rankText}</span><span class="card-suit-small">${suitSymbol}</span>`;

    const center = document.createElement("div");
    center.className = "card-center";
    center.appendChild(createCardCenterArtwork(card.rank, suitSymbol));

    // Compact center suit shown only on narrow mobile screens
    const mobileSuit = document.createElement("span");
    mobileSuit.className = "mobile-center-suit";
    mobileSuit.textContent = suitSymbol;
    if (card.rank >= 2 && card.rank <= 10) {
      center.appendChild(mobileSuit);
    }

    el.append(topCorner, center, bottomCorner);

    // Highlight if currently selected
    if (
      state.selected &&
      state.selected.pileType === pileType &&
      state.selected.pileIndex === pileIndex &&
      cardIndex >= state.selected.cardIndex
    ) {
      el.classList.add("selected");
    }

    // Bind pointer interactions for playable cards
    el.addEventListener("pointerdown", handleCardPointerDown);

    return el;
  }

  function createCardCenterArtwork(rank, suitSymbol) {
    if (rank === 1) {
      const ace = document.createElement("span");
      ace.className = "card-ace-symbol";
      ace.textContent = suitSymbol;
      return ace;
    }

    if (rank >= 11) {
      const frame = document.createElement("div");
      frame.className = "card-court-frame";
      const crown = rank === 13 ? "♔" : rank === 12 ? "♕" : "♘";
      frame.innerHTML = `
        <span class="card-court-crown">${crown}</span>
        <span class="card-court-letter">${RANK_LABELS[rank]}</span>
        <span class="card-court-suit">${suitSymbol}</span>
      `;
      return frame;
    }

    const grid = document.createElement("div");
    grid.className = "pip-grid";
    const coords = PIP_LAYOUTS[rank] || [];
    for (const [x, y, flipped] of coords) {
      const pip = document.createElement("span");
      pip.className = `pip${flipped ? " flipped" : ""}`;
      pip.style.left = `${x}%`;
      pip.style.top = `${y}%`;
      pip.textContent = suitSymbol;
      grid.appendChild(pip);
    }
    return grid;
  }

  function clearPileCards(pileEl) {
    pileEl.querySelectorAll(".card").forEach((node) => node.remove());
  }

  function getCSSOffsets() {
    const styles = getComputedStyle(document.documentElement);
    return {
      down: parseFloat(styles.getPropertyValue("--offset-down")) || 16,
      up: parseFloat(styles.getPropertyValue("--offset-up")) || 28,
    };
  }

  function renderAll(animateDeal = false) {
    // 1. Stock Pile (show up to 3 layered card backs for stack depth)
    clearPileCards(dom.stockPile);
    dom.stockCount.textContent = state.stock.length;
    dom.stockCount.classList.toggle("hidden", state.stock.length === 0);

    if (!state.isPaused && state.stock.length > 0) {
      const visibleDepth = Math.min(3, state.stock.length);
      for (let i = 0; i < visibleDepth; i++) {
        const card = state.stock[state.stock.length - visibleDepth + i];
        const el = createCardElement(card, "stock", 0, state.stock.length - 1, false);
        el.style.top = `${-i * 2}px`;
        el.style.left = `${-i * 2}px`;
        el.style.pointerEvents = "none";
        dom.stockPile.appendChild(el);
      }
    }

    // 2. Waste Pile (fan top up to 3 cards slightly for visual polish; only top is playable)
    clearPileCards(dom.wastePile);
    if (!state.isPaused && state.waste.length > 0) {
      const startIdx = Math.max(0, state.waste.length - 3);
      for (let i = startIdx; i < state.waste.length; i++) {
        const card = state.waste[i];
        const el = createCardElement(card, "waste", 0, i, false);
        const offsetIndex = i - startIdx;
        el.style.left = `${offsetIndex * 12}px`;
        el.style.zIndex = String(i + 1);
        if (i !== state.waste.length - 1) {
          el.style.pointerEvents = "none";
        }
        dom.wastePile.appendChild(el);
      }
    }

    // 3. Foundation Piles
    dom.foundationPiles.forEach((pileEl, fIdx) => {
      clearPileCards(pileEl);
      const pile = state.foundations[fIdx];
      if (!state.isPaused && pile.length > 0) {
        const topIdx = pile.length - 1;
        const el = createCardElement(pile[topIdx], "foundation", fIdx, topIdx, false);
        el.style.zIndex = "2";
        pileEl.appendChild(el);
      }
    });

    // 4. Tableau Columns
    const { down, up } = getCSSOffsets();
    dom.tableauPiles.forEach((pileEl, colIdx) => {
      clearPileCards(pileEl);
      const column = state.tableau[colIdx];
      if (state.isPaused) return;

      // Gently compress face-up spacing if column grows very tall
      const faceUpCount = column.filter((c) => c.faceUp).length;
      const effectiveUp = faceUpCount > 9 ? Math.max(18, up - (faceUpCount - 9) * 1.6) : up;

      let yOffset = 0;
      column.forEach((card, cardIdx) => {
        const el = createCardElement(card, "tableau", colIdx, cardIdx, animateDeal);
        el.style.top = `${yOffset}px`;
        el.style.zIndex = String(cardIdx + 1);
        pileEl.appendChild(el);
        yOffset += card.faceUp ? effectiveUp : down;
      });
    });

    // 5. Update HUD & Controls
    dom.hudScore.textContent = state.score;
    dom.hudMoves.textContent = state.moves;
    dom.hudTimer.textContent = formatTime(state.seconds);
    dom.hudBestScore.textContent = stats.bestScore;
    dom.btnUndo.disabled = state.undoStack.length === 0 || state.isPaused || state.isAutoCompleting;
    dom.btnAutoComplete.classList.toggle("hidden", !canAutoComplete());

    updateStatsUI();
  }

  function updateStatsUI() {
    const winPct = `${getWinPercentage()}%`;

    dom.hudBestScore.textContent = stats.bestScore;
    dom.welcomeBestScore.textContent = stats.bestScore;
    dom.welcomeGamesPlayed.textContent = stats.gamesPlayed;
    dom.welcomeWinRate.textContent = winPct;

    dom.statCurrentScore.textContent = state.score;
    dom.statCurrentMoves.textContent = state.moves;
    dom.statCurrentTime.textContent = formatTime(state.seconds);
    dom.statBestScore.textContent = stats.bestScore;
    dom.statGamesPlayed.textContent = stats.gamesPlayed;
    dom.statGamesWon.textContent = stats.gamesWon;
    dom.statWinPercent.textContent = winPct;
  }

  function getCardElement(pileType, pileIndex, cardIndex) {
    return document.querySelector(
      `.card[data-pile-type="${pileType}"][data-pile-index="${pileIndex}"][data-card-index="${cardIndex}"]`
    );
  }

  function getTargetHighlightElement(targetType, targetIndex) {
    if (targetType === "foundation") {
      const pile = state.foundations[targetIndex];
      if (pile.length > 0) {
        return getCardElement("foundation", targetIndex, pile.length - 1);
      }
      return dom.foundationPiles[targetIndex];
    }
    if (targetType === "tableau") {
      const pile = state.tableau[targetIndex];
      if (pile.length > 0) {
        return getCardElement("tableau", targetIndex, pile.length - 1);
      }
      return dom.tableauPiles[targetIndex];
    }
    return null;
  }

  // --------------------------------------------------------------------------
  // Unified Pointer Drag-and-Drop & Click-to-Move Interactions
  // --------------------------------------------------------------------------
  function getMovableSlice(pileType, pileIndex, cardIndex) {
    if (pileType === "waste") {
      if (cardIndex !== state.waste.length - 1) return null;
      return [state.waste[cardIndex]];
    }
    if (pileType === "foundation") {
      const pile = state.foundations[pileIndex];
      if (cardIndex !== pile.length - 1) return null;
      return [pile[cardIndex]];
    }
    if (pileType === "tableau") {
      const col = state.tableau[pileIndex];
      const slice = col.slice(cardIndex);
      if (!isValidSequence(slice)) return null;
      return slice;
    }
    return null;
  }

  function handleCardPointerDown(event) {
    if (state.isPaused || state.isWon || state.isAutoCompleting) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const cardEl = event.currentTarget;
    const pileType = cardEl.dataset.pileType;
    const pileIndex = Number(cardEl.dataset.pileIndex);
    const cardIndex = Number(cardEl.dataset.cardIndex);
    const cards = getMovableSlice(pileType, pileIndex, cardIndex);

    if (!cards) return;

    event.stopPropagation();

    const rect = cardEl.getBoundingClientRect();
    const source = { pileType, pileIndex, cardIndex, cards };

    // Collect DOM elements belonging to this stack (for hiding/cloning during drag)
    const stackElements = [];
    if (pileType === "tableau") {
      const pileEl = dom.tableauPiles[pileIndex];
      pileEl.querySelectorAll(".card").forEach((el) => {
        if (Number(el.dataset.cardIndex) >= cardIndex) {
          stackElements.push(el);
        }
      });
    } else {
      stackElements.push(cardEl);
    }

    dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      baseTop: rect.top,
      source,
      stackElements,
      dragWrapper: null,
      isDragging: false,
      validTargets: [],
    };

    window.addEventListener("pointermove", handleWindowPointerMove);
    window.addEventListener("pointerup", handleWindowPointerUp);
    window.addEventListener("pointercancel", handleWindowPointerCancel);
  }

  function handleWindowPointerMove(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;

    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;

    if (!dragState.isDragging && Math.hypot(dx, dy) >= 6) {
      startDraggingVisuals();
    }

    if (dragState.isDragging && dragState.dragWrapper) {
      const x = event.clientX - dragState.offsetX;
      const y = event.clientY - dragState.offsetY;
      dragState.dragWrapper.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
  }

  function startDraggingVisuals() {
    dragState.isDragging = true;
    state.selected = null;
    clearHighlights();

    const wrapper = document.createElement("div");
    wrapper.className = "drag-stack";

    const firstRect = dragState.stackElements[0].getBoundingClientRect();
    dragState.stackElements.forEach((origEl) => {
      const origRect = origEl.getBoundingClientRect();
      const clone = origEl.cloneNode(true);
      clone.classList.remove("selected", "hint-highlight");
      clone.style.position = "absolute";
      clone.style.left = "0px";
      clone.style.top = `${origRect.top - firstRect.top}px`;
      wrapper.appendChild(clone);
      origEl.style.visibility = "hidden";
    });

    wrapper.style.transform = `translate3d(${firstRect.left}px, ${firstRect.top}px, 0)`;
    dom.dragLayer.appendChild(wrapper);
    dragState.dragWrapper = wrapper;

    // Identify and highlight valid drop targets
    dragState.validTargets = computeValidDropTargets(dragState.source);
    dragState.validTargets.forEach((target) => {
      const el = getTargetHighlightElement(target.type, target.index);
      if (el) el.classList.add("drop-target-valid");
    });
  }

  function computeValidDropTargets(source) {
    const targets = [];
    for (let f = 0; f < 4; f++) {
      if (canMove(source, "foundation", f)) {
        targets.push({ type: "foundation", index: f, el: dom.foundationPiles[f] });
      }
    }
    for (let t = 0; t < 7; t++) {
      if (canMove(source, "tableau", t)) {
        targets.push({ type: "tableau", index: t, el: dom.tableauPiles[t] });
      }
    }
    return targets;
  }

  function handleWindowPointerUp(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    cleanupWindowPointerListeners();
    suppressSlotClickUntil = Date.now() + 100;

    if (dragState.isDragging) {
      const dropTarget = findBestDropTarget();
      cleanupDragVisuals();
      if (dropTarget) {
        executeMove(dragState.source, dropTarget.type, dropTarget.index);
      } else {
        playSound("invalid");
        renderAll(false);
      }
    } else {
      const clickedSource = dragState.source;
      handleCardClickOrTap(clickedSource);
    }

    dragState = null;
  }

  function handleWindowPointerCancel(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    cleanupWindowPointerListeners();
    cleanupDragVisuals();
    dragState = null;
    renderAll(false);
  }

  function cleanupWindowPointerListeners() {
    window.removeEventListener("pointermove", handleWindowPointerMove);
    window.removeEventListener("pointerup", handleWindowPointerUp);
    window.removeEventListener("pointercancel", handleWindowPointerCancel);
  }

  function cleanupDragVisuals() {
    if (dragState && dragState.dragWrapper) {
      dragState.dragWrapper.remove();
    }
    clearHighlights();
  }

  function findBestDropTarget() {
    if (!dragState || !dragState.dragWrapper) return null;
    const draggedCard = dragState.dragWrapper.firstElementChild;
    if (!draggedCard) return null;

    const dragRect = draggedCard.getBoundingClientRect();
    let bestTarget = null;
    let bestArea = 0;

    for (const target of dragState.validTargets) {
      const targetEl = getTargetHighlightElement(target.type, target.index) || target.el;
      const targetRect = targetEl.getBoundingClientRect();

      // Expand target bounding box slightly downward for tableau piles to make dropping forgiving
      const pad = 12;
      const left = Math.max(dragRect.left, targetRect.left - pad);
      const right = Math.min(dragRect.right, targetRect.right + pad);
      const top = Math.max(dragRect.top, targetRect.top - pad);
      const bottom = Math.min(dragRect.bottom, targetRect.bottom + pad);

      if (right > left && bottom > top) {
        const area = (right - left) * (bottom - top);
        if (area > bestArea) {
          bestArea = area;
          bestTarget = target;
        }
      }
    }

    return bestTarget;
  }

  function handleCardClickOrTap(clickedSource) {
    const leadId = clickedSource.cards[0].id;
    const now = Date.now();
    const isDoubleClick =
      state.lastClickInfo.cardId === leadId && now - state.lastClickInfo.time < 340;
    state.lastClickInfo = { cardId: leadId, time: now };

    // Double-click attempts smart auto-move directly
    if (isDoubleClick) {
      state.selected = null;
      if (!trySmartAutoMove(clickedSource)) {
        shakeCardElement(clickedSource);
        playSound("invalid");
      }
      return;
    }

    // If a card/stack is already selected, try moving it onto the clicked pile
    if (state.selected) {
      const sameCard =
        state.selected.pileType === clickedSource.pileType &&
        state.selected.pileIndex === clickedSource.pileIndex &&
        state.selected.cardIndex === clickedSource.cardIndex;

      if (sameCard) {
        state.selected = null;
        renderAll(false);
        return;
      }

      if (
        (clickedSource.pileType === "tableau" || clickedSource.pileType === "foundation") &&
        canMove(state.selected, clickedSource.pileType, clickedSource.pileIndex)
      ) {
        executeMove(state.selected, clickedSource.pileType, clickedSource.pileIndex);
        return;
      }
    }

    // Otherwise select the newly clicked card/stack
    state.selected = clickedSource;
    renderAll(false);
  }

  function shakeCardElement(source) {
    const el = getCardElement(source.pileType, source.pileIndex, source.cardIndex);
    if (!el) return;
    el.classList.remove("invalid-shake");
    void el.offsetWidth; // Force reflow to restart animation
    el.classList.add("invalid-shake");
  }

  // Click on empty foundation or empty tableau slot when a card is selected
  function handleEmptySlotClick(pileType, pileIndex, event) {
    if (Date.now() < suppressSlotClickUntil) return;
    if (event && event.target.closest(".card")) return;
    if (state.isPaused || state.isWon || state.isAutoCompleting || !state.selected) return;

    if (canMove(state.selected, pileType, pileIndex)) {
      executeMove(state.selected, pileType, pileIndex);
    } else {
      showToast(
        pileType === "foundation"
          ? "Foundation piles build up from Ace to King by matching suit."
          : "Only a King can be placed in an empty column."
      );
      shakeCardElement(state.selected);
      playSound("invalid");
    }
  }

  // --------------------------------------------------------------------------
  // Modals, Confirmations & Settings UI
  // --------------------------------------------------------------------------
  function applySettingsToDOM() {
    document.documentElement.setAttribute("data-theme", settings.theme);
    document.documentElement.setAttribute("data-card-back", settings.cardBack);

    dom.soundIcon.textContent = settings.soundEnabled ? "🔊" : "🔇";
    dom.btnSound.setAttribute("aria-pressed", String(settings.soundEnabled));
    dom.settingSoundToggle.checked = settings.soundEnabled;

    document.querySelectorAll("[data-setting-theme]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.settingTheme === settings.theme);
    });

    document.querySelectorAll("[data-setting-back]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.settingBack === settings.cardBack);
    });
  }

  function openModal(modalEl) {
    updateStatsUI();
    modalEl.classList.remove("hidden");
  }

  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
  }

  function closeAllModals() {
    [
      dom.statsModal,
      dom.helpModal,
      dom.settingsModal,
      dom.confirmModal,
    ].forEach((m) => m.classList.add("hidden"));
  }

  function askConfirmation(title, message, onConfirm) {
    dom.confirmTitle.textContent = title;
    dom.confirmMessage.textContent = message;
    pendingConfirmAction = onConfirm;
    openModal(dom.confirmModal);
  }

  function requestNewGameWithConfirm() {
    if (state.moves > 0 && !state.isWon) {
      askConfirmation(
        "Start New Game?",
        "Your current game is still in progress. Starting a new game will replace this deal.",
        () => startNewGame()
      );
    } else {
      startNewGame();
    }
  }

  function requestRestartWithConfirm() {
    if (state.moves > 0 && !state.isWon) {
      askConfirmation(
        "Restart Current Deal?",
        "This will reset your score, moves, and timer back to the start of this deal.",
        () => restartCurrentGame()
      );
    } else {
      restartCurrentGame();
    }
  }

  // --------------------------------------------------------------------------
  // Event Binding
  // --------------------------------------------------------------------------
  function bindEvents() {
    // Stock pile click & keyboard activation
    dom.stockPile.addEventListener("click", drawFromStock);
    dom.stockPile.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        drawFromStock();
      }
    });

    // Empty pile slot clicks for moving selected card
    dom.foundationPiles.forEach((el, idx) => {
      el.addEventListener("click", (e) => handleEmptySlotClick("foundation", idx, e));
    });
    dom.tableauPiles.forEach((el, idx) => {
      el.addEventListener("click", (e) => handleEmptySlotClick("tableau", idx, e));
    });

    // Click empty board space to deselect
    dom.gameBoard.addEventListener("click", (e) => {
      if (e.target === dom.gameBoard || e.target.classList.contains("tableau-row") || e.target.classList.contains("top-row")) {
        if (state.selected) {
          state.selected = null;
          renderAll(false);
        }
      }
    });

    // Toolbar controls
    dom.btnNewGame.addEventListener("click", requestNewGameWithConfirm);
    dom.btnRestart.addEventListener("click", requestRestartWithConfirm);
    dom.btnUndo.addEventListener("click", undoLastMove);
    dom.btnHint.addEventListener("click", showHint);
    dom.btnAutoComplete.addEventListener("click", startAutoComplete);
    dom.btnPause.addEventListener("click", togglePause);
    dom.btnResume.addEventListener("click", togglePause);

    dom.btnSound.addEventListener("click", () => {
      settings.soundEnabled = !settings.soundEnabled;
      saveSettings();
      applySettingsToDOM();
      showToast(settings.soundEnabled ? "Sound enabled." : "Sound muted.");
    });

    dom.btnStats.addEventListener("click", () => openModal(dom.statsModal));
    dom.btnHelp.addEventListener("click", () => openModal(dom.helpModal));
    dom.btnSettings.addEventListener("click", () => openModal(dom.settingsModal));

    // Welcome screen actions
    dom.btnPlayGame.addEventListener("click", () => {
      closeModal(dom.welcomeModal);
      startNewGame();
    });

    dom.btnContinueGame.addEventListener("click", () => {
      const saved = loadSavedGame();
      closeModal(dom.welcomeModal);
      if (saved) {
        restoreSavedGame(saved);
        showToast("Saved game restored.");
      } else {
        startNewGame();
      }
    });

    dom.btnWelcomeRules.addEventListener("click", () => openModal(dom.helpModal));
    dom.btnWelcomeSettings.addEventListener("click", () => openModal(dom.settingsModal));

    // Win modal actions
    dom.btnWinNewGame.addEventListener("click", () => {
      closeModal(dom.winModal);
      startNewGame();
    });

    dom.btnWinStats.addEventListener("click", () => openModal(dom.statsModal));

    // Reset stats confirmation
    dom.btnResetStats.addEventListener("click", () => {
      askConfirmation(
        "Reset Statistics?",
        "This will permanently clear your Best Score, Games Played, and Games Won.",
        () => {
          stats.bestScore = 0;
          stats.gamesPlayed = 0;
          stats.gamesWon = 0;
          saveStats();
          updateStatsUI();
          showToast("Statistics reset.");
        }
      );
    });

    // Confirm modal actions
    dom.btnConfirmOk.addEventListener("click", () => {
      const fn = pendingConfirmAction;
      pendingConfirmAction = null;
      closeModal(dom.confirmModal);
      if (typeof fn === "function") fn();
    });

    dom.btnConfirmCancel.addEventListener("click", () => {
      pendingConfirmAction = null;
      closeModal(dom.confirmModal);
    });

    // Generic modal close buttons & backdrop click
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.dataset.closeModal);
        if (target) closeModal(target);
      });
    });

    [dom.statsModal, dom.helpModal, dom.settingsModal, dom.confirmModal].forEach((overlay) => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal(overlay);
      });
    });

    // Settings controls
    document.querySelectorAll("[data-setting-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        settings.theme = btn.dataset.settingTheme;
        saveSettings();
        applySettingsToDOM();
      });
    });

    document.querySelectorAll("[data-setting-back]").forEach((btn) => {
      btn.addEventListener("click", () => {
        settings.cardBack = btn.dataset.settingBack;
        saveSettings();
        applySettingsToDOM();
      });
    });

    dom.settingSoundToggle.addEventListener("change", (e) => {
      settings.soundEnabled = e.target.checked;
      saveSettings();
      applySettingsToDOM();
    });

    // Global Keyboard Shortcuts
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

      const key = e.key.toLowerCase();

      if (key === "escape") {
        if (!dom.confirmModal.classList.contains("hidden")) {
          pendingConfirmAction = null;
          closeModal(dom.confirmModal);
        } else if (!dom.statsModal.classList.contains("hidden") ||
                   !dom.helpModal.classList.contains("hidden") ||
                   !dom.settingsModal.classList.contains("hidden")) {
          closeAllModals();
        } else if (state.selected) {
          state.selected = null;
          renderAll(false);
        }
        return;
      }

      if (!isBoardInteractive()) return;

      if ((e.ctrlKey || e.metaKey) && key === "z") {
        e.preventDefault();
        undoLastMove();
        return;
      }

      switch (key) {
        case " ":
        case "d":
          e.preventDefault();
          drawFromStock();
          break;
        case "z":
          undoLastMove();
          break;
        case "h":
          showHint();
          break;
        case "a":
          if (canAutoComplete()) startAutoComplete();
          break;
        case "n":
          requestNewGameWithConfirm();
          break;
        case "r":
          requestRestartWithConfirm();
          break;
        case "p":
          togglePause();
          break;
        case "m":
          dom.btnSound.click();
          break;
        case "?":
          openModal(dom.helpModal);
          break;
      }
    });

    // Resize listener for confetti canvas
    window.addEventListener("resize", () => {
      if (!dom.winModal.classList.contains("hidden")) {
        dom.confettiCanvas.width = window.innerWidth;
        dom.confettiCanvas.height = window.innerHeight;
      }
    });
  }

  // --------------------------------------------------------------------------
  // Initialization
  // --------------------------------------------------------------------------
  function init() {
    loadStorage();
    applySettingsToDOM();
    updateStatsUI();
    bindEvents();

    // Prepare initial background deal and offer "Continue" if a saved game exists
    const saved = loadSavedGame();
    if (saved && saved.moves > 0) {
      dom.btnContinueGame.classList.remove("hidden");
      restoreSavedGame(saved);
    } else {
      const shuffled = shuffleDeck(createDeck());
      const dealt = dealFromDeck(shuffled);
      state.initialDeal = cloneData(dealt);
      applyDealSnapshot(dealt);
      renderAll(false);
    }
  }

  init();
})();
