import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

// ── SECURED: Dynamic Base URL via Environment Variables ──────
const rawServerUrl = import.meta.env.VITE_API_URL || 'https://chatsphere-backend-817v.onrender.com';

// Ensure HTTPS protocol is used on HTTPS hosted domains (Vercel)
const secureServerUrl = rawServerUrl.replace(/^http:\/\//, 'https://');
const WS_URL = `${secureServerUrl}/ws`;

class WebSocketService {
  constructor() {
    this.client        = null
    this.subscriptions = new Map()
    this.connected     = false
  }

  connect(token, onConnected, onDisconnected) {
    this.client = new Client({
      // SockJS fallback — Spring Boot uses SockJS by default
      webSocketFactory: () => new SockJS(WS_URL),

      // Send JWT token in STOMP connect headers
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},

      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,

      onConnect: () => {
        this.connected = true
        onConnected?.()
      },

      onDisconnect: () => {
        this.connected = false
        onDisconnected?.()
      },

      onStompError: (frame) => {
        console.error('STOMP error:', frame)
        this.connected = false
        onDisconnected?.()
      },
    })

    this.client.activate()
  }

  disconnect() {
    this.subscriptions.forEach(sub => sub.unsubscribe())
    this.subscriptions.clear()
    this.client?.deactivate()
    this.connected = false
  }

  subscribe(destination, callback) {
    if (!this.client?.active || !this.connected) return null

    // Unsubscribe existing if already subscribed to same topic
    if (this.subscriptions.has(destination)) {
      this.subscriptions.get(destination).unsubscribe()
    }

    const sub = this.client.subscribe(destination, (message) => {
      try {
        callback(JSON.parse(message.body))
      } catch {
        callback(message.body)
      }
    })

    this.subscriptions.set(destination, sub)
    return sub
  }

  unsubscribe(destination) {
    if (this.subscriptions.has(destination)) {
      this.subscriptions.get(destination).unsubscribe()
      this.subscriptions.delete(destination)
    }
  }

  sendMessage(destination, body) {
    if (!this.client?.active || !this.connected) return false
    this.client.publish({
      destination,
      body: JSON.stringify(body),
    })
    return true
  }

  isConnected() {
    return this.connected
  }
}

const wsService = new WebSocketService()
export default wsService