// Lettering drawn on a 10-unit grid to echo the pixel-art cars.
const letters = {
  B: 'M0 0H84V6H94V14H100V41H94V48H84V52H94V58H100V86H94V94H84V100H0ZM30 21V40H68V36H72V25H68V21ZM30 60V79H68V75H72V64H68V60Z',
  N: 'M0 0H35L70 53V0H100V100H66L30 46V100H0Z',
  D: 'M0 0H76V6H86V13H94V23H100V77H94V87H86V94H76V100H0ZM30 23V77H61V73H67V67H70V33H67V27H61V23Z',
  A: 'M0 100V23H6V13H14V6H24V0H76V6H86V13H94V23H100V100H70V72H30V100ZM30 51H70V30H66V24H34V30H30Z',
  S: 'M0 100V77H69V61H13V55H5V48H0V14H6V6H16V0H100V23H31V39H86V45H95V52H100V86H94V94H84V100Z',
  H: 'M0 0H30V38H70V0H100V100H70V62H30V100H0Z',
}

export function Logo() {
  return (
    <h1 className="dash-logo" aria-label="BNB Dash">
      <svg viewBox="-110 -5 1010 130" aria-hidden="true">
        <defs>
          <linearGradient id="chrome" x2="0" y2="1">
            <stop stopColor="white" />
            <stop offset=".48" stopColor="#fff" />
            <stop offset=".49" stopColor="#d4ddf6" />
            <stop offset="1" stopColor="#f8fbff" />
          </linearGradient>
          <linearGradient id="gold" x2="0" y2="1">
            <stop stopColor="#ffe04a" />
            <stop offset=".48" stopColor="#ffcd14" />
            <stop offset=".49" stopColor="#f0b90b" />
            <stop offset="1" stopColor="#ffa200" />
          </linearGradient>
          <g id="streaks" fill="url(#gold)">
            <path d="M-96 21H-12V35H-72V30H-96ZM-75 45H-12V59H-58V54H-75ZM-53 69H-12V83H-38V78H-53Z" />
          </g>
        </defs>
        <g transform="translate(12 0) skewX(-13)" fillRule="evenodd">
          <use href="#streaks" />
          <use href="#streaks" transform="translate(788 0) scale(-1 1)" />
          {(['B', 'N', 'B', 'D', 'A', 'S', 'H'] as const).map((letter, i) => (
            <g key={i} transform={`translate(${i * 108 + (i > 2 ? 40 : 0)} 0)`}>
              <path
                d={letters[letter]}
                fill="#070a21"
                transform="translate(0 16)"
                stroke="#070a21"
                strokeWidth="6"
              />
              <path d={letters[letter]} fill={i < 3 ? '#7783b3' : '#b45501'} transform="translate(0 8)" />
              <path d={letters[letter]} fill={i < 3 ? 'url(#chrome)' : 'url(#gold)'} />
            </g>
          ))}
        </g>
      </svg>
    </h1>
  )
}
