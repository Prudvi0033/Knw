# GraphRAG MVP

Skeleton foundation for a GraphRAG application using Bun workspaces, Next.js, Hono, Postgres, Qdrant, Neo4j, and Docling Serve.

## Structure

- `client/` — Next.js (App Router), TypeScript, Tailwind CSS, ESLint (port 3000)
- `server/` — Bun runtime, TypeScript (strict), Hono (port 4000)

## Prerequisites

- [Bun](https://bun.sh/)
- [Docker](https://www.docker.com/)

## Setup

1. Install dependencies:
   ```bash
   bun install
   ```

2. Start backing services:
   ```bash
   docker compose up -d
   ```

3. Initialize databases, vector collections, and graph constraints:
   ```bash
   bun run db:setup
   ```

4. Start client and server in development mode:
   ```bash
   bun run dev
   ```

5. Check service health at `http://localhost:4000/health` or open `http://localhost:3000`.
