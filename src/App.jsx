import React, { useState, useEffect, useRef, useCallback } from 'react'
import 'scramble-display'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import './App.css'

const CubeFace = ({ scramble }) => {
  return (
    <div className="cube-face-container">
      <scramble-display
        scramble={scramble}
        visualization="2D"
        event="333"
        className="cube-face-display"
      />
    </div>
  )
}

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
  // Active section state
  const [activeSection, setActiveSection] = useState('timer')

  // Timer state
  const [time, setTime] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [startTime, setStartTime] = useState(null)
  const [hasCompletedSolve, setHasCompletedSolve] = useState(false)
  const animationFrameRef = useRef(null)

  // Inspection state
  const [isInspecting, setIsInspecting] = useState(false)
  const [inspectionTime, setInspectionTime] = useState(15)
  const [inspectionTimeUsed, setInspectionTimeUsed] = useState(0) // Track actual inspection time used
  const [inspectionDuration, setInspectionDuration] = useState(() => {
    // Load inspection duration from localStorage, default 15
    try {
      const stored = localStorage.getItem('cubetimer-inspection')
      return stored ? parseInt(stored, 10) : 15
    } catch (error) {
      return 15
    }
  })
  const inspectionIntervalRef = useRef(null)
  
  // Modal state
  const [selectedSolve, setSelectedSolve] = useState(null)

  // Scramble state
  const [currentScramble, setCurrentScramble] = useState(generateScramble())
  const [nextScramble, setNextScramble] = useState(generateScramble())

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
   * Inspection countdown logic
   */
  useEffect(() => {
    if (isInspecting) {
      inspectionIntervalRef.current = setInterval(() => {
        setInspectionTime((prev) => {
          if (prev <= 1) {
            // Inspection ended, start timer
            const inspectionUsed = inspectionDuration
            setInspectionTimeUsed(inspectionUsed)
            setIsInspecting(false)
            setCurrentScramble(nextScramble)
            setNextScramble(generateScramble())
            setStartTime(performance.now())
            setIsRunning(true)
            setTime(0)
            return inspectionDuration
          }
          return prev - 1
        })
      }, 1000)

      return () => {
        if (inspectionIntervalRef.current) {
          clearInterval(inspectionIntervalRef.current)
        }
      }
    } else {
      // Reset inspection time when not inspecting
      setInspectionTime(inspectionDuration)
    }
  }, [isInspecting, inspectionDuration, nextScramble])

  /**
   * Handle spacebar keydown for start/stop
   * Prevents default behavior to avoid scrolling
   */
  const handleKeyDown = useCallback((e) => {
    // Only handle spacebar, ignore if user is typing in an input
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault()

      if (isRunning) {
        // Stop timer - keep time displayed
        setIsRunning(false)
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current)
        }
      } else if (isInspecting) {
        // Stop inspection and start timer immediately
        const inspectionUsed = inspectionDuration - inspectionTime
        setInspectionTimeUsed(inspectionUsed)
        setIsInspecting(false)
        if (inspectionIntervalRef.current) {
          clearInterval(inspectionIntervalRef.current)
        }
        setCurrentScramble(nextScramble)
        setNextScramble(generateScramble())
        setStartTime(performance.now())
        setIsRunning(true)
        setTime(0)
      } else if (hasCompletedSolve) {
        // Reset timer after completed solve
        setTime(0)
        setHasCompletedSolve(false)
        setCurrentScramble(nextScramble)
        setNextScramble(generateScramble())
      } else {
        // Start inspection or timer directly if inspection is disabled
        if (inspectionDuration > 0) {
          setIsInspecting(true)
          setInspectionTime(inspectionDuration)
          setInspectionTimeUsed(0) // Reset inspection time used
        } else {
          // Skip inspection, start timer directly
          setInspectionTimeUsed(0)
          setCurrentScramble(nextScramble)
          setNextScramble(generateScramble())
          setStartTime(performance.now())
          setIsRunning(true)
          setTime(0)
        }
      }
    }
  }, [isRunning, isInspecting, hasCompletedSolve, nextScramble, inspectionDuration])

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
        inspectionTime: inspectionTimeUsed,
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

      // Generate next scramble for the next solve (but keep current time displayed)
      setNextScramble(generateScramble())
      // Mark that we've completed a solve - next space press will reset instead of start
      setHasCompletedSolve(true)
      setStartTime(null) // Clear startTime to mark that solve is complete
      setInspectionTimeUsed(0) // Reset inspection time for next solve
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
    if (isInspecting) return 'inspecting'
    if (time === 0 && !isRunning) return 'ready'
    if (isRunning) return 'running'
    return 'stopped'
  }

  // Handle inspection duration change
  const handleInspectionDurationChange = (newDuration) => {
    const duration = Math.max(0, Math.min(60, parseInt(newDuration, 10) || 0))
    setInspectionDuration(duration)
    try {
      localStorage.setItem('cubetimer-inspection', duration.toString())
    } catch (error) {
      console.error('Error saving inspection duration:', error)
    }
  }

  // Navigation items
  const navItems = [
    { id: 'timer', label: 'Timer' },
    { id: 'solves', label: 'Solves' },
    { id: 'analysis', label: 'Analysis' },
    { id: 'settings', label: 'Settings' },
  ]

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>CubeTimer</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => setActiveSection(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className={`main-content ${activeSection === 'timer' ? 'timer-active' : ''}`}>
        {activeSection === 'timer' && (
          <div className="timer-section">
            <div className="scramble">
              <div className="scramble-info">
                <div className="scramble-label">Scramble</div>
                <div className="scramble-text">{currentScramble}</div>
              </div>
              <div className="scramble-visual">
                <CubeFace scramble={currentScramble} />
              </div>
            </div>

            <div className="timer-container">
              <div className={`timer ${getTimerClass()}`}>
                {isInspecting ? inspectionTime : formatTime(time)}
              </div>
              <div className="instruction">
                {isInspecting
                  ? `Inspection: ${inspectionTime}s - Press SPACEBAR to start early`
                  : isRunning
                  ? 'Press SPACEBAR to stop'
                  : hasCompletedSolve
                  ? 'Press SPACEBAR to reset'
                  : time > 0
                  ? 'Ready for next solve'
                  : 'Press SPACEBAR to start inspection'}
              </div>
            </div>

            <div className="timer-bottom-section">
              <div className="stats-section">
                <h3 className="section-title">Statistics</h3>
                <div className="stats-container">
                  <div className="stat-card">
                    <div className="stat-label">Best</div>
                    <div className="stat-value best">
                      {stats.best !== null ? formatTime(stats.best) : '--'}
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Average</div>
                    <div className="stat-value">
                      {stats.average !== null ? formatTime(stats.average) : '--'}
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Worst</div>
                    <div className="stat-value worst">
                      {stats.worst !== null ? formatTime(stats.worst) : '--'}
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Total</div>
                    <div className="stat-value">{solves.length}</div>
                  </div>
                </div>
              </div>

              <div className="recent-solves-section">
                <h3 className="section-title">Recent Solves</h3>
                {solves.length === 0 ? (
                  <div className="recent-solves-empty">
                    No solves yet. Start timing!
                  </div>
                ) : (
                  <div className="recent-solves-list">
                    {solves.slice(0, 6).map((solve, index) => (
                      <div key={solve.timestamp} className="recent-solve-item">
                        <span className="recent-solve-index">#{index + 1}</span>
                        <span className={`recent-solve-time ${index === 0 ? 'latest' : ''}`}>
                          {formatTime(solve.time)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeSection === 'solves' && (
          <div className="solves-section">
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
              <div className="solves-grid-empty">
                <div className="no-solves">No solves yet. Start timing!</div>
              </div>
            ) : (
              <div className="solves-grid">
                {solves.map((solve, index) => (
                  <div
                    key={solve.timestamp}
                    className="solve-card"
                    onClick={() => setSelectedSolve(solve)}
                  >
                    <div className="solve-card-visual">
                      <CubeFace scramble={solve.scramble} />
                    </div>
                    <div className="solve-card-info">
                      <div className="solve-card-time">{formatTime(solve.time)}</div>
                      <div className="solve-card-date">
                        {new Date(solve.timestamp).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Solve Detail Modal */}
        {selectedSolve && (
          <div className="modal-overlay" onClick={() => setSelectedSolve(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={() => setSelectedSolve(null)}>
                ×
              </button>
              <h2 className="modal-title">Solve Details</h2>
              <div className="modal-details">
                <div className="modal-detail-item">
                  <span className="modal-label">Time:</span>
                  <span className="modal-value">{formatTime(selectedSolve.time)}</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-label">Scramble:</span>
                  <span className="modal-value scramble-text">{selectedSolve.scramble}</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-label">Inspection Time:</span>
                  <span className="modal-value">
                    {selectedSolve.inspectionTime !== undefined
                      ? `${selectedSolve.inspectionTime}s`
                      : 'N/A'}
                  </span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-label">Date:</span>
                  <span className="modal-value">
                    {new Date(selectedSolve.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'analysis' && (
          <div className="analysis-section">
            <h2>Analysis</h2>
            <div className="section-content">
              <div className="chart-container">
                <h3 className="section-title">Improvement Graph</h3>
                <div style={{ width: '100%', height: 300 }}>
                  <ResponsiveContainer>
                    <LineChart
                      data={
                        solves.length > 0
                          ? [...solves]
                              .reverse()
                              .map((s, i) => ({ name: i + 1, time: s.time }))
                          : []
                      }
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#3a3a3a" />
                      <XAxis dataKey="name" stroke="#808080" />
                      <YAxis stroke="#808080" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#2a2a2a',
                          border: '1px solid #3a3a3a',
                          color: '#fff',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="time"
                        stroke="#60a5fa"
                        strokeWidth={2}
                        dot={{ fill: '#60a5fa' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                {solves.length === 0 && (
                  <div className="no-data-graph">
                    Complete solves to see your progress
                  </div>
                )}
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
                <div className="stat-card">
                  <div className="stat-label">Total Solves</div>
                  <div className="stat-value">{solves.length}</div>
                </div>
              </div>
              {solves.length === 0 && (
                <div className="no-data">
                  No solves yet. Complete some solves to see analysis.
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'settings' && (
          <div className="settings-section">
            <h2>Settings</h2>
            <div className="section-content">
              <div className="settings-group">
                <h3>Data Management</h3>
                <button
                  className="clear-button"
                  onClick={handleClearSolves}
                  disabled={solves.length === 0}
                >
                  Clear All Solves
                </button>
              </div>
              <div className="settings-group">
                <h3>Timer Settings</h3>
                <div className="setting-item">
                  <label htmlFor="inspection-duration">
                    Inspection Time (seconds): {inspectionDuration}
                  </label>
                  <input
                    id="inspection-duration"
                    type="range"
                    min="0"
                    max="60"
                    value={inspectionDuration}
                    onChange={(e) => handleInspectionDurationChange(e.target.value)}
                  />
                  <div className="setting-description">
                    Set to 0 to disable inspection time
                  </div>
                </div>
              </div>
              <div className="settings-group">
                <h3>About</h3>
                <p>CubeTimer v1.0</p>
                <p>A basic speedcubing timer web app.</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App