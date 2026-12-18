import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../api'

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8081/ws/monitor'

export function useClipSyncData() {
  const [data, setData] = useState({
    health: null,
    clients: [],
    events: [],
    messages: [],
    analytics: null,
    stats: null
  })
  const [backendReachable, setBackendReachable] = useState(false)
  const [wsConnected, setWsConnected] = useState(false)
  const [liveEvents, setLiveEvents] = useState([])
  const eventIds = useRef(new Set())

  const refresh = useCallback(async () => {
    try {
      const [health, clients, events, messages, analytics, stats] = await Promise.all([
        api.fetchHealth(), api.fetchClients(), api.fetchEvents(),
        api.fetchMessages(), api.fetchAnalytics(), api.fetchStats()
      ])
      setData({ health, clients, events, messages, analytics, stats })
      setBackendReachable(true)
    } catch {
      setBackendReachable(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 2500)
    return () => clearInterval(timer)
  }, [refresh])

  useEffect(() => {
    let socket
    let retry
    const connect = () => {
      try {
        socket = new WebSocket(WS_URL)
        socket.onopen = () => setWsConnected(true)
        socket.onmessage = event => {
          try {
            const payload = JSON.parse(event.data)
            if (payload.type === 'CONNECTED' || payload.id == null) return
            if (eventIds.current.has(payload.id)) return
            eventIds.current.add(payload.id)
            setLiveEvents(prev => [payload, ...prev].slice(0, 150))
            refresh()
          } catch { return }
        }
        socket.onclose = () => {
          setWsConnected(false)
          retry = setTimeout(connect, 3000)
        }
        socket.onerror = () => socket.close()
      } catch {
        retry = setTimeout(connect, 3000)
      }
    }
    connect()
    return () => {
      clearTimeout(retry)
      if (socket) socket.close()
    }
  }, [refresh])

  const allEvents = [...liveEvents, ...data.events].filter((event, index, arr) =>
    arr.findIndex(e => e.id === event.id) === index)

  return { ...data, allEvents, backendReachable, wsConnected, refresh }
}
