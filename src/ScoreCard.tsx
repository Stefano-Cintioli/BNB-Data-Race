import { useEffect, useRef, useState } from 'react'
import { Copy, Download, Share2 } from 'lucide-react'
import { encode } from 'uqr'
import { wideArtwork } from './artwork'
import { outline } from './circuit'
import { playerLabel } from './custom'
import { Logo } from './Logo'
import { type Race, placeNames, challengeUrl } from './race'
import './score-card.css'

async function image(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

const label = '700 23px "Space Grotesk Variable", sans-serif'
const digits = '900 40px Orbitron, sans-serif'

function drawChallenge(ctx: CanvasRenderingContext2D, url: string, race: Race) {
  const rail = ctx.createLinearGradient(710, 0, 1200, 675)
  rail.addColorStop(0, '#21264a')
  rail.addColorStop(0.6, '#10132a')
  rail.addColorStop(1, '#161738')
  ctx.fillStyle = rail
  ctx.fillRect(710, 0, 490, 675)
  ctx.fillStyle = '#ffcc18'
  ctx.fillRect(706, 0, 4, 675)
  ctx.font = '900 32px Orbitron, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('SCAN TO RACE', 955, 55)
  ctx.font = label
  ctx.fillStyle = '#f7f8ff'
  const course = race.custom ? 'CUSTOM CHALLENGE' : race.filter.toUpperCase()
  ctx.fillText(race.daily ? `DAILY · ${race.daily}` : course, 955, 90, 440)

  // Keep a four-module quiet zone and integer pixels, even for custom races.
  const qr = encode(url, { border: 4, ecc: url.length > 1200 ? 'L' : 'M' })
  const cell = Math.floor(452 / qr.size)
  const side = cell * qr.size
  const left = Math.round(955 - side / 2)
  const top = Math.round(338 - side / 2)
  ctx.fillStyle = '#fff'
  ctx.fillRect(left, top, side, side)
  ctx.fillStyle = '#090b1b'
  qr.data.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) ctx.fillRect(left + x * cell, top + y * cell, cell, cell)
    })
  })

  const { host, pathname } = new URL(url)
  ctx.fillStyle = '#ffcc18'
  ctx.fillText(race.custom ? 'QUESTIONS IN QR CODE' : 'SEED LINK', 955, 595)
  ctx.fillStyle = '#f7f8ff'
  if (race.custom) {
    ctx.fillText(playerLabel, 955, 625, 448)
    ctx.fillStyle = '#c0c4db'
    ctx.fillText(host + pathname, 955, 655, 440)
    return
  }
  const courseLink = race.daily
    ? '&daily=' + race.daily
    : race.filter !== 'All Mix'
      ? '&category=' + encodeURIComponent(race.filter)
      : ''
  const display = `${host}${pathname}?seed=${race.seed}`
  ctx.fillText(display, 955, courseLink ? 626 : 640, 440)
  if (courseLink) ctx.fillText(courseLink, 955, 655, 440)
}

