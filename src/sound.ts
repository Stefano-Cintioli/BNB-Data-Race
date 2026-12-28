// Short UI cues only. Start or resume the context in a user gesture.
let context: AudioContext | undefined
let master: GainNode | undefined
export function setAudio(on: boolean) {
  if (!on) {
    if (master) master.gain.value = 0
    return
  }
  if (!window.AudioContext) return
  if (!context) {
    context = new AudioContext()
    master = context.createGain()
    master.connect(context.destination)
  }
  master!.gain.value = 0.08
  if (context.state === 'suspended') void context.resume()
}

export function cue(kind: 'boost' | 'miss' | 'tick' | 'go') {
  if (!context || !master?.gain.value) return
  const t = context.currentTime
  const osc = context.createOscillator()
  const gain = context.createGain()
  const [from, to, duration] = {
    boost: [740, 1480, 0.24],
    miss: [125, 55, 0.3],
    tick: [430, 430, 0.1],
    go: [820, 900, 0.3],
  }[kind]
  osc.type = kind === 'miss' ? 'sawtooth' : 'sine'
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + duration * 0.6)
  gain.gain.setValueAtTime(0.001, t)
  gain.gain.linearRampToValueAtTime(1, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
  osc.connect(gain).connect(master)
  osc.start(t)
  osc.stop(t + duration)
}
