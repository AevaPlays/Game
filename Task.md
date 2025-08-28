# Web Game: Multiplayer DOM-Based (2–4 Players)

## Overview

Create a real-time, browser-based multiplayer game (no `<canvas>`) supporting 2–4 simultaneous players over the internet. Players control equal characters via keyboard, see each other live, and compete under a clear scoring system until a winner is declared.

## Scenario

An outdoor youth organization faces a rainy summer; campers (each with a computer and WiFi hotspot) need light digital entertainment. Browsers have the HTML `<canvas>` element disabled, so the game must use only DOM elements.

## Core Requirements

### Game Type

- Any interactive, competitive game (e.g. resource gathering, survival, arena)
- Not allowed: word/number puzzles (sudoku, word search)
- Must feature playable characters or equivalent active entities
- All characters mechanically equal (no unfair advantages)

### Multiplayer & Session

- 2–4 players; all act simultaneously (no turn-based flow)
- Real-time state visibility: every player sees all others at all times
- Each player uses their own browser on their own machine
- Lead player hosts/starts the session (server side)
- Game must be reachable via a public URL (not limited to LAN)

### Joining Flow

- Landing Join screen with:
  - Unique player name selection (typed or chosen)
  - Waiting room / lobby until host starts
- Host can start once ready

### Rendering & Performance

- DOM-only rendering (no `<canvas>`)
- Smooth animation using `requestAnimationFrame`
- Target: constant ≥60 FPS; no visible jank/stutter
- Minimize unnecessary DOM layers/layout thrash
- Use Performance tooling for profiling (FPS, function timing)

### Gameplay Control

- Responsive keyboard controls
- No input lag, ghosting issues, or long-press glitches

### In-Game Menu

Must allow all players to:

- Pause game
- Resume game
- Quit game

Broadcast a message to all players indicating who performed each action (pause, resume, quit, restart).

### Scoring & Win Condition

- Real-time, continuously updating scoreboard visible to all
- Define a clear win condition (e.g. highest score, last with lives)
- Show winner at game end

### Timer

- Display an in-game timer (count-up duration or count-down round timer)

### Sound Effects

- Add audio feedback (e.g. game start/end, actions, scoring, damage, etc.)

### Mandatory Messaging

- Global notifications for pause, resume, quit, restart, final results

### Technical Constraints

- No `<canvas>`
- Use DOM elements for visuals, interaction, and layout
- Maintain synchronized state across clients
- Handle up to 4 concurrent players smoothly

## Extra / Bonus Ideas (Optional)

- Power-ups, abilities, custom modes
- In-game chat
- Accessibility: remappable keys, colorblind palette, screen reader-friendly ARIA roles

## Quality Considerations

- Low latency state updates (consider interpolation/reconciliation)
- Efficient event handling (avoid per-frame layout trashing)
- Debounce or batch DOM writes
- Audio should not block main thread

## Summary Checklist

- [ ] 2–4 real-time players over internet
- [ ] Public join lobby with unique names & host start
- [ ] Equal characters; simultaneous action
- [ ] DOM-only rendering; 60 FPS target using rAF
- [ ] Keyboard controls (responsive)
- [ ] Global pause/resume/quit with attribution
- [ ] Real-time scoring + winner display
- [ ] Visible game timer
- [ ] Sound effects
- [ ] Messages broadcast for key events
- [ ] Optional bonuses (feature-flagged) not altering core behavior

## Accessibility & Extensibility (Recommended)

- Feature flags for experimental modes
- Graceful degradation if audio unsupported
- Semantic HTML + ARIA for assistive tech
- Customizable control mapping
