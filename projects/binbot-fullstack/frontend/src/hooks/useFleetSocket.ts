import { useEffect, useRef, useState } from 'react'
import type { LiveSnapshot } from '@/types/binbot'

export type ConnectionStatus = 'connected' | 'reconnecting' | 'disconnected'

function getWsUrl(): string {
  if (import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${proto}//${window.location.host}/ws/fleet`
}

export function useFleetSocket(onSnapshot: (snapshot: LiveSnapshot, eventType: string) => void) {
  const [status, setStatus] = useState<ConnectionStatus>('reconnecting')
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null)
  const onSnapshotRef = useRef(onSnapshot)
  onSnapshotRef.current = onSnapshot

  useEffect(() => {
    let ws: WebSocket | null = null
    let reconnectTimer: number | null = null
    let pingTimer: number | null = null
    let attempts = 0
    let disposed = false

    const connect = () => {
      if (disposed) return
      setStatus(attempts === 0 ? 'reconnecting' : 'disconnected')
      try {
        ws = new WebSocket(getWsUrl())
      } catch {
        setStatus('disconnected')
        scheduleReconnect()
        return
      }

      ws.onopen = () => {
        attempts = 0
        setStatus('connected')
        pingTimer = window.setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send('ping')
          }
        }, 15000)
      }

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data)
          if (parsed.type === 'pong') return
          if (parsed.payload) {
            setLastUpdatedAt(parsed.payload.timestamp || new Date().toISOString())
            onSnapshotRef.current(parsed.payload as LiveSnapshot, parsed.type)
          }
        } catch {
          // ignore malformed frames
        }
      }

      ws.onclose = () => {
        if (pingTimer) window.clearInterval(pingTimer)
        if (!disposed) {
          setStatus('disconnected')
          scheduleReconnect()
        }
      }

      ws.onerror = () => {
        ws?.close()
      }
    }

    const scheduleReconnect = () => {
      attempts += 1
      const delay = Math.min(10000, 1000 * Math.pow(1.5, Math.min(attempts, 6)))
      reconnectTimer = window.setTimeout(() => {
        if (!disposed) {
          setStatus('reconnecting')
          connect()
        }
      }, delay)
    }

    connect()

    return () => {
      disposed = true
      if (reconnectTimer) window.clearTimeout(reconnectTimer)
      if (pingTimer) window.clearInterval(pingTimer)
      ws?.close()
    }
  }, [])

  return { status, lastUpdatedAt }
}
