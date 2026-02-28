import React from 'react'

/**
 * Renders assistant message with proper formatting:
 * - Newlines as line breaks
 * - **text** as bold
 * - *text* as italic (optional)
 */
export default function FormattedMessage({ content }) {
  if (!content) return null

  const lines = content.split(/\r?\n/)
  const out = []

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) out.push(<br key={`br-${lineIndex}`} />)
    out.push(...formatInline(line, `line-${lineIndex}`))
  })

  return <>{out}</>
}

function formatInline(text, keyPrefix) {
  const parts = []
  let key = 0
  let remaining = text

  while (remaining.length > 0) {
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/)
    const italicMatch = remaining.match(/\*(.+?)\*/)

    let match = null
    let type = null
    if (boldMatch && (italicMatch === null || boldMatch.index <= italicMatch.index)) {
      match = boldMatch
      type = 'bold'
    } else if (italicMatch) {
      match = italicMatch
      type = 'italic'
    }

    if (match) {
      if (match.index > 0) {
        parts.push(
          <span key={`${keyPrefix}-${key++}`}>{remaining.slice(0, match.index)}</span>
        )
      }
      if (type === 'bold') {
        parts.push(<strong key={`${keyPrefix}-${key++}`}>{match[1]}</strong>)
      } else {
        parts.push(<em key={`${keyPrefix}-${key++}`}>{match[1]}</em>)
      }
      remaining = remaining.slice(match.index + match[0].length)
    } else {
      parts.push(<span key={`${keyPrefix}-${key++}`}>{remaining}</span>)
      break
    }
  }

  return parts
}
