import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Flame, X } from 'lucide-react'
import { renderer } from './draw'
import { type Race, type Lane, placeNames, gateCount } from './race'
import { cue } from './sound'
import './game.css'

interface Props {
  race: Race
  paused: boolean
  onPause: () => void
  finish: () => void
}

export function Game({ race, paused, onPause, finish }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const count = useRef(3)
  const pointer = useRef<number | null>(null)
  const [, refresh] = useState(0)

  useEffect(() => {
    if (paused) return
    const scene = renderer(canvas.current!)
    let last = performance.now()
    let frame = 0
    let lastHud = -100
    function update(now: number) {
      const dt = Math.max(0, (now - last) / 1000)
      last = now
      if (dt > 1) {
        onPause()
        return
      }
      if (count.current > 0) {
        const previous = Math.ceil(count.current)
        count.current = Math.max(0, count.current - dt)
        if (previous !== Math.ceil(count.current)) cue(count.current > 0 ? 'tick' : 'go')
      } else {
        const before = race.choices.length
        race.tick(dt)
        if (race.choices.length > before) cue(race.streak > 0 ? 'boost' : 'miss')
      }
      scene.draw(race)
      // Canvas runs at display refresh rate. The DOM clock only needs tenths.
      if (now - lastHud >= 45) {
        lastHud = now
        refresh((v) => v + 1)
      }
      if (race.done) finish()
      else frame = requestAnimationFrame(update)
    }
    function key(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      switch (e.key.toLowerCase()) {
        case 'arrowleft':
        case 'a':
          race.lane = 0
          break
        case 'arrowright':
        case 'd':
          race.lane = 1
          break
        case 'escape':
        case 'p':
          onPause()
          break
        default:
          return
      }
      e.preventDefault()
      refresh((v) => v + 1)
    }
    const hide = () => {
      if (document.hidden) onPause()
    }
    frame = requestAnimationFrame(update)
    window.addEventListener('resize', scene.resize)
    window.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', hide)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', scene.resize)
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [race, paused, onPause, finish])

  const q = race.gates[race.index]
  const starting = count.current > 0
  const hit = race.streak > 0
  function steer(lane: Lane) {
    race.lane = lane
    refresh((v) => v + 1)
  }
  return (
    <main
      className="play"
      aria-label="Shanghai Circuit"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return
        pointer.current = e.clientX
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerCancel={() => {
        pointer.current = null
      }}
      onPointerUp={(e) => {
        if (!e.isPrimary || pointer.current === null) return
        const dx = e.clientX - pointer.current
        steer((Math.abs(dx) > 24 ? dx > 0 : e.clientX > window.innerWidth / 2) ? 1 : 0)
        pointer.current = null
      }}
    >
      <canvas ref={canvas} />
      <div className="hud">
        <div>
          <span>Pos</span>
          <b>{placeNames[race.position]}</b>
        </div>
        <div>
          <span>Gate</span>
          <b>
            {race.index + 1}/{gateCount}
          </b>
        </div>
        <div>
          <span>Streak</span>
          <b>
            <Flame />
            {race.streak}
          </b>
        </div>
        <div>
          <span>Time</span>
          <b>{race.elapsed.toFixed(1)}s</b>
        </div>
      </div>
      {starting ? (
        <div className="countdown">
          <p className="eyebrow">Shanghai Circuit</p>
          <strong>{Math.ceil(count.current)}</strong>
          <p>Steer into the correct lane</p>
          {race.ghost && <small className="ghost-label">Cyan car · Friend’s replay</small>}
        </div>
      ) : (
        <>
          <section className="question" aria-live="polite">
            <div className="eyebrow">{q.category}</div>
            <h1>{q.prompt}</h1>
            <div className="timer">
              <div style={{ transform: `scaleX(${Math.max(0, 1 - race.progress)})` }} />
            </div>
          </section>
          {race.answered ? (
            <div className={`feedback ${hit ? 'hit' : 'wrong'}`} role="status">
              <b>
                {hit ? (
                  <>
                    <Check />
                    Boost ×{race.multiplier.toFixed(1)}
                  </>
                ) : (
                  <>
                    <X />
                    Slowdown
                  </>
                )}
              </b>
              <span>Answer · {q.answers[q.correct]}</span>
            </div>
          ) : (
            <div className="answers" style={{ top: `${39 + race.progress * 10}%` }}>
              {q.answers.map((answer, i) => (
                <button
                  key={i}
                  aria-pressed={race.lane === i}
                  onClick={(e) => {
                    if (e.detail === 0) steer(i as Lane)
                  }}
                >
                  {i === 0 && <ArrowLeft />}
                  {answer}
                  {i === 1 && <ArrowRight />}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <div className="steer">
        <kbd>←</kbd> Steer <kbd>→</kbd>
      </div>
      <div className="speed">
        {Math.round(race.speed * Math.min(1, 3 - count.current) * 186)}
        <small>km/h</small>
      </div>
    </main>
  )
}
