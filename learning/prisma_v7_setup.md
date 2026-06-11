# Prisma v7 — Complete Setup Guide

## What to use, when, and what will bite you

---

## 1. Two Ways to Set Up — Which to Choose

### Option A — Custom Output Path (`src/generated/prisma`)

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}
```

```ts
import { PrismaClient } from "@/generated/prisma/client";
```

**Use when:**

- Building a real app that will be deployed (Render, Railway, EC2)
- Planning to use Docker at any point
- Monorepo setup
- You want the client compiled into `dist/` alongside your code

**Why it's safer for production:**
The generated client lives inside `src/` → gets compiled into `dist/` by `tsc` → Docker and cloud hosts can always find it. No dependency on `node_modules` being perfectly intact on the server.

---

### Option B — No Output Path (default `node_modules`)

```prisma
generator client {
  provider = "prisma-client"
}
```

```ts
import { PrismaClient } from "@prisma/client";
```

**Use when:**

- Quick prototype or learning project
- You are 100% sure you won't use Docker
- Standard deployment where `node_modules` is always present

**Why it can break in production:**
The client lives in `node_modules/.prisma/client`. If Docker multi-stage builds don't copy `node_modules` correctly, or a cloud host cleans it, the client is gone and your app crashes at startup.

---

### Decision Table

|                           | Option A                      | Option B                                 |
| ------------------------- | ----------------------------- | ---------------------------------------- |
| Works locally             | ✅                            | ✅                                       |
| Works on Render / Railway | ✅                            | ✅                                       |
| Works in Docker           | ✅                            | ⚠️ only if node_modules copied correctly |
| Import path               | `@/generated/prisma/client`   | `@prisma/client`                         |
| Files in your src/        | Yes — `src/generated/` folder | No                                       |
| Commit to git             | ❌ gitignore it               | ❌ gitignore it                          |
| Recommended for real apps | ✅ Yes                        | ❌ Not ideal                             |

---

## 2. Prisma v7 Breaking Changes vs v6

These will catch you out if you follow old tutorials (anything before early 2026).

---

### ❌ `url` no longer goes in `schema.prisma`

**Old way (v6):**

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")   // ← no longer valid in v7
}
```

**v7 way — url goes in `prisma.config.ts`:**

```prisma
// schema.prisma
datasource db {
  provider = "postgresql"
  // no url here
}
```

```ts
// prisma.config.ts
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  datasource: {
    url: process.env.DATABASE_URL!,
  },
});
```

---

### ❌ Provider name changed

**Old (v6):**

```prisma
provider = "prisma-client-js"
```

**New (v7):**

```prisma
provider = "prisma-client"
```

---

### ❌ Import path changed (if using custom output)

**Old (v6) — always imported from here:**

```ts
import { PrismaClient } from "@prisma/client";
```

**New (v7) with custom output — import from your output path:**

```ts
import { PrismaClient } from "@/generated/prisma/client";
```

**New (v7) without custom output — still works:**

```ts
import { PrismaClient } from "@prisma/client";
```

---

### ❌ `migrate dev` is forbidden in production

Never run this on a live server. It can reset your database.

```bash
# development only
npx prisma migrate dev --name add_users_table

# production only
npx prisma migrate deploy
```

---

### ❌ `PrismaClient` now requires an adapter — zero arguments no longer works

In v7, the old Rust engine is gone. You must pass a driver adapter explicitly.

**Old (v6):**

```ts
const prisma = new PrismaClient(); // ← worked in v6
```

**New (v7) — must pass adapter:**

```ts
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });
```

Install the adapter first:

```bash
npm install @prisma/adapter-pg pg
npm install -D @types/pg
```

---

## 3. Things That Will Bite You — Full List

---

### 🔴 Forgetting `prisma generate` after schema changes

Every time you change `schema.prisma`, you must regenerate the client.
`migrate dev` does this automatically, but `db push` does not always.
When in doubt — run it manually:

```bash
npx prisma generate
```

Symptom if you forget: TypeScript says the field or model doesn't exist, even though it's in your schema.

---

### 🔴 `prisma generate` must run before `tsc` in build

If `tsc` compiles your code before the client is generated, it can't find the types and the build fails.

```json
// ✅ correct order
"build": "prisma generate && tsc"

// ❌ wrong — client may not exist yet
"build": "tsc"
```

---

### 🔴 `@types/node` must be in `dependencies` for deployment

