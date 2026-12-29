// All sounds are short, synthesized effects. Unlock audio on a user gesture.
let context: AudioContext | undefined
let master: GainNode | undefined
export function setAudio(on: boolean) {
  if (!on) {
    if (master) master.gain.value = 0
    return
  }
  if (!window.AudioContext) return
  try {
    if (!context) {
      context = new AudioContext()
      master = context.createGain()
      master.connect(context.destination)
    }
    master!.gain.value = 0.085
    if (context.state !== 'running') void context.resume().catch(() => {})
  } catch {
    // Audio may be unavailable in an embedded or restricted browser.
  }
}

export function cue(
  kind: 'boost' | 'miss' | 'tick' | 'window' | 'go' | 'steer' | 'near' | 'final' | 'finish',
  streak = 0,
) {
  if (kind === 'miss' || kind === 'boost' || kind === 'near') {
    navigator.vibrate?.(kind === 'miss' ? [32, 45, 32] : kind === 'near' ? [14, 28, 14] : 14)
  }
  const audio = context
  const bus = master
  if (!audio || !bus?.gain.value) return
  const sweep = (
    from: number,
    to: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'sine',
  ) => {
    const t = audio.currentTime
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.exponentialRampToValueAtTime(to, t + duration * 0.7)
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(volume, t + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
    osc.connect(gain).connect(bus)
    osc.start(t)
    osc.stop(t + duration)
  }
  switch (kind) {
    case 'steer':
      return sweep(280, 93, 0.08, 0.38, 'triangle')
    case 'window':
      return sweep(665, 850, 0.115, 0.45)
    case 'tick':
      return sweep(440, 435, 0.11, 0.6)
    case 'go':
      return sweep(95, 520, 0.45, 1, 'triangle')
    case 'miss':
      sweep(150, 45, 0.38, 0.7, 'sawtooth')
      return sweep(96, 42, 0.42, 1)
    case 'final':
      sweep(170, 710, 0.54, 0.95, 'triangle')
      return sweep(940, 490, 0.42, 0.62)
    case 'finish':
      sweep(140, 920, 0.55, 1, 'triangle')
      return sweep(560, 1640, 0.65, 0.65)
    case 'near':
    case 'boost':
      sweep(75, 305, 0.48, 1, 'triangle')
      sweep(580, 1100 + Math.min(6, streak) * 140, 0.3, 0.85)
      if (kind === 'near') sweep(1100, 2530, 0.42, 0.45)
  }
}
