import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Flame, Flag, Ghost, X } from 'lucide-react'
import { renderer } from './draw'
import { type Race, type Lane, placeNames, gateCount, penalty, nearWindow, finalLapStart } from './race'
import { cue } from './sound'
import './game.css'

interface Props {
  race: Race
  tutorial: boolean
  paused: boolean
  onPause: () => void
  finish: () => void
}

export function Game({ race, tutorial, paused, onPause, finish }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pass = useRef({ at: -Infinity, places: 0 })
  const count = useRef(tutorial ? 3 : 0)
  const pointer = useRef<number | null>(null)
  const [, refresh] = useState(0)
  const pause = useEffectEvent(onPause)
  const complete = useEffectEvent(finish)

  function steer(lane: Lane) {
    if (race.lane === lane) return
    race.lane = lane
    cue('steer')
    refresh((v) => v + 1)
  }

  useEffect(() => {
    if (paused) return
    const scene = renderer(canvas.current!)
    let last = performance.now()
    let frame = 0
    let lastHud = -100
    let position = race.position
    function update(now: number) {
      const dt = Math.max(0, (now - last) / 1000)
      last = now
      if (dt > 1) {
        pause()
        return
      }
      if (count.current > 0) {
        race.easeSteering(dt)
        const previous = Math.ceil(count.current)
        count.current = Math.max(0, count.current - dt)
        if (previous !== Math.ceil(count.current)) cue(count.current > 0 ? 'tick' : 'go')
      } else {
        const before = race.choices.length
        const windowOpen = race.closeWindow
        const index = race.index
        race.tick(dt)
        const nextPosition = race.position
        if (nextPosition < position) {
          pass.current = { at: race.elapsed, places: position - nextPosition }
          lastHud = -100
        }
        position = nextPosition
        if (race.index !== index) {
          if (race.index === finalLapStart) cue('final')
          lastHud = -100
        }
        if (race.choices.length > before) {
          cue(race.nearMiss ? 'near' : race.streak > 0 ? 'boost' : 'miss', race.streak)
          lastHud = -100
        } else if (!windowOpen && race.closeWindow) {
          cue('window')
          lastHud = -100
        }
      }
      scene.draw(race, dt)
      // Canvas runs at display refresh rate. The DOM clock only needs tenths.
      if (now - lastHud >= 45) {
        lastHud = now
        refresh((v) => v + 1)
      }
      if (race.done) {
        cue('finish')
        complete()
      } else frame = requestAnimationFrame(update)
    }
    function key(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      switch (e.key.toLowerCase()) {
        case 'arrowleft':
        case 'a':
          if (!e.repeat) steer(0)
          break
        case 'arrowright':
        case 'd':
          if (!e.repeat) steer(1)
          break
        case 'escape':
        case 'p':
          pause()
          break
        default:
          return
      }
      e.preventDefault()
    }
    const hide = () => {
      if (document.hidden) pause()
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
  }, [race, paused])

  const q = race.gates[race.index]
  const hit = race.streak > 0
  const custom = q.category === 'Player question'
  const gap = race.ghostGap
  const finalCue = race.index === finalLapStart && race.progress * race.readingTime < 1.6
  const overtaking = race.elapsed - pass.current.at < 1.05
  return (
    <main
      className="play"
      aria-label="Shanghai Circuit"
      onPointerDown={(e) => {
        if (paused || !e.isPrimary || e.button !== 0) return
        pointer.current = e.clientX
        e.currentTarget.setPointerCapture(e.pointerId)
        steer(e.clientX >= window.innerWidth / 2 ? 1 : 0)
      }}
      onPointerMove={(e) => {
        if (paused || !e.isPrimary || pointer.current === null) return
        const dx = e.clientX - pointer.current
        if (Math.abs(dx) < 18) return
        steer(dx > 0 ? 1 : 0)
        pointer.current = e.clientX
      }}
      onLostPointerCapture={() => {
        pointer.current = null
      }}
    >
      <canvas ref={canvas} />
      <div className="hud">
        <div>
          <span>Place</span>
          <b>{placeNames[race.position]}</b>
        </div>
        <div>
          <span>Gate</span>
          <b>
            {race.index + 1}/{gateCount}
          </b>
        </div>
        <div>
          <span>Score</span>
          <b>{race.points}</b>
        </div>
        <div className="clock">
          <span>Time</span>
          <b>{race.elapsed.toFixed(1)}s</b>
        </div>
      </div>
      {gap !== undefined && (
        <div className="ghost-gap">
          <Ghost size={15} />
          <b>
            {Math.abs(gap) < 0.05
              ? 'Even with'
              : `${Math.abs(gap).toFixed(1)}s ${gap > 0 ? 'ahead of' : 'behind'}`}
          </b>{' '}
          ghost
        </div>
      )}
      <div className="track-alerts" role="status">
        {finalCue && (
          <strong className="final-lap">
            <Flag size={16} fill="currentColor" /> Final lap
          </strong>
        )}
        {overtaking && (
          <strong className="pass" key={pass.current.at}>
            +{pass.current.places} {pass.current.places === 1 ? 'place' : 'places'}
          </strong>
        )}
      </div>
      {count.current > 0 ? (
        <div className="countdown">
          <p className="eyebrow">Steer to the correct answer</p>
          <strong>{Math.ceil(count.current)}</strong>
          <p>← Tap either side or use arrows →</p>
          {race.ghost && <small className="ghost-label">Cyan car · Friend’s replay</small>}
        </div>
      ) : (
        <>
          <section className="question" aria-live="polite">
            <div className={custom ? 'player-label' : 'eyebrow'}>{custom ? q.source : q.category}</div>
            <h1>{q.prompt}</h1>
            <div className={`timer ${race.closeWindow ? 'close' : ''}`}>
              <div style={{ transform: `scaleX(${Math.max(0, 1 - race.progress)})` }} />
              {race.index >= 2 && !race.answered && (
                <i style={{ width: (nearWindow / race.readingTime) * 100 + '%' }} />
              )}
            </div>
            {race.index >= 2 && !race.answered && (
              <div className="precision">Late switch on blue · +50</div>
            )}
          </section>
          {race.answered ? (
            <div className={`feedback ${hit ? 'hit' : 'wrong'}`} role="status">
              <b>
                {hit ? (
                  <>
                    <Check />
                    {race.nearMiss ? 'Near miss' : 'Boost'} +{race.lastPoints}
                  </>
                ) : (
                  <>
                    <X />
                    Slowdown +{penalty.toFixed(2)}s
                  </>
                )}
              </b>
              <span>
                {race.nearMiss && !race.legacy
                  ? '+50 bonus and extra speed'
                  : `Answer · ${q.answers[q.correct]}`}
              </span>
            </div>
          ) : (
            <div className="answers">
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
      {race.streak > 0 ? (
        <div className="combo">
          <Flame size={18} /> {race.streak} streak <b>×{race.multiplier.toFixed(1)}</b>
        </div>
      ) : (
        <div className="steer">
          <kbd>←</kbd> Steer <kbd>→</kbd>
        </div>
      )}
      <div className="speed">
        {Math.round(race.velocity * 158)}
        <small>km/h</small>
      </div>
    </main>
  )
}
