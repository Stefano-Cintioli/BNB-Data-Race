import { useState, type FormEvent } from 'react'
import { Check, Link2, Plus, Trash2, UserRound } from 'lucide-react'
import { customLimits, packCustom, playerLabel, type CustomQuestion } from './custom.ts'
import './custom.css'

function blank(): CustomQuestion {
  return { prompt: '', answers: ['', ''], correct: 0 }
}

export function CreateChallenge({ onCreate }: { onCreate: (packed: string) => void }) {
  const [rows, setRows] = useState([blank()])
  const [error, setError] = useState('')

  function edit(index: number, row: CustomQuestion) {
    setRows(rows.map((item, i) => (i === index ? row : item)))
    setError('')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    let packed: string
    try {
      packed = packCustom(rows)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Check your questions and try again.')
      return
    }
    onCreate(packed)
  }

  return (
    <form className="question-editor" onSubmit={submit} autoComplete="off">
      <p className="player-note">
        <UserRound size={17} />
        {playerLabel}
      </p>
      <p>
        Add up to {customLimits.count} questions. Anyone with the link can read your answers. Leave out
        links, handles and personal details.
      </p>
      {rows.map((row, index) => (
        <fieldset key={index}>
          <div className="editor-title">
            <label htmlFor={`prompt-${index}`}>Question {index + 1}</label>
            <span>
              {row.prompt.length}/{customLimits.prompt}
            </span>
            {rows.length > 1 && (
              <button
                type="button"
                aria-label={`Remove question ${index + 1}`}
                onClick={() => {
                  setRows(rows.filter((_, i) => i !== index))
                  setError('')
                }}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
          <textarea
            rows={2}
            id={`prompt-${index}`}
            placeholder="Which token pays for gas on BSC?"
            required
            autoFocus={index > 0}
            maxLength={customLimits.prompt}
            value={row.prompt}
            onChange={(e) => edit(index, { ...row, prompt: e.target.value })}
          />
          <p>Tick the correct answer</p>
          {([0, 1] as const).map((option) => {
            const letter = option === 0 ? 'A' : 'B'
            return (
              <div className="editor-option" key={option}>
                <label>
                  {letter}
                  <input
                    required
                    type="text"
                    aria-label={`Question ${index + 1}, answer ${letter}`}
                    placeholder={`Answer ${letter}`}
                    maxLength={customLimits.answer}
                    value={row.answers[option]}
                    onChange={(e) => {
                      const answers: CustomQuestion['answers'] = [...row.answers]
                      answers[option] = e.target.value
                      edit(index, { ...row, answers })
                    }}
                  />
                </label>
                <button
                  type="button"
                  aria-label={`Mark answer ${letter} correct for question ${index + 1}`}
                  aria-pressed={option === row.correct}
                  onClick={() => edit(index, { ...row, correct: option })}
                >
                  <Check size={20} strokeWidth={3} />
                </button>
              </div>
            )
          })}
        </fieldset>
      ))}
      {rows.length < customLimits.count && (
        <button
          className="secondary w-full"
          type="button"
          onClick={() => {
            setRows([...rows, blank()])
            setError('')
          }}
        >
          <Plus size={18} /> Add question ({rows.length}/{customLimits.count})
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary w-full" type="submit">
        <Link2 size={20} /> Create link
      </button>
    </form>
  )
}
