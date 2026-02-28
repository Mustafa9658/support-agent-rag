import { useState, useRef } from 'react'
import { streamChat } from '../api'
import FormattedMessage from './FormattedMessage'

export default function Chat() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [threadId, setThreadId] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  const send = async () => {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', content: text }])
    setMessages((prev) => [...prev, { role: 'assistant', content: '', streaming: true }])
    setLoading(true)

    const newThreadId = await streamChat(
      { message: text, threadId: threadId || undefined },
      {
        onToken(chunk) {
          setMessages((prev) => {
            const next = [...prev]
            const last = next[next.length - 1]
            if (last?.role === 'assistant' && last.streaming) {
              next[next.length - 1] = { ...last, content: last.content + chunk }
            }
            return next
          })
        },
        onDone() {
          setMessages((prev) => {
            const next = [...prev]
            const last = next[next.length - 1]
            if (last?.role === 'assistant') {
              next[next.length - 1] = { ...last, streaming: false }
            }
            return next
          })
          setLoading(false)
          bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
        },
        onError(err) {
          setMessages((prev) => {
            const next = [...prev]
            const last = next[next.length - 1]
            if (last?.role === 'assistant' && last.streaming) {
              next[next.length - 1] = { ...last, content: last.content || `Error: ${err}`, streaming: false }
            } else {
              next.push({ role: 'assistant', content: `Error: ${err}`, streaming: false })
            }
            return next
          })
          setLoading(false)
        },
      }
    )
    if (newThreadId) setThreadId(newThreadId)
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>AI Support Agent</h1>
        <p style={styles.subtitle}>Ask about orders or company policies</p>
      </header>
      <div style={styles.messages}>
        {messages.length === 0 && (
          <p style={styles.placeholder}>Send a message to start. Try: &quot;Where is order #123?&quot; or &quot;What is your return policy?&quot;</p>
        )}
        {messages.map((m, i) => (
          <div key={i} style={{ ...styles.bubble, ...(m.role === 'user' ? styles.userBubble : styles.assistantBubble) }}>
            <span style={styles.role}>{m.role === 'user' ? 'You' : 'Agent'}</span>
            <div style={styles.content}>
              {m.role === 'user'
                ? m.content
                : (m.content ? <FormattedMessage content={m.content} /> : (m.streaming ? '…' : ''))}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div style={styles.footer}>
        <input
          style={styles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
          placeholder="Type a message..."
          disabled={loading}
        />
        <button style={styles.button} onClick={send} disabled={loading || !input.trim()}>
          {loading ? '…' : 'Send'}
        </button>
      </div>
    </div>
  )
}

const styles = {
  container: {
    maxWidth: 720,
    margin: '0 auto',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 600,
    margin: 0,
    color: '#fafafa',
  },
  subtitle: {
    margin: '4px 0 0',
    color: '#a1a1aa',
    fontSize: 14,
  },
  messages: {
    flex: 1,
    overflow: 'auto',
    paddingBottom: 16,
  },
  placeholder: {
    color: '#71717a',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 48,
  },
  bubble: {
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    maxWidth: '85%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    background: '#3f3f46',
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    background: '#27272a',
  },
  role: {
    fontSize: 11,
    color: '#a1a1aa',
    display: 'block',
    marginBottom: 4,
  },
  content: {
    fontSize: 15,
    lineHeight: 1.6,
    wordBreak: 'break-word',
  },
  footer: {
    display: 'flex',
    gap: 8,
    paddingTop: 12,
    borderTop: '1px solid #27272a',
  },
  input: {
    flex: 1,
    padding: '12px 16px',
    fontSize: 15,
    border: '1px solid #3f3f46',
    borderRadius: 8,
    background: '#18181b',
    color: '#e4e4e7',
    outline: 'none',
  },
  button: {
    padding: '12px 20px',
    fontSize: 15,
    fontWeight: 500,
    border: 'none',
    borderRadius: 8,
    background: '#6366f1',
    color: '#fff',
    cursor: 'pointer',
  },
}