On Render and most cloud hosts, `devDependencies` are not installed during build.
`@types/node` gives you `process`, `__dirname` etc. If it's in devDependencies, the build fails on the server.

```bash
npm install @types/node --save    # moves to dependencies
```

---

### 🔴 Multiple `PrismaClient` instances

Every `new PrismaClient()` opens a new connection pool.
If you import it in 10 files and each creates a new instance → 10 pools → DB connection limit hit.

```ts
// ❌ wrong — creating a new instance in every file
import { PrismaClient } from "@/generated/prisma/client";
const prisma = new PrismaClient({ adapter });
```

```ts
// ✅ correct — one shared instance in lib/prisma.ts, import this everywhere
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
```

The `globalThis` trick prevents hot-reload in dev from creating a new instance on every file save.

---

### 🔴 VS Code caching old types after generate

After running `prisma generate`, VS Code sometimes still shows the old types.

Fix:

1. `Ctrl + Shift + P`
2. Type `TypeScript: Restart TS Server`
3. Enter

---

### 🔴 `src/generated/` must be in `.gitignore`

Generated code should never be committed. It gets regenerated on every `prisma generate`.

```gitignore
src/generated/
```

---

### 🔴 `prisma.config.ts` outside `src/` needs to be in tsconfig `include`

`tsconfig.json` only includes `src/**/*` by default.
`prisma.config.ts` sits at the root → TypeScript ignores it → `process` not found error.

```json
{
  "include": ["src/**/*", "prisma.config.ts"]
}
```

---

### 🔴 `baseUrl` is deprecated in TypeScript 6

Don't add `baseUrl` to `tsconfig.json` — it throws a deprecation error in TS6.
Use full relative paths in `paths` instead:

```json
// ❌ old way
"baseUrl": "./",
"paths": { "@/*": ["src/*"] }

// ✅ new way — no baseUrl needed
"paths": { "@/*": ["./src/*"] }
```

---

## 4. Correct Final Setup Files

### `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```

### `prisma.config.ts`

```ts
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  datasource: {
    url: process.env.DATABASE_URL!,
  },
});
```

### `src/lib/prisma.ts`

```ts
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
```

### `package.json` scripts

```json
"scripts": {
  "dev": "nodemon",
  "build": "prisma generate && tsc",
  "start": "node dist/index.js",
  "migrate:prod": "prisma migrate deploy"
}
```

### `.gitignore`

```
node_modules/
dist/
.env
src/generated/
```

### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "es2022",
    "module": "node16",
    "moduleResolution": "node16",
    "outDir": "dist",
    "removeComments": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true,
    "types": ["node"],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*", "prisma.config.ts"],
  "exclude": ["node_modules"]
}
```

---

## 5. Setup Flow — First Time

```bash
# 1. Install core packages
npm install prisma @prisma/client @prisma/adapter-pg pg
npm install -D typescript tsx tsc-alias tsconfig-paths nodemon @types/express @types/node @types/pg

# 2. Init Prisma
npx prisma init

# 3. Set up prisma.config.ts  ← add datasource url
# 4. Set up schema.prisma     ← add provider + output + your models
# 5. Set DATABASE_URL in .env

# 6. Create tables
npx prisma migrate dev --name init

# 7. Generate client
npx prisma generate

# 8. Set up src/lib/prisma.ts ← PrismaClient with PrismaPg adapter

# 9. Test connection in src/index.ts
#    await prisma.$connect() → should log ✅ Database connected

# 10. Start coding
npm run dev
```

---

## 6. Connection Test — Verify DB is Reachable

Add this temporarily to `src/index.ts` after setting up `prisma.ts`:

```ts
import prisma from "@/lib/prisma";

async function main() {
  try {
    await prisma.$connect();
    console.log("✅ Database connected successfully");
  } catch (error) {
    console.error("❌ Database connection failed:", error);
    process.exit(1);
  }
}

main();
```

| What you see                         | Meaning                          |
| ------------------------------------ | -------------------------------- |
| `✅ Database connected successfully` | All good — proceed               |
| `password authentication failed`     | Wrong password in `DATABASE_URL` |
| `database "x" does not exist`        | Create the DB first in pgAdmin   |
| `connection refused`                 | Postgres service not running     |
| `could not translate host name`      | Wrong host in `DATABASE_URL`     |

Remove the `$connect()` test once confirmed — Prisma connects lazily on first query anyway.
