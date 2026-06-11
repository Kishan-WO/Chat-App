# Prisma + PostgreSQL CLI Cheat Sheet

---

## 🚀 Flows — What to Run & When

---

### 1️⃣ First Time Setup (Brand New Project)

```bash
# Step 1 — Install dependencies
npm install prisma @prisma/client

# Step 2 — Initialize Prisma
npx prisma init
```

**What `prisma init` does:**

- Creates a `prisma/` folder in your project root
- Inside it, creates `schema.prisma` — this is where you define all your models (tables)
- Creates a `.env` file at the root with a `DATABASE_URL` placeholder

**After running, your project looks like:**

```
my-app/
├── prisma/
│   └── schema.prisma       ← define your models here
├── .env                    ← put your DB connection string here
├── node_modules/
└── package.json
```

**Next — fill in your `.env`:**

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/mydb?schema=public"
```

**Then — define your first model in `schema.prisma`:**

```prisma
model User {
  id        Int      @id @default(autoincrement())
  name      String
  email     String   @unique
  createdAt DateTime @default(now())
}
```

**Then — create the tables in your DB:**

```bash
npx prisma migrate dev --name init
```

**Then — you're ready to use Prisma in your code:**

```js
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
```

---

### 2️⃣ You Changed Your Schema (Added / Removed a Field or Model)

```bash
# Step 1 — Edit prisma/schema.prisma (add your new field or model)

# Step 2 — Apply the change to the database
npx prisma migrate dev --name describe_your_change

# Step 3 — Prisma auto-regenerates the client (happens automatically after migrate dev)
#           But if something feels off, run manually:
npx prisma generate
```

**Example — you added an `age` field to User:**

```prisma
model User {
  id    Int    @id @default(autoincrement())
  name  String
  email String @unique
  age   Int    ← you added this
}
```

```bash
npx prisma migrate dev --name add_age_to_user
```

**What happens behind the scenes:**

1. Prisma detects what changed compared to the last migration
2. Generates a `.sql` file inside `prisma/migrations/` (e.g. `ALTER TABLE "User" ADD COLUMN "age" INTEGER`)
3. Runs that SQL against your database
4. Regenerates the Prisma Client so your code knows about the new field

---

### 3️⃣ Still Designing / Prototyping Your Schema (Frequent Changes)

```bash
# Instead of migrate dev, use db push — faster, no migration files saved
npx prisma db push
```

**What `db push` does:**

- Reads your `schema.prisma`
- Directly syncs it to the database (creates/alters/drops tables)
- Does NOT create any migration file — no history saved
- Auto-runs `prisma generate` at the end

**Use this when:**

- You're still figuring out your data model
- You're making 10 small changes and don't want 10 migration files
- It's just your local dev DB and history doesn't matter yet

**Switch to `migrate dev` when:**

- Your schema is stable enough to commit
- You're working with teammates (they need migration files to sync their DB)

---

### 4️⃣ Deploying to Production

```bash
npx prisma migrate deploy
```

**What it does:**

- Looks at `prisma/migrations/` folder
- Checks which migrations have NOT been run on the production DB yet
- Runs only those pending migrations — never re-runs already applied ones
- Does NOT generate new migrations — only applies existing ones

**Important:** Never run `migrate dev` in production. It's designed for development only and can do destructive things like resetting data.

---

### 5️⃣ Teammate Cloned Your Repo / Fresh DB

```bash
# Their DB is empty, migrations folder has all the history
npx prisma migrate dev
```

Prisma will run all migration files from scratch in order, bringing their DB up to the current state.

---

### 6️⃣ Something is Broken, Want to Start Fresh (Dev Only)

```bash
npx prisma migrate reset
```

**What it does:**

1. Drops the entire database
2. Re-creates it from scratch
3. Re-runs all migrations from the beginning
4. Re-runs seed file if you have one (`prisma/seed.js`)

**Warning:** All data is deleted. Only use in development.

---

## 📋 All CLI Commands Reference

### `npx prisma init`

Bootstraps Prisma in your project. Run once at the start.
Creates `prisma/schema.prisma` and `.env`.

---

### `npx prisma migrate dev --name <label>`

The main command you'll use day-to-day during development.

- Compares your schema to the last migration
- Generates a new `.sql` migration file
- Applies it to your dev database
- Regenerates the Prisma Client
- The `--name` label is just for you to identify the migration later (e.g. `add_posts_table`, `remove_old_field`)

---

### `npx prisma db push`

Quick sync for prototyping. No migration files, no history.
Just makes the DB match your schema right now.
Good for early-stage development. Not safe for production.

---

### `npx prisma generate`

Rebuilds the Prisma Client inside `node_modules/@prisma/client` based on your current `schema.prisma`.
You need this when:

- You edited the schema but skipped migration (rare)
- You pulled schema changes from git and didn't run migrations yet
- Autocomplete stopped working in your editor

Note: `migrate dev` and `db push` both run this automatically at the end.

---

### `npx prisma migrate deploy`

Production-only migration runner.
Runs pending migrations without generating new ones.
Safe to run in CI/CD pipelines.

---

### `npx prisma migrate reset`

Nuclear option for dev only.
Drops DB → recreates → runs all migrations → seeds data.
Use when your local DB is in a weird broken state.

---

### `npx prisma studio`

Opens a visual database browser at `http://localhost:5555`.
You can view all tables, browse records, add/edit/delete data manually.
Think of it like MongoDB Compass but built into Prisma.

