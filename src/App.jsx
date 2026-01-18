import React, { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'

// Scramble generator helper functions
const FACES = ['R', 'L', 'U', 'D', 'F', 'B']
const MODIFIERS = ['', "'", '2']

/**
 * Generates a random 3x3 scramble
 * Ensures no same face appears twice in a row
 * @returns {string} Scramble string
 */
const generateScramble = () => {
  const moves = []
  const scrambleLength = 25 // Standard scramble length

  for (let i = 0; i < scrambleLength; i++) {
    let face
    let attempts = 0

    // Avoid same face twice in a row
    do {
      face = FACES[Math.floor(Math.random() * FACES.length)]
      attempts++
      // Prevent infinite loop (shouldn't happen, but safety check)
      if (attempts > 20) break
    } while (i > 0 && moves[i - 1].startsWith(face))

    const modifier = MODIFIERS[Math.floor(Math.random() * MODIFIERS.length)]
    moves.push(face + modifier)
  }

  return moves.join(' ')
}

/**
 * Calculates statistics from solves array
 * @param {Array} solves - Array of solve objects
 * @returns {Object} Statistics object
 */
const calculateStats = (solves) => {
  if (solves.length === 0) {
    return {
      best: null,
      worst: null,
      average: null,
    }
  }

  const times = solves.map((solve) => solve.time)
  const best = Math.min(...times)
  const worst = Math.max(...times)
  const average = times.reduce((sum, time) => sum + time, 0) / times.length

  return {
    best,
    worst,
    average,
  }
}

/**
 * Formats time in seconds to display format (e.g., 12.34)
 * @param {number} timeInSeconds - Time in seconds
 * @returns {string} Formatted time string
 */
const formatTime = (timeInSeconds) => {
  if (timeInSeconds === null || timeInSeconds === undefined) {
    return '0.00'
  }
  return timeInSeconds.toFixed(2)
}

function App() {
  // Timer state
  const [time, setTime] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [startTime, setStartTime] = useState(null)
  const animationFrameRef = useRef(null)

  // Scramble state
  const [currentScramble, setCurrentScramble] = useState(generateScramble())

  // Solves state
  const [solves, setSolves] = useState(() => {
    // Load solves from localStorage on mount
    try {
      const stored = localStorage.getItem('cubetimer-solves')
      return stored ? JSON.parse(stored) : []
    } catch (error) {
      console.error('Error loading solves from localStorage:', error)
      return []
    }
  })

  // Statistics
  const stats = calculateStats(solves)

  /**
   * Timer logic using requestAnimationFrame for smooth updates
   * Uses performance.now() for accurate timing
   */
  useEffect(() => {
    if (isRunning && startTime !== null) {
      const updateTimer = () => {
        const elapsed = (performance.now() - startTime) / 1000 // Convert to seconds
        setTime(elapsed)
        animationFrameRef.current = requestAnimationFrame(updateTimer)
      }
      animationFrameRef.current = requestAnimationFrame(updateTimer)

      return () => {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current)
        }
      }
    }
  }, [isRunning, startTime])

  /**
   * Handle spacebar keydown for start/stop
   * Prevents default behavior to avoid scrolling
   */
  const handleKeyDown = useCallback((e) => {
    // Only handle spacebar, ignore if user is typing in an input
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault()

      if (!isRunning) {
        // Start timer
        setStartTime(performance.now())
        setIsRunning(true)
        setTime(0)
      } else {
        // Stop timer
        setIsRunning(false)
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current)
        }
      }
    }
  }, [isRunning])

  /**
   * Set up spacebar listener
   */
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown])

  /**
   * Save solve when timer stops
   */
  useEffect(() => {
    if (!isRunning && time > 0 && startTime !== null) {
      // Timer was stopped after starting (not just initialized)
      const solve = {
        time: time,
        scramble: currentScramble,
        timestamp: Date.now(),
      }

      const newSolves = [solve, ...solves]
      setSolves(newSolves)

      // Save to localStorage
      try {
        localStorage.setItem('cubetimer-solves', JSON.stringify(newSolves))
      } catch (error) {
        console.error('Error saving solve to localStorage:', error)
      }

      // Reset timer and generate new scramble
      setTime(0)
      setStartTime(null)
      setCurrentScramble(generateScramble())
    }
    // Only run when timer stops, not on every time update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning])

  /**
   * Clear all solves with confirmation
   */
  const handleClearSolves = () => {
    const confirmed = window.confirm(
      'Are you sure you want to clear all solves? This cannot be undone.'
    )

    if (confirmed) {
      setSolves([])
      try {
        localStorage.removeItem('cubetimer-solves')
      } catch (error) {
        console.error('Error clearing solves from localStorage:', error)
      }
    }
  }

  // Determine timer state class for styling
  const getTimerClass = () => {
    if (time === 0 && !isRunning) return 'ready'
    if (isRunning) return 'running'
    return 'stopped'
  }

  return (
    <div className="app">
      <div className="header">
        <h1>CubeTimer</h1>
      </div>

      <div className="scramble">
        <div className="scramble-label">Scramble</div>
        <div>{currentScramble}</div>
      </div>

      <div className="timer-container">
        <div className={`timer ${getTimerClass()}`}>{formatTime(time)}</div>
        <div className="instruction">
          {isRunning
            ? 'Press SPACEBAR to stop'
            : time > 0
            ? 'Ready for next solve'
            : 'Press SPACEBAR to start'}
        </div>
      </div>

      <div className="stats-container">
        <div className="stat-card">
          <div className="stat-label">Best</div>
          <div className="stat-value best">
            {stats.best !== null ? formatTime(stats.best) : '--'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Worst</div>
          <div className="stat-value worst">
            {stats.worst !== null ? formatTime(stats.worst) : '--'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average</div>
          <div className="stat-value">
            {stats.average !== null ? formatTime(stats.average) : '--'}
          </div>
        </div>
      </div>

      <div className="solves-container">
        <div className="solves-header">
          <h2 className="solves-title">Solves ({solves.length})</h2>
          <button
            className="clear-button"
            onClick={handleClearSolves}
            disabled={solves.length === 0}
          >
            Clear All
          </button>
        </div>

        {solves.length === 0 ? (
          <div className="solves-list">
            <div className="no-solves">No solves yet. Start timing!</div>
          </div>
        ) : (
          <div className="solves-list">
            {solves.map((solve, index) => (
              <div key={solve.timestamp} className="solve-item">
                <div className="solve-index">#{solves.length - index}</div>
                <div className="solve-time">{formatTime(solve.time)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default App