import { useState, useRef, useEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronsRight,
  CircleHelp,
  Copy,
  Flag,
  Flame,
  Gamepad2,
  House,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import '@fontsource/orbitron/latin-900.css'
import './style.css'
import { ScoreCard } from './ScoreCard'
import { Logo } from './Logo'
import {
  Race,
  readChallenge,
  challengeUrl,
  freshSeed,
  filters,
  placeNames,
  type Filter,
  type Challenge,
} from './race'
import { setAudio } from './sound'
import { Game } from './Game'
import snapshot from './data/metrics.json'

const note = <footer>Unofficial community project. Educational only. Not financial advice.</footer>

// The first page load happens before the service worker takes control.
// Tell it which image was actually displayed, so offline support stays light.
function cacheArtwork(event: React.SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget
  image.dataset.layout = image.naturalWidth > image.naturalHeight ? 'wide' : 'tall'
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const path = new URL(image.currentSrc).pathname
  void navigator.serviceWorker.ready.then(({ active }) => active?.postMessage({ artwork: path }))
}

function Grid() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="grid-scene">
        <picture>
          <source media="(orientation: portrait)" srcSet="/portrait.webp" />
          <img alt="" src="/grid.webp" fetchPriority="high" onLoad={cacheArtwork} />
        </picture>
        <img alt="" className="billboard left-sign" src="/mark.svg" />
        <img alt="" className="billboard right-sign" src="/mark.svg" />
        <img alt="" className="badge" src="/mark.svg" />
      </div>
    </div>
  )
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={onClose}
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <section>
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  )
}

function Instructions() {
  return (
    <div className="instructions">
      <p>
        <Gamepad2 />
        <span>
          <b>Steer to answer</b>Tap the left or right half of the screen, swipe, or use the arrow keys or A
          and D. You can switch lanes until you cross the gate.
        </span>
      </p>
      <p>
        <Flame />
        <span>
          <b>Build a streak</b>Correct answers boost your speed. Chain them for a bigger boost, up to 2×. A
          miss slows you down and resets your streak.
        </span>
      </p>
      <p>
        <Flag />
        <span>
          <b>Finish first</b>Beat three rivals over eight gates on the Shanghai circuit. Pause anytime with
          the pause button or Esc.
        </span>
      </p>
    </div>
  )
}

function CategoryButton({ filter, open }: { filter: Filter; open: () => void }) {
  return (
    <button
      className="secondary category-button"
      aria-label={`Filter by Category, ${filter}`}
      onClick={open}
    >
      <Layers size={21} />
      <span>{filter}</span>
      <ChevronDown size={19} />
    </button>
  )
}

interface PanelProps {
  filter: Filter
  start: () => void
  choose: () => void
  challenge?: Challenge
}
function Home({ filter, start, choose, challenge }: PanelProps) {
  return (
    <main className="home">
      <Grid />
      <div className="intro">
        <Logo />
        {challenge ? (
          <p className="challenge">
            {challenge.moves ? (
              <>
                <span className="ghost-label">Ghost race · </span>Beat <bdi>{challenge.challenger}</bdi>’s
                run
                <strong>
                  {' '}
                  · {challenge.score}/8 in {challenge.time}s
                </strong>
              </>
            ) : (
              <>
                Challenge from <bdi>{challenge.challenger}</bdi>
              </>
            )}
          </p>
        ) : (
          <p>Test your BNB Chain knowledge at full speed.</p>
        )}
        <div className="facts">
          <span>
            <Timer />
            ~60 SEC
          </span>
          <i />
          <span>
            <Flag />8 GATES
          </span>
          <i />
          <span>
            <Users />3 RIVALS
          </span>
        </div>
      </div>
      <div className="launch">
        <CategoryButton filter={filter} open={choose} />
        <button className="primary" onClick={start}>
          Start Race <ChevronsRight strokeWidth={3.5} />
        </button>
      </div>
      {note}
    </main>
  )
}

