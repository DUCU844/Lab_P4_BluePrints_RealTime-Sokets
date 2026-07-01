import { useEffect, useRef, useState } from 'react'
import { createStompClient, subscribeBlueprint } from './lib/stompClient.js'
import { createSocket } from './lib/socketIoClient.js'
import {
  listBlueprints, getBlueprint, createBlueprint, updateBlueprint, deleteBlueprint,
  validateAuthorName, validatePoint, totalPoints, ApiError,
} from './lib/blueprintsApi.js'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8080' // Spring
const IO_BASE  = import.meta.env.VITE_IO_BASE  ?? 'http://localhost:3001' // Node/Socket.IO

export default function App() {
  const [tech, setTech] = useState('stomp') // 'none' | 'socketio' | 'stomp'
  const [author, setAuthor] = useState('juan')
  const [name, setName] = useState('plano-1')
  const [points, setPoints] = useState([])
  const [blueprints, setBlueprints] = useState([])
  const [error, setError] = useState(null)
  const canvasRef = useRef(null)

  const stompRef = useRef(null)
  const unsubRef = useRef(null)
  const socketRef = useRef(null)

  const restBase = tech === 'stomp' ? API_BASE : IO_BASE

  function reportError(err) {
    console.error(err)
    setError(err instanceof ApiError ? err.message : String(err?.message ?? err))
  }

  function refreshList() {
    listBlueprints(restBase, author)
      .then(setBlueprints)
      .catch(reportError)
  }

  // Load current blueprint points when author/name/tech changes.
  useEffect(() => {
    const validation = validateAuthorName(author, name)
    if (validation) { setError(validation); return }
    setError(null)
    getBlueprint(restBase, author, name)
      .then(bp => setPoints(bp?.points ?? []))
      .catch(reportError)
    refreshList()
  }, [tech, author, name])

  // Redraw canvas whenever points change.
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, 600, 400)
    ctx.beginPath()
    points.forEach((p, i) => { i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y) })
    ctx.stroke()
  }, [points])

  // Real-time connection: Socket.IO, STOMP, or none.
  useEffect(() => {
    unsubRef.current?.(); unsubRef.current = null
    stompRef.current?.deactivate?.(); stompRef.current = null
    socketRef.current?.disconnect?.(); socketRef.current = null

    if (tech === 'stomp') {
      console.log('[RT] connecting via STOMP to', API_BASE)
      const client = createStompClient(API_BASE)
      stompRef.current = client
      client.onConnect = () => {
        console.log('[RT] STOMP connected, subscribing to', `/topic/blueprints.${author}.${name}`)
        unsubRef.current = subscribeBlueprint(client, author, name, (upd) => {
          console.log('[RT] STOMP update received', upd)
          setPoints(upd.points ?? [])
        })
      }
      client.onWebSocketClose = () => console.log('[RT] STOMP disconnected')
      client.activate()
    } else if (tech === 'socketio') {
      console.log('[RT] connecting via Socket.IO to', IO_BASE)
      const s = createSocket(IO_BASE)
      socketRef.current = s
      const room = `blueprints.${author}.${name}`
      s.on('connect', () => {
        console.log('[RT] Socket.IO connected, joining room', room)
        s.emit('join-room', room)
      })
      s.on('disconnect', (reason) => console.log('[RT] Socket.IO disconnected:', reason))
      s.on('blueprint-update', (upd) => {
        console.log('[RT] Socket.IO update received', upd)
        setPoints(upd.points ?? [])
      })
    } else {
      console.log('[RT] technology set to None, realtime disabled')
    }
    return () => {
      unsubRef.current?.(); unsubRef.current = null
      stompRef.current?.deactivate?.()
      socketRef.current?.disconnect?.()
    }
  }, [tech, author, name])

  function onCanvasClick(e) {
    const rect = e.target.getBoundingClientRect()
    const point = { x: Math.round(e.clientX - rect.left), y: Math.round(e.clientY - rect.top) }
    const validation = validatePoint(point)
    if (validation) { setError(validation); return }

    setPoints(prev => [...prev, point])

    if (tech === 'stomp' && stompRef.current?.connected) {
      console.log('[RT] STOMP publish /app/draw', point)
      stompRef.current.publish({ destination: '/app/draw', body: JSON.stringify({ author, name, point }) })
    } else if (tech === 'socketio' && socketRef.current?.connected) {
      const room = `blueprints.${author}.${name}`
      console.log('[RT] Socket.IO emit draw-event', { room, point })
      socketRef.current.emit('draw-event', { room, author, name, point })
    }
  }

  function onCreate() {
    const validation = validateAuthorName(author, name)
    if (validation) { setError(validation); return }
    createBlueprint(restBase, { author, name, points: [] })
      .then(() => { setPoints([]); refreshList(); setError(null) })
      .catch(reportError)
  }

  function onSave() {
    const validation = validateAuthorName(author, name)
    if (validation) { setError(validation); return }
    updateBlueprint(restBase, author, name, { author, name, points })
      .then(() => { refreshList(); setError(null) })
      .catch(reportError)
  }

  function onDelete() {
    const validation = validateAuthorName(author, name)
    if (validation) { setError(validation); return }
    deleteBlueprint(restBase, author, name)
      .then(() => { setPoints([]); refreshList(); setError(null) })
      .catch(reportError)
  }

  function onSelectBlueprint(bpName) {
    setName(bpName)
  }

  return (
    <div style={{ fontFamily: 'Inter, system-ui', padding: 16, maxWidth: 900 }}>
      <h2>BluePrints RT – Socket.IO vs STOMP</h2>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
        <label>Technology:</label>
        <select value={tech} onChange={e => setTech(e.target.value)}>
          <option value="none">None</option>
          <option value="stomp">STOMP (Spring)</option>
          <option value="socketio">Socket.IO (Node)</option>
        </select>
        <input value={author} onChange={e => setAuthor(e.target.value)} placeholder="author" />
        <input value={name} onChange={e => setName(e.target.value)} placeholder="blueprint name" />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <button onClick={onCreate}>Create</button>
        <button onClick={onSave}>Save / Update</button>
        <button onClick={onDelete}>Delete</button>
      </div>

      {error && (
        <div style={{ background: '#fdecea', color: '#611a15', padding: 8, borderRadius: 8, marginBottom: 8 }}>
          {error}
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={600}
        height={400}
        style={{ border: '1px solid #ddd', borderRadius: 12 }}
        onClick={onCanvasClick}
      />
      <p style={{ opacity: .7, marginTop: 8 }}>Tip: open 2 tabs and draw alternating to see live collaboration.</p>

      <h3 style={{ marginTop: 24 }}>Blueprints by {author}</h3>
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Name</th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Points</th>
          </tr>
        </thead>
        <tbody>
          {blueprints.map(bp => (
            <tr key={bp.name} onClick={() => onSelectBlueprint(bp.name)} style={{ cursor: 'pointer' }}>
              <td>{bp.name}</td>
              <td>{bp.points?.length ?? bp.pointCount ?? bp.totalPoints ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p><strong>Total points:</strong> {totalPoints(blueprints)}</p>
    </div>
  )
}