```bash
npx prisma studio
# Open http://localhost:5555 in your browser
```

---

### `npx prisma db pull`

Reverse engineering command.
If you already have an existing database with tables, this reads the DB structure and writes a `schema.prisma` for you automatically.
Useful when you're adding Prisma to an existing project that already has a DB.

---

### `npx prisma validate`

Checks your `schema.prisma` for syntax errors and invalid config.
Run this if you're unsure whether your schema is correct before migrating.

---

### `npx prisma format`

Auto-formats your `schema.prisma` file (fixes indentation, spacing).
Like Prettier but for Prisma schema files.

---

## 🗺️ Full Decision Map

```
Starting a new project?
  └── npx prisma init
        └── fill .env, write schema
              └── npx prisma migrate dev --name init

Changed schema.prisma?
  ├── Still prototyping / frequent edits?
  │     └── npx prisma db push
  │
  └── Stable change, ready to commit?
        └── npx prisma migrate dev --name <what_changed>

Deploying to production?
  └── npx prisma migrate deploy

Local DB is broken / want fresh start?
  └── npx prisma migrate reset   ⚠️ deletes all data

Want to browse your data visually?
  └── npx prisma studio

Autocomplete broken or client out of sync?
  └── npx prisma generate

Adding Prisma to an existing DB?
  └── npx prisma db pull
```

---

## 📁 What the `prisma/migrations/` Folder Looks Like

Every time you run `migrate dev`, a new folder is created:

```
prisma/
└── migrations/
    ├── 20240601120000_init/
    │   └── migration.sql       ← CREATE TABLE statements
    ├── 20240602093000_add_age_to_user/
    │   └── migration.sql       ← ALTER TABLE ADD COLUMN
    └── 20240603150000_add_posts_table/
        └── migration.sql       ← CREATE TABLE posts
```

This is your database's git history. Each file is a snapshot of what changed.
Never manually edit these files.

---

## 📝 CRUD Quick Reference

> All examples use a `User` model. Replace with your model name.

---

### Find

```js
// Get all records
await prisma.user.findMany();

// Get all with a filter
await prisma.user.findMany({
  where: { name: "Alice" },
});

// Get all — filter, sort, limit
await prisma.user.findMany({
  where: { age: { gte: 18 } }, // age >= 18
  orderBy: { createdAt: "desc" },
  take: 10, // limit 10
  skip: 20, // offset 20 (for pagination)
});

// Get one by unique field (throws if not found)
await prisma.user.findUnique({
  where: { id: 1 },
});

// Get one by unique field (returns null if not found)
await prisma.user.findFirst({
  where: { email: "alice@gmail.com" },
});
```

---

### Create

```js
// Create one record
await prisma.user.create({
  data: {
    name: "Alice",
    email: "alice@gmail.com",
  },
});

// Create many records at once
await prisma.user.createMany({
  data: [
    { name: "Alice", email: "alice@gmail.com" },
    { name: "Bob", email: "bob@gmail.com" },
  ],
});
```

---

### Update

```js
// Update one record by unique field
await prisma.user.update({
  where: { id: 1 },
  data: { name: "Bob" },
});

// Update many records matching a filter
await prisma.user.updateMany({
  where: { age: { lt: 18 } }, // age < 18
  data: { isMinor: true },
});

// Upsert — update if exists, create if not
await prisma.user.upsert({
  where: { email: "alice@gmail.com" },
  update: { name: "Alice Updated" },
  create: { name: "Alice", email: "alice@gmail.com" },
});
```

---

### Delete

```js
// Delete one record by unique field
await prisma.user.delete({
  where: { id: 1 },
});

// Delete many records matching a filter
await prisma.user.deleteMany({
  where: { isMinor: true },
});

// Delete ALL records in a table
await prisma.user.deleteMany();
```

---

### Relations — Include (Join)

```js
// Include related records (like SQL JOIN)
await prisma.user.findMany({
  include: { posts: true }, // fetch user + all their posts
});

// Nested include
await prisma.user.findMany({
  include: {
    posts: {
      include: { comments: true }, // user → posts → comments
    },
  },
});

// Select only specific fields
await prisma.user.findMany({
  select: {
    id: true,
    name: true, // only return id and name
    posts: { select: { title: true } },
  },
});
```

---

### Useful Where Filters

```js
// Equals (default)
where: { name: 'Alice' }

// Not equal
where: { name: { not: 'Alice' } }

// Greater than / less than
where: { age: { gt: 18 } }       // >  18
where: { age: { gte: 18 } }      // >= 18
where: { age: { lt: 65 } }       // <  65
where: { age: { lte: 65 } }      // <= 65

// Between
where: { age: { gte: 18, lte: 65 } }

// In a list
where: { id: { in: [1, 2, 3] } }

// Contains (like SQL LIKE '%text%')
where: { name: { contains: 'ali' } }

// Starts with / ends with
where: { email: { startsWith: 'admin' } }
where: { email: { endsWith: '@gmail.com' } }

// AND / OR
where: {
  AND: [{ age: { gte: 18 } }, { isActive: true }]
}
where: {
  OR: [{ name: 'Alice' }, { name: 'Bob' }]
}
```

---

### Count & Aggregate

```js
// Count records
await prisma.user.count();
await prisma.user.count({ where: { isActive: true } });

// Aggregate
await prisma.user.aggregate({
  _avg: { age: true },
  _max: { age: true },
  _min: { age: true },
  _sum: { age: true },
  _count: true,
});
```