function Share({ race }: { race: Race }) {
  const [name, setName] = useState('')
  const [state, setState] = useState<'ready' | 'copied' | 'manual'>('ready')
  const link = challengeUrl(location.href, race, name)
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setState('copied')
    } catch {
      setState('manual')
    }
  }
  return (
    <div className="share">
      <p>
        A friend can race your ghost on the same eight questions. Your name and replay are public in the
        link.
      </p>
      <label>
        Display name (optional)
        <input
          placeholder="Your name"
          maxLength={22}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setState('ready')
          }}
        />
      </label>
      <button className="primary w-full" onClick={copy}>
        {state === 'copied' ? (
          <>
            <Check />
            Link copied
          </>
        ) : (
          <>
            <Copy />
            Copy link
          </>
        )}
      </button>
      {state === 'manual' && (
        <label>
          Copy this link manually
          <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
        </label>
      )}
    </div>
  )
}

function Metrics() {
  const data = snapshot as null | {
    updatedAt: string
    tvl: number
    dexVolume24h: number
    stablecoins: number
  }
  if (!data) return null
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
  })
  return (
    <section className="metrics">
      <h3>BSC snapshot</h3>
      <p>
        TVL {dollars.format(data.tvl)} · 24h DEX volume {dollars.format(data.dexVolume24h)} · Stablecoin
        supply {dollars.format(data.stablecoins)}
      </p>
      <small>DeFiLlama · Retrieved {data.updatedAt.slice(0, 10)} UTC</small>
    </section>
  )
}