async function renderCard(race: Race, logo: SVGSVGElement, url: string) {
  // Reuse the actual start-screen lettering, including the chrome and gold fills.
  const svg = logo.cloneNode(true) as SVGSVGElement
  svg.setAttribute('width', '1010')
  svg.setAttribute('height', '130')
  const xml = new XMLSerializer().serializeToString(svg)
  const [road, mark, brand, title] = await Promise.all([
    image('/grid.webp'),
    image('/mark.svg'),
    image('/bnb-chain.svg'),
    image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml)),
    Promise.allSettled([document.fonts.load(label), document.fonts.load(digits)]),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 675
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#070815'
  ctx.fillRect(0, 0, 1200, 675)
  ctx.drawImage(wideArtwork(road), -177, -17, 1060, 596)
  ctx.drawImage(mark, 347, 350, 14, 16)

  const shade = ctx.createLinearGradient(0, 0, 0, 675)
  shade.addColorStop(0, '#03051fbf')
  shade.addColorStop(0.26, 'transparent')
  shade.addColorStop(0.57, 'transparent')
  shade.addColorStop(0.72, '#070815')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 1200, 675)
  ctx.drawImage(brand, 34, 35, 184, 32)
  ctx.drawImage(title, 30, 90, 646, 83)
  ctx.font = label
  ctx.fillStyle = '#f7f8ff'
  ctx.textAlign = 'right'
  ctx.fillText('SHANGHAI CIRCUIT', 670, 59)
  ctx.save()
  ctx.translate(388, 22)
  ctx.scale(0.058, 0.058)
  ctx.strokeStyle = '#ffcd24'
  ctx.lineWidth = 65
  ctx.lineJoin = 'round'
  ctx.stroke(outline)
  ctx.restore()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffcd24'
  ctx.font = '900 78px Orbitron, sans-serif'
  ctx.fillText(`${race.points.toLocaleString('en-US')} PTS`, 353, 529, 642)
  ctx.fillStyle = '#3a4058'
  ctx.fillRect(32, 555, 642, 2)
  const stats = [
    ['RANK', placeNames[race.position]],
    ['TIME', race.elapsed.toFixed(2) + 's'],
    ['ACCURACY', race.score + '/' + race.gates.length],
    ['BEST STREAK', String(race.best)],
  ]
  stats.forEach(([key, value], i) => {
    const x = [88, 258, 437, 603][i]
    ctx.font = digits
    ctx.fillStyle = '#f2f5ff'
    ctx.fillText(value, x, 609)
    ctx.font = label
    ctx.fillStyle = '#c0c4db'
    ctx.fillText(key, x, 644)
  })
  drawChallenge(ctx, url, race)
  return new Promise<File>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], 'bnb-dash.png', { type: 'image/png' }))
      else reject(new Error('PNG encoding failed'))
    }, 'image/png')
  })
}

export function ScoreCard({
  race,
  url = challengeUrl(location.href, race, ''),
}: {
  race: Race
  url?: string
}) {
  const logo = useRef<HTMLDivElement>(null)
  const [card, setCard] = useState<{ file: File; preview: string }>()
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    let preview: string | undefined
    setMessage('')
    setCard(undefined)
    renderCard(race, logo.current!.querySelector('svg')!, url)
      .then((file) => {
        if (!active) return
        preview = URL.createObjectURL(file)
        setCard({ file, preview })
      })
      .catch(() => {
        if (active) setMessage('Score image unavailable. You can still share your challenge link.')
      })
    return () => {
      active = false
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [race, url])

  async function copy(file: File) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })])
      setMessage('Image copied. Paste it into your X post.')
    } catch {
      setMessage('Copy unavailable. Download the image or press and hold it to save.')
    }
  }

  async function share(file: File) {
    try {
      await navigator.share({ files: [file] })
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setMessage('Sharing unavailable. Download the image or press and hold it to save.')
    }
  }

  return (
    <section className="score-card" aria-label="Score image">
      <div hidden ref={logo}>
        <Logo />
      </div>
      {card && (
        <>
          <img
            width="1200"
            height="675"
            src={card.preview}
            alt={`BNB Dash · Shanghai Circuit${race.daily ? ' · ' + race.daily : ''}, ${race.points} points, ${placeNames[race.position]} place, ${race.score}/${race.gates.length} correct in ${race.elapsed.toFixed(2)}s, best streak ${race.best}. ${race.custom ? playerLabel + '. ' : ''}Scan the QR code for the full challenge.`}
          />
          <div className="score-actions">
            <a className="secondary" href={card.preview} download={card.file.name}>
              <Download size={17} /> Download image
            </a>
            <button className="secondary" onClick={() => copy(card.file)}>
              <Copy size={17} /> Copy image
            </button>
            {navigator.canShare?.({ files: [card.file] }) && (
              <button className="secondary" onClick={() => share(card.file)}>
                <Share2 size={17} /> Share image
              </button>
            )}
          </div>
        </>
      )}
      <p role="status">
        {message ||
          (card
            ? 'Attach or paste your score image when composing your post on X.'
            : 'Creating score image…')}
        {card && !message && <span> Press and hold the image to save it.</span>}
      </p>
    </section>
  )
}
