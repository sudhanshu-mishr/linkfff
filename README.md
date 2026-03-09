# Identity Link Chat

A modern social app where people discover each other, share all their social links in a rich bio, and chat 1-to-1 with stickers and emoji reactions.

## Features

- **Rich Profile** — Bio, avatar, college, city, interests, and one-click links for Instagram, Snapchat, X, YouTube, LinkedIn, TikTok, GitHub, Website, and custom links
- **Privacy Control** — Public or private profiles (like Instagram). Private profiles require follow approval before links are revealed
- **Link-in-Bio Page** — A beautiful `/link/:username` public page, perfect for Instagram/TikTok bios
- **Discover** — Browse and search users by name, username, college, city, and interests
- **Follow System** — Send/accept/reject follow requests, block users, report users
- **1-to-1 Chat** — Real-time messaging via WebSockets, with stickers, emoji reactions, typing indicators, and read receipts
- **Modern UI** — Mobile-first, clean design inspired by Instagram and iMessage

## Tech Stack

- **Backend:** Node.js + Express, WebSockets (`express-ws`)
- **Frontend:** React (served as static files by the same Express server)
- **Database:** MongoDB (Atlas)
- **Auth:** JWT in HTTP-only cookies

---

## Local Development

### Prerequisites
- Node.js 18+
- A MongoDB Atlas cluster (free tier works fine)

### Steps

1. **Clone the repo**
   ```bash
   git clone https://github.com/youruser/identity-link-chat.git
   cd identity-link-chat
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env and fill in MONGO_URL and JWT_SECRET
   ```

3. **Install all dependencies**
   ```bash
   npm install
   cd client && npm install && cd ..
   ```

4. **Run in development mode** (backend + frontend concurrently)
   ```bash
   npm run dev
   ```
   - Backend API: http://localhost:5000
   - React dev server: http://localhost:3000 (with proxy to backend)

---

## Deploy to Render (Single Web Service)

### Step-by-step

1. **Push your code to GitHub**

2. **Go to [render.com](https://render.com)** → Dashboard → **New → Web Service**

3. **Connect your GitHub repo**

4. **Configure the service:**
   | Setting | Value |
   |---|---|
   | **Name** | `identity-link-chat` |
   | **Environment** | `Node` |
   | **Build Command** | `npm install && npm run build` |
   | **Start Command** | `npm start` |
   | **Instance Type** | Free or Starter |

5. **Add Environment Variables** (under "Environment" tab):
   | Key | Value |
   |---|---|
   | `MONGO_URL` | `mongodb+srv://...` (your Atlas connection string) |
   | `JWT_SECRET` | A long random string (e.g. `openssl rand -hex 32`) |
   | `NODE_ENV` | `production` |
   | `PORT` | (leave blank — Render sets this automatically) |

6. Click **Create Web Service** → Render will build and deploy automatically.

### MongoDB Atlas Setup (if needed)

1. Create a free account at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a free M0 cluster
3. Under **Database Access** → add a user with password
4. Under **Network Access** → add `0.0.0.0/0` (allow all IPs for Render)
5. Click **Connect → Drivers** → copy the connection string
6. Replace `<password>` with your user's password in the URL

---

## Project Structure

```
identity-link-chat/
├── server/                    # Express backend
│   ├── index.js               # Main entry point
│   ├── models/
│   │   ├── User.js
│   │   ├── Message.js
│   │   ├── Connection.js
│   │   └── Report.js
│   ├── routes/
│   │   ├── auth.js            # /api/auth/*
│   │   ├── users.js           # /api/users/*
│   │   ├── connections.js     # /api/connections/*
│   │   ├── messages.js        # /api/messages/*
│   │   └── stickers.js        # /api/stickers
│   ├── middleware/
│   │   └── auth.js            # JWT auth middleware
│   └── utils/
│       └── websocket.js       # WebSocket handler
├── client/                    # React frontend
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js             # Router + auth gates
│   │   ├── index.js
│   │   ├── index.css          # Global design system
│   │   ├── context/
│   │   │   └── AuthContext.js
│   │   ├── hooks/
│   │   │   └── useWebSocket.js
│   │   ├── utils/
│   │   │   └── api.js         # All API calls
│   │   └── components/
│   │       ├── auth/          # Login/Register
│   │       ├── discover/      # Discover/Search
│   │       ├── profile/       # Profile + Link-in-Bio
│   │       ├── chat/          # Chat list + Thread
│   │       ├── layout/        # AppLayout + BottomNav
│   │       └── ui/            # Reusable components
│   └── package.json
├── .env.example
├── package.json               # Root: scripts + backend deps
└── README.md
```

---

## API Reference

### Auth
- `POST /api/auth/register` — `{ name, username, email, password }`
- `POST /api/auth/login` — `{ emailOrUsername, password }`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Users
- `GET /api/users/search?q=&college=&city=&interests=`
- `GET /api/users/suggested`
- `GET /api/users/:username`
- `GET /api/users/:username/linkinbio`
- `PATCH /api/users/me`
- `PATCH /api/users/me/links`
- `POST /api/users/:id/report`

### Connections
- `POST /api/connections/follow/:userId`
- `DELETE /api/connections/unfollow/:userId`
- `PATCH /api/connections/accept/:userId`
- `DELETE /api/connections/reject/:userId`
- `POST /api/connections/block/:userId`
- `DELETE /api/connections/unblock/:userId`
- `GET /api/connections/followers`
- `GET /api/connections/following`
- `GET /api/connections/pending`

### Messages
- `GET /api/messages/conversations`
- `GET /api/messages/:userId`
- `POST /api/messages/:userId` — `{ text, sticker_id }`
- `POST /api/messages/:messageId/react` — `{ emoji }`

### WebSocket
- Connect: `ws://host/ws?token=JWT_TOKEN`
- Events: `new_message`, `typing`, `read`, `ping/pong`

---

## License

MIT
