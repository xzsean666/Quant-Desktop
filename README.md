# Quant Desktop & License Server

Modern quantitative trading workspace with embedded Python / vn.py 3.9.2 runtime and remote Control Plane.

📖 **[点击查阅：Quant Desktop 用户使用手册与操作指南 (docs/USER_GUIDE.md)](docs/USER_GUIDE.md)**

## Architecture

Modular Monolith structured into:
- `apps/web`: Next.js 15 App Router (REST API routes + Admin Management Console)
- `packages/shared`: Shared API schemas, error models, clock, identifiers, and configuration validation
- `packages/license`: Pure licensing & feature authorization domain rules
- `packages/auth`: Password hashing (Argon2id), session management, and RBAC
- `packages/database`: Prisma models, migrations, repositories, and persistence ports
- `packages/storage`: S3/MinIO private object storage adapter and presigned URL generation

## Prerequisites

- Node.js 22 LTS or newer
- pnpm 10.x
- Docker & Docker Compose (for PostgreSQL and MinIO)

## Getting Started

```bash
# 1. Install dependencies
pnpm install

# 2. Setup environment
cp .env.example .env

# 3. Start local Postgres and MinIO
docker compose up -d

# 4. Generate Prisma Client & Run Migrations
pnpm db:generate
pnpm db:migrate

# 5. Seed initial catalog & admin
pnpm db:seed

# 6. Start development server
pnpm dev
```

## Testing & Quality

```bash
pnpm lint
pnpm typecheck
pnpm test
```
