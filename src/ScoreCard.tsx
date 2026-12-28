import { wideArtwork } from './artwork'
import { useEffect, useRef, useState } from 'react'
import { Copy, Download, Share2 } from 'lucide-react'
import { Logo } from './Logo'
import { type Race, placeNames } from './race'
import './score-card.css'

async function image(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

async function renderCard(race: Race, logo: SVGSVGElement) {
  // Reuse the actual start-screen lettering, including the chrome and gold fills.
  const svg = logo.cloneNode(true) as SVGSVGElement
  svg.setAttribute('width', '1010')
  svg.setAttribute('height', '130')
  const xml = new XMLSerializer().serializeToString(svg)
  const label = '700 25px "Space Grotesk Variable", sans-serif'
  const digits = '900 56px Orbitron, sans-serif'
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
  ctx.drawImage(wideArtwork(road), 0, -20, 1200, 675)
  ctx.drawImage(mark, 593, 395, 16, 18)
  for (const x of [148, 1062]) {
    ctx.save()
    ctx.translate(x, 220)
    ctx.transform(1, x < 600 ? 0.17 : -0.17, 0, 1, 0, 0)
    ctx.shadowColor = '#ffab00'
    ctx.shadowBlur = 9
    ctx.drawImage(mark, -25, -29, 50, 58)
    ctx.restore()
  }

  const shade = ctx.createLinearGradient(0, 0, 0, 675)
  shade.addColorStop(0, '#03051fbf')
  shade.addColorStop(0.26, 'transparent')
  shade.addColorStop(0.67, 'transparent')
  shade.addColorStop(0.82, '#070815')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 1200, 675)
  ctx.drawImage(brand, 44, 32, 206, 36)
  ctx.drawImage(title, 246, 79, 708, 91)
  ctx.font = label
  ctx.fillStyle = '#f7f8ff'
  ctx.textAlign = 'right'
  ctx.fillText('SHANGHAI CIRCUIT', 1156, 59)
  ctx.fillStyle = '#ffcb17'
  for (let x = 0; x < 5; x++) {
    for (let y = 0; y < 3; y++) {
      if ((x + y) % 2 === 0) ctx.fillRect(864 + 10 * x, 35 + 10 * y, 10, 10)
    }
  }

  ctx.textAlign = 'center'
  const stats = [
    ['FINISH', placeNames[race.position]],
    ['TIME', race.elapsed.toFixed(2) + 's'],
    ['ACCURACY', race.score + '/' + race.gates.length],
    ['BEST STREAK', String(race.best)],
  ]
  stats.forEach(([key, value], i) => {
    const x = 150 + i * 300
    ctx.fillStyle = '#3a4058'
    if (i > 0) ctx.fillRect(x - 151, 548, 2, 90)
    ctx.font = digits
    ctx.fillStyle = '#ffcd24'
    ctx.fillText(value, x, 593)
    ctx.font = label
    ctx.fillStyle = '#f2f5ff'
    ctx.fillText(key, x, 635)
  })
  return new Promise<File>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], 'bnb-dash.png', { type: 'image/png' }))
      else reject(new Error('PNG encoding failed'))
    }, 'image/png')
  })
}

export function ScoreCard({ race }: { race: Race }) {
  const logo = useRef<HTMLDivElement>(null)
  const [card, setCard] = useState<{ file: File; url: string }>()
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    let url: string | undefined
    renderCard(race, logo.current!.querySelector('svg')!)
      .then((file) => {
        if (!active) return
        url = URL.createObjectURL(file)
        setCard({ file, url })
      })
      .catch(() => {
        if (active) setMessage('Score image unavailable. You can still share your challenge link.')
      })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [race])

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
            src={card.url}
            alt={`BNB Dash, ${placeNames[race.position]} place, ${race.score}/${race.gates.length} correct in ${race.elapsed.toFixed(2)}s, best streak ${race.best}`}
          />
          <div className="score-actions">
            <a className="secondary" href={card.url} download={card.file.name}>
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
