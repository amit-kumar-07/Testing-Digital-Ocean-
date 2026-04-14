# Quick Cuts

Two-sided mobile app for barbershop booking and queue management.

## Architecture

```
quick-cuts/
├── packages/
│   └── shared/              # Zod schemas, types, enums, socket events, constants
│                            # Single source of truth — used by both API & mobile
├── apps/
│   ├── api/                 # NestJS + Prisma + Socket.IO backend
│   │   ├── prisma/          # Database schema & migrations
│   │   └── src/
│   │       ├── auth/        # JWT + OTP + RBAC
│   │       ├── queue/       # Queue MVP (REST + WebSocket gateway)
│   │       ├── prisma/      # PrismaService (global)
│   │       ├── redis/       # RedisService (global)
│   │       └── common/      # Pipes, filters, decorators
│   │
│   └── mobile/              # React Native CLI + TypeScript
│       └── src/
│           ├── navigation/  # Role-based routing (Auth | Customer | Barber)
│           ├── screens/     # All screens (auth/, customer/, barber/)
│           ├── stores/      # Zustand state (auth, queue)
│           ├── services/    # API client, Socket.IO client
│           └── theme/       # Design tokens matching Stitch specs
│
├── UI/                      # Google Stitch reference (65 screen folders)
├── docker-compose.yml       # PostgreSQL + Redis
└── .env.example             # All environment variables
```

## Tech Stack

| Layer     | Technology                              |
|-----------|-----------------------------------------|
| Mobile    | React Native CLI + TypeScript           |
| Backend   | NestJS + Prisma                         |
| Database  | PostgreSQL 16                           |
| Cache     | Redis 7 (cache + pub/sub + Socket.IO adapter) |
| Real-time | Socket.IO with Redis adapter            |
| Auth      | JWT access/refresh + OTP                |
| Validation| Zod (shared between frontend & backend) |

## Getting Started

### Prerequisites
- Node.js >= 20
- Yarn 4
- Docker & Docker Compose
- React Native CLI environment (Xcode / Android Studio)

### Setup

```bash
# 1. Clone and install
yarn install

# 2. Start infrastructure
docker compose up -d

# 3. Copy env
cp .env.example .env

# 4. Generate Prisma client & run migrations
yarn db:migrate

# 5. Start API
yarn dev:api

# 6. Start mobile
yarn dev:mobile
```

## Implementation Phases

| Phase | Slice              | Screens                          |
|-------|--------------------|----------------------------------|
| 1     | Queue MVP          | Queue Flow, Walk-in, Call Next   |
| 2     | Auth + Onboarding  | Login, OTP, Profile Setup        |
| 3     | Booking Flow       | Explore, Salon, Select, Confirm  |
| 4     | Chat + Broadcast   | Messages, Conversation, Broadcast|
| 5     | Analytics + Reviews| Revenue, Insights, Reviews       |
| 6     | Loyalty + Settings | Loyalty, Notifications, Privacy  |

## Socket.IO Rooms

| Room Pattern           | Purpose                         |
|------------------------|---------------------------------|
| `salon:{salonId}`      | All clients watching a salon    |
| `customer:{customerId}`| Personal customer notifications |
| `barber:{barberId}`    | Personal barber notifications   |
| `conversation:{id}`    | Chat room                       |
# Quick-Cut
