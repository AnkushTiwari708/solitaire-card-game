# Classic Klondike Solitaire

A complete, browser-based **Classic Klondike Solitaire** card game built purely with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** for an Internet and Web Technology (IWT) academic project. It runs entirely client-side with zero external frameworks or backend dependencies, persisting player statistics, preferences, and active game progress via `localStorage`.

---

## Features

- **Authentic Klondike Rules:** Standard 52-card deck shuffled with Fisher-Yates, dealt into 7 tableau columns (1 to 7 cards, top card face-up) and a 24-card stock pile.
- **Smooth Controls (Desktop & Touch):**
  - Unified Pointer Events supporting **drag-and-drop** of single cards or valid face-up sequences.
  - **Click-to-select & click-to-move** interaction.
  - **Double-click** smart auto-move to foundations or valid tableau columns.
- **Full Game Toolkit:**
  - **New Game** & **Restart Current Deal** (with confirmation prompts when a game is in progress).
  - **Multi-step Undo** restoring previous board states, flipped cards, score, and move counts.
  - **Smart Hint** highlighting genuinely helpful valid moves (or notifying when no moves remain).
  - **Auto Complete** button appearing once all hidden tableau cards are revealed, smoothly finishing the game.
  - **Pause / Resume** hiding cards and freezing the timer.
  - **Synthesized Sound Effects** via the Web Audio API (toggleable mute/unmute).
- **Statistics & Persistence:** Tracks Current Score, Moves, Elapsed Time, Best Score, Games Played, Games Won, and Win Percentage in `localStorage`.
- **Customizable Aesthetics:**
  - **Light / Dark Casino Felt Themes** (Classic Green & Midnight Felt).
  - **4 Card-Back Designs** (Royal Blue, Crimson, Emerald, Obsidian).
  - **Responsive Design** adapting cleanly across desktop, laptop, tablet, and mobile viewports.
  - **Welcome Screen, How-to-Play Modal, Keyboard Shortcuts, and Victory Celebration** with animated confetti.

---

## Technologies Used

- **HTML5:** Semantic structure, accessible ARIA attributes, modals, and `<canvas>` for victory confetti.
- **CSS3:** CSS Custom Properties for theming, Grid/Flexbox responsive layouts, realistic playing card pip layouts, card-back patterns, and keyframe animations.
- **JavaScript (ES6+):** Modular game state management, Klondike rule validation, pointer-based drag-and-drop, Web Audio API sound synthesis, and `localStorage` persistence.

---

## Project Structure

```text
solitaire-game/
├── index.html   # Page layout, HUD controls, modals, welcome & victory screens
├── style.css    # Responsive design, casino themes, card faces/backs & animations
├── script.js    # Deck shuffling, Klondike rules, drag/click, undo, hint, stats
└── README.md    # Project overview, rules, and instructions
```

---

## How to Run the Game

1. Download or clone the `solitaire-game` folder to your computer.
2. Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari) — **or** serve it with a local static server (e.g., VS Code *Live Server* or `npx serve`).
3. Click **Play Game** on the welcome screen and start playing.

---

## Game Rules

1. **Objective:** Move all 52 cards into the **4 Foundation piles** (♠, ♥, ♣, ♦), building each suit upward from **Ace to King** (`A, 2, 3 ... Q, K`).
2. **Tableau Columns:** Build columns downward in rank (`K, Q, J ... 2, A`) with **alternating colors** (red on black, black on red).
3. **Empty Columns:** Only a **King** (or a valid sequence starting with a King) may be placed into an empty tableau column.
4. **Stock & Waste:** Click the Stock pile to draw 1 card at a time into the Waste pile. When the Stock is empty, click the slot to recycle the Waste pile back into Stock.
5. **Auto-Flip:** Moving all face-up cards off a face-down tableau card automatically reveals it.

### Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` / `D` | Draw from Stock |
| `Z` / `Ctrl+Z` | Undo last move |
| `H` | Show Hint |
| `A` | Auto Complete (when available) |
| `N` | Start New Game |
| `R` | Restart Current Deal |
| `P` | Pause / Resume |
| `M` | Mute / Unmute Sound |
| `?` | Open How to Play |
| `Esc` | Close Modal / Deselect Card |