function Results({ race, filter, start, choose, challenge }: PanelProps & { race: Race }) {
  const [sharing, setSharing] = useState(false)
  const time = race.elapsed.toFixed(2)
  const place = placeNames[race.position]
  const post = new URLSearchParams({
    text: `I finished ${place} in BNB Dash with ${race.score}/8 correct in ${time}s. Try the same questions.`,
    url: challengeUrl(location.href, race, ''),
  })
  return (
    <main className="results">
      <div className="summary">
        <div className="eyebrow">
          <Trophy size={18} /> Shanghai Circuit
        </div>
        <h1>Race complete</h1>
        {challenge?.moves && (
          <p>
            {Number(time) < challenge.time
              ? 'You beat'
              : Number(time) === challenge.time
                ? 'You tied'
                : 'You finished behind'}{' '}
            <bdi>{challenge.challenger}</bdi> ({challenge.time}s)
          </p>
        )}
        <div className="stats">
          {[
            [place, 'Finish'],
            [time + 's', 'Time'],
            [race.score + '/8', 'Accuracy'],
            [race.best, 'Best streak'],
          ].map(([n, label]) => (
            <div key={label}>
              <b>{n}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div className="result-actions">
          <CategoryButton filter={filter} open={choose} />
          <button className="primary" onClick={start}>
            <RotateCcw size={18} />
            Race Again
          </button>
          <button className="secondary" onClick={() => setSharing(true)}>
            <Users size={18} />
            Challenge a Friend
          </button>
          <a
            className="secondary"
            target="_blank"
            rel="noopener noreferrer"
            href={`https://x.com/intent/tweet?${post}`}
          >
            Share on X
          </a>
        </div>
        <ScoreCard race={race} />
      </div>
      <section className="learn">
        <h2>What You Learned</h2>
        {race.gates.map((q, i) => {
          const right = q.correct === race.choices[i]
          return (
            <details key={q.id}>
              <summary>
                {right ? (
                  <Check className="good" aria-label="Correct" />
                ) : (
                  <X className="miss" aria-label="Incorrect" />
                )}
                <span>
                  {i + 1}. {q.prompt}
                </span>
                <ChevronDown size={18} />
              </summary>
              <div>
                <strong>{q.answers[q.correct]}</strong>
                {!right && <span className="your-answer">You chose {q.answers[race.choices[i]]}</span>}
                <p>{q.explanation}</p>
                <small>
                  {q.url ? (
                    <a href={q.url} target="_blank" rel="noopener noreferrer">
                      {q.source}
                    </a>
                  ) : (
                    q.source
                  )}{' '}
                  · {q.date}
                </small>
              </div>
            </details>
          )
        })}
        <Metrics />
      </section>
      {note}
      {sharing && (
        <Modal title="Challenge a Friend" onClose={() => setSharing(false)}>
          <Share race={race} />
        </Modal>
      )}
    </main>
  )
}

function App() {
  const [challenge, setChallenge] = useState(() => readChallenge(location.search))
  const [filter, setFilter] = useState<Filter>(challenge?.filter ?? 'All Mix')
  const [race, setRace] = useState<Race>()
  const [screen, show] = useState<'home' | 'race' | 'results'>('home')
  const [modal, setModal] = useState<'help' | 'category' | 'pause'>()
  const [muted, mute] = useState(false)
  function clearChallenge() {
    setChallenge(undefined)
    if (location.search) history.replaceState(null, '', location.pathname)
  }
  function home() {
    setModal(undefined)
    clearChallenge()
    show('home')
  }
  function start() {
    setAudio(!muted)
    if (screen === 'results') clearChallenge()
    const run = screen === 'home' ? challenge : undefined
    const next = new Race(run?.seed ?? freshSeed(), filter)
    if (run?.moves) next.ghost = new Race(next.seed, filter, run.moves)
    setRace(next)
    show('race')
    window.scrollTo(0, 0)
  }
  const pause = () => setModal('pause')
  const close = () => setModal(undefined)
  const props = { filter, start, choose: () => setModal('category'), challenge }
  return (
    <>
      <header className={screen}>
        {screen !== 'race' && <img src="/bnb-chain.svg" alt="BNB Chain" />}
        <div className="flex gap-2.5 items-center">
          {screen === 'home' && (
            <button className="help" onClick={() => setModal('help')}>
              <CircleHelp />
              How to play
            </button>
          )}
          {screen === 'results' && (
            <button className="icon" onClick={home} aria-label="Home">
              <House />
            </button>
          )}
          <button
            className="icon"
            aria-label={muted ? 'Unmute' : 'Mute'}
            onClick={() => {
              mute(!muted)
              setAudio(muted)
            }}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          {screen === 'race' && (
            <button
              className="icon"
              aria-label="Pause"
              onClick={pause}
              onTouchEnd={(event) => {
                // Some mobile browsers suppress the click immediately after a swipe.
                event.preventDefault()
                pause()
              }}
            >
              <Pause />
            </button>
          )}
        </div>
      </header>
      {screen === 'home' && <Home {...props} />}
      {screen === 'race' && race && (
        <Game race={race} paused={modal === 'pause'} onPause={pause} finish={() => show('results')} />
      )}
      {screen === 'results' && race && <Results {...props} race={race} />}
      {modal === 'help' && (
        <Modal title="How to play" onClose={close}>
          <Instructions />
          <button className="primary w-full" onClick={close}>
            Got it <Check />
          </button>
        </Modal>
      )}
      {modal === 'category' && (
        <Modal title="Filter by Category" onClose={close}>
          <div className="flex flex-col gap-2">
            {filters.map((f) => (
              <button
                className={`choice ${filter === f ? 'selected' : ''}`}
                key={f}
                onClick={() => {
                  if (screen === 'home' && filter !== f) clearChallenge()
                  setFilter(f)
                  close()
                }}
              >
                {f}
                {filter === f && <Check size={19} />}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {modal === 'pause' && (
        <Modal title="Race paused" onClose={close}>
          <div className="pause-guide flex items-center gap-3">
            <ArrowLeft />
            <ArrowRight /> Steer with arrows, A/D, taps or swipes.
          </div>
          <button className="primary w-full mb-3" onClick={close}>
            <Play />
            Resume
          </button>
          <button className="secondary w-full" onClick={home}>
            Exit race
          </button>
        </Modal>
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Storage may be disabled in private browsing. The app still runs online.
  window.addEventListener('load', () => {
    // Let the initial render finish its font requests before caching the shell.
    void document.fonts.ready.then(() => navigator.serviceWorker.register('/sw.js')).catch(() => {})
  })
}
