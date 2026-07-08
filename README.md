# Real-time Messaging App

A real-time group chat application built with Next.js and Socket.IO, featuring WhatsApp-style message status, typing indicators, and multiple themes.

> **Study project** — this is a learning exercise for exploring real-time communication with WebSockets, Next.js custom servers, and Socket.IO. It is not intended for production use.

## Features

- **Real-time messaging** — instant delivery via WebSockets (Socket.IO)
- **WhatsApp-style message status** — single tick (sending), double grey ticks (delivered), double blue ticks (read)
- **Typing indicators** — animated dots show when others are typing
- **Online users count** — live count of connected users in the header
- **User profiles** — username, display name, bio, and emoji avatar
- **7 themes** — Light, Dark, Ocean, Forest, Sunset, Lavender, Cyberpunk
- **Rate limiting** — max 10 messages per 5 seconds per user
- **Security** — server-side username verification, input sanitization, ID collision prevention

## Tech Stack

- **Frontend** — Next.js 15 (App Router), React, Tailwind CSS
- **Backend** — Custom Node.js server with Socket.IO
- **Real-time** — Socket.IO (polling + WebSocket upgrade)

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Note:** Use `npm run dev` (not `next dev`) — the app runs on a custom Node.js server (`server.js`) to support Socket.IO.

## Project Structure

```
messaging-app/
├── server.js                  # Custom Node.js + Socket.IO server
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout with ThemeProvider
│   │   ├── page.tsx           # Entry point
│   │   └── globals.css
│   ├── components/
│   │   ├── Chat.tsx           # Main chat UI and socket logic
│   │   └── ProfileSetup.tsx   # Profile creation / editing
│   ├── contexts/
│   │   └── ThemeContext.tsx   # Theme and user profile state
│   └── types/
│       └── index.ts           # Shared types, theme definitions
```

## Socket.IO Events

| Direction | Event | Description |
|---|---|---|
| Client → Server | `register` | Send username, displayName, avatar on connect |
| Client → Server | `message` | Send a chat message |
| Client → Server | `typing_start` | Notify others that you started typing |
| Client → Server | `typing_stop` | Notify others that you stopped typing |
| Client → Server | `read_receipt` | Tell the server you've seen a message |
| Server → Client | `message` | Broadcast a new message to the room |
| Server → Client | `users_update` | Updated list of online users |
| Server → Client | `typing_update` | Names of users currently typing |
| Server → Client | `message_read` | Notify sender their message was read |
| Server → Client | `rate_limited` | Warn client they're sending too fast |

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Port the server listens on |
| `NODE_ENV` | `development` | Set to `production` for production builds |

## Production

Build and start:

```bash
npm run build
NODE_ENV=production node server.js
```
