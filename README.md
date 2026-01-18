# CubeTimer

A basic speedcubing timer web app built with React.

## Features

- **Timer**: Start/stop with spacebar, millisecond accuracy using `performance.now()`
- **Scramble Generator**: Random 3x3 scrambles with standard notation
- **Solve Storage**: Saves solves to browser localStorage
- **Statistics**: Best, worst, and average times
- **Solve History**: List of all solves with latest at top

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

## Usage

1. Press **SPACEBAR** to start the timer
2. Press **SPACEBAR** again to stop the timer
3. Your solve is automatically saved
4. View your statistics and solve history below

## Timer Logic

The timer uses `performance.now()` for high-precision timing and `requestAnimationFrame` for smooth visual updates. When you press spacebar to start, it captures the start time. On each animation frame, it calculates the elapsed time and updates the display. When stopped, it saves the solve with the scramble and timestamp.