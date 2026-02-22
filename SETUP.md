# LiveChat — Setup Guide

## Prerequisites
- Node.js 18+
- A Clerk account (free): https://clerk.com
- A Convex account (free): https://convex.dev
- A Vercel account (free, for deployment): https://vercel.com

---

## 1. Clone & Install

```bash
git clone <your-repo-url>
cd livechat
npm install
```

---

## 2. Set up Convex

```bash
npx convex dev
```

- This will open a browser to log in to Convex
- It creates a new project and generates `convex/_generated/`
- Copy the `NEXT_PUBLIC_CONVEX_URL` it prints into your `.env.local`

---

## 3. Set up Clerk

1. Go to https://dashboard.clerk.com → Create application
2. Enable **Email** + **Google** (or any social you want)
3. Copy keys into `.env.local`:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`

---

## 4. Set up Clerk Webhook (syncs users to Convex)

1. In Clerk Dashboard → **Webhooks** → **Add Endpoint**
2. URL: `https://YOUR-CONVEX-DEPLOYMENT-URL.convex.site/clerk-webhook`
   - Your Convex URL looks like: `https://rapid-weasel-123.convex.cloud`
   - The webhook endpoint is: `https://rapid-weasel-123.convex.site/clerk-webhook`
3. Subscribe to events: `user.created`, `user.updated`, `user.deleted`
4. Copy the **Signing Secret** → `CLERK_WEBHOOK_SECRET` in `.env.local`

---

## 5. Create .env.local

```bash
cp .env.local.example .env.local
# Fill in all values
```

---

## 6. Run locally

```bash
npm run dev
```

This runs Next.js and Convex simultaneously.
Open http://localhost:3000

---

## 7. Deploy to Vercel

1. Push your code to GitHub:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/livechat.git
git push -u origin main
```

2. Go to https://vercel.com → **New Project** → Import your GitHub repo

3. Add environment variables in Vercel dashboard (same as your `.env.local`)

4. Deploy! Vercel auto-builds on every push.

---

## Features Implemented

### Core (1–10)
- [x] 1. Authentication — Clerk sign-up/login/logout + Convex user sync
- [x] 2. User List & Search — All users with live search
- [x] 3. One-on-One DMs — Real-time messaging with Convex subscriptions
- [x] 4. Message Timestamps — Smart formatting (time / date+time / date+year+time)
- [x] 5. Empty States — Friendly messages for every empty scenario
- [x] 6. Responsive Layout — Sidebar + chat on desktop, full-screen chat on mobile
- [x] 7. Online/Offline Status — Green dot, real-time presence tracking
- [x] 8. Typing Indicator — "Alex is typing…" with animated dots, 2s timeout
- [x] 9. Unread Message Count — Badge per conversation, clears on open
- [x] 10. Smart Auto-Scroll — Auto-scroll + "↓ New messages" button when scrolled up

### Optional (11–14)
- [x] 11. Delete Own Messages — Soft delete showing "This message was deleted"
- [x] 12. Message Reactions — 👍 ❤️ 😂 😮 😢 with counts, toggle on/off
- [x] 13. Loading & Error States — Skeleton loaders, send error with retry
- [x] 14. Group Chat — Create groups, real-time, sidebar shows name + count

---

## Project Structure

```
livechat/
├── convex/                  # Backend (Convex)
│   ├── schema.ts            # Database schema
│   ├── users.ts             # User queries/mutations
│   ├── conversations.ts     # Conversation queries/mutations
│   ├── messages.ts          # Messages, reactions, typing, read receipts
│   └── http.ts              # Clerk webhook endpoint
├── src/
│   ├── app/
│   │   ├── layout.tsx       # Root layout (Clerk + Convex providers)
│   │   ├── page.tsx         # Root redirect
│   │   ├── chat/page.tsx    # Main chat page
│   │   └── (auth)/          # Sign-in / Sign-up pages
│   ├── components/
│   │   ├── chat/
│   │   │   ├── Sidebar.tsx  # Left panel: conversations + user search
│   │   │   ├── ChatArea.tsx # Right panel: messages + input
│   │   │   ├── UserAvatar.tsx
│   │   │   └── OnlineBadge.tsx
│   │   └── ConvexClientProvider.tsx
│   ├── hooks/
│   │   ├── usePresence.ts   # Online/offline tracking
│   │   └── useTyping.ts     # Typing indicator debounce
│   └── lib/
│       └── utils.ts         # cn(), formatMessageTime(), formatPreviewTime()
└── middleware.ts             # Clerk auth middleware
```

---

## Tech Stack
- **Next.js 14** (App Router)
- **TypeScript**
- **Convex** — backend, database, real-time subscriptions
- **Clerk** — authentication
- **Tailwind CSS** — styling
- **Lucide React** — icons
