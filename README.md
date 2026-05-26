# ChatSphere — React Frontend

A modern real-time chat frontend built with React + Vite, Tailwind CSS, Axios, and SockJS/STOMP.

## Tech Stack
- **React 18** + **Vite 5**
- **Tailwind CSS** — utility-first styling
- **Axios** — REST API calls with JWT interceptors
- **SockJS + STOMP.js** — WebSocket real-time messaging
- **React Router v6** — client-side routing

## Project Structure
```
src/
├── components/
│   ├── ChatWindow.jsx      # Main message area with auto-scroll
│   ├── MessageInput.jsx    # Textarea with auto-resize + send
│   ├── MessageItem.jsx     # Message bubble (own/other styles)
│   ├── RoomList.jsx        # Left sidebar with rooms list
│   └── OnlineUsers.jsx     # Right panel showing online users
├── pages/
│   ├── LoginPage.jsx       # JWT login form
│   ├── RegisterPage.jsx    # Registration form
│   └── ChatPage.jsx        # Main authenticated chat layout
├── services/
│   ├── api.js              # Axios instance + auth/chat API calls
│   └── websocket.js        # SockJS/STOMP singleton service
├── context/
│   └── AuthContext.jsx     # Auth state + localStorage persistence
├── App.jsx                 # Router + protected routes
├── main.jsx                # Entry point
└── index.css               # Tailwind + custom styles
```

## Setup & Run

```bash
npm install
npm run dev
```

App runs at **http://localhost:3000**

## Backend API Contract

### REST Endpoints (base: `http://localhost:8080/api`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/login` | Body: `{username, password}` → `{token, user}` |
| POST | `/auth/register` | Body: `{username, email, password}` → `{token, user}` |
| GET | `/chat/rooms` | Returns array of room objects |
| GET | `/chat/{roomId}` | Returns messages (array or paged) |
| GET | `/chat/online-users` | Returns array of online user objects |

### WebSocket (`http://localhost:8080/ws`)
| Direction | Destination | Payload |
|-----------|-------------|---------|
| Send | `/app/chat.send` | `{roomId, content, sender, timestamp}` |
| Subscribe | `/topic/messages` | Incoming chat messages |
| Subscribe | `/topic/online-users` | Online users list updates |

### Expected Data Shapes

**Message object:**
```json
{
  "id": "uuid",
  "roomId": "room-id",
  "sender": "username",
  "content": "Hello world",
  "timestamp": "2024-01-01T12:00:00Z"
}
```

**Room object:**
```json
{
  "id": "room-id",
  "name": "General",
  "description": "Main chat room"
}
```

## Features
- JWT stored in localStorage, auto-attached to every request
- Auto-redirect: unauthenticated → /login, authenticated → /chat
- Real-time messages via STOMP WebSocket subscription
- Message history loaded on room select
- Auto-scroll to latest message
- Distinct message bubbles (amber = own, dark = others)
- WebSocket connection status indicator (live/offline)
- Online users panel (refreshed every 30s + real-time updates)
- Responsive layout — online users panel hidden below xl breakpoint
