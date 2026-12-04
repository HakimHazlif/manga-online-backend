# Data Migration: MySQL to PostgreSQL

## Table of Contents

- [Overview](#overview)
- [The Two Databases](#the-two-databases)
- [Migration Flow](#migration-flow)
- [Step 1: Seed the MySQL Database](#step-1-seed-the-mysql-database)
  - [How `uploadToDatabase.ts` Works](#how-uploadtodatabasets-works)
  - [Seed Order](#seed-order)
- [Step 2: Migrate to PostgreSQL](#step-2-migrate-to-postgresql)
  - [Prerequisites](#prerequisites)
  - [Running the Migration](#running-the-migration)
  - [The Id Maps](#the-id-maps)
  - [Migration Order](#migration-order)
  - [How `migrateModel` Works](#how-migratemodel-works)
  - [Describing a Table: the `fields` Object](#describing-a-table-the-fields-object)
  - [Examples](#examples)
- [Adding a Migration for a New Table](#adding-a-migration-for-a-new-table)
- [Verifying the Result](#verifying-the-result)
- [Known Limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [Summary](#summary)

## Overview

This project is a refactoring of an older website whose data lives in a **MySQL** database. The new application uses **PostgreSQL** (through Prisma), and every primary key changes from an auto-increment integer to a **UUID**. The migration therefore has to do two things:

1. copy the legacy data from MySQL to PostgreSQL, and
2. replace every integer id (and every foreign key that points to it) with a UUID.

It runs in two steps, each with its own script:

| Step | Script                                     | npm script             | What it does                                        |
| ---- | ------------------------------------------ | ---------------------- | --------------------------------------------------- |
| 1    | `database/uploadToDatabase.ts`             | `npm run seed:mysql`   | Loads the legacy SQL files into the MySQL container |
| 2    | `src/adapters/prisma/migration/migrate.ts` | `npm run migrate:uuid` | Reads MySQL and writes PostgreSQL with new UUIDs    |

## The Two Databases

| Database   | Container            | Role                                                                                                 |
| ---------- | -------------------- | ---------------------------------------------------------------------------------------------------- |
| MySQL      | `manga_online_mysql` | **Source** of the legacy data. It is only read during the migration; the application does not use it |
| PostgreSQL | `manga_online`       | **Target** and the application's database (accessed with Prisma), with UUID primary keys             |

Both containers are defined in `docker-compose.yml` (see the Docker Setup section of the README).

## Migration Flow

```mermaid
graph LR
    A[Legacy SQL files<br/>database/createsAndInserts] -->|npm run seed:mysql| B[(MySQL<br/>legacy data, integer ids)]
    B -->|npm run migrate:uuid| C[migrate.ts]
    C -->|new UUID per row<br/>id maps for foreign keys| D[(PostgreSQL<br/>UUID ids)]
```

The migration is meant to be run **outside production**, once, on an empty PostgreSQL database.

## Step 1: Seed the MySQL Database

Starts from the legacy SQL files in `database/createsAndInserts/` and loads them into MySQL:

```bash
docker compose up -d mysql
npm run seed:mysql

# after a failed run, start again from an empty database
npm run seed:mysql -- --clean
```

### How `uploadToDatabase.ts` Works

1. Connects to MySQL with `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD` and `MYSQL_DATABASE` from `.env`. `multipleStatements` is enabled, so one SQL file can contain many statements.
2. Turns foreign key checks off (`SET FOREIGN_KEY_CHECKS = 0`), so tables can be loaded without worrying about every dependency.
3. With the `--clean` option, first drops every table of the database, so the seed starts from an empty database.
4. Reads and executes the SQL files **one by one, in a fixed order**, logging each file (`🚀 Executing`, `✅ Success`).
5. On an error it prints a message and exits with a **non-zero exit code**.
6. Always turns the foreign key checks back on and closes the connection.

The script does **not** use a transaction. The SQL files contain DDL statements (`CREATE TABLE`, ...), which MySQL commits implicitly, so a transaction could not undo them. After a failed run the database may be partially populated: run `npm run seed:mysql -- --clean` to start over. Use `--clean` with care, because it drops every table of `MYSQL_DATABASE`.

### Seed Order

The files are executed in the following order. Reference tables come first, then the tables that depend on them:

| #   | File                  | #   | File                 |
| --- | --------------------- | --- | -------------------- |
| 1   | `author.sql`          | 11  | `author_manga.sql`   |
| 2   | `category.sql`        | 12  | `category_manga.sql` |
| 3   | `status.sql`          | 13  | `chapter.sql`        |
| 4   | `comictype.sql`       | 14  | `page.sql`           |
| 5   | `roles.sql`           | 15  | `ratings.sql`        |
| 6   | `permissions.sql`     | 16  | `bookmarks.sql`      |
| 7   | `permission_role.sql` | 17  | `favorites.sql`      |
| 8   | `users.sql`           | 18  | `comment.sql`        |
| 9   | `manga.sql`           | 19  | `reaction.sql`       |
| 10  | `posts.sql`           |     |                      |

Some legacy tables (for example jobs, queues, reminders, menus, options, notifications, `page_cms` and `throttle`) are listed in comments inside the script but are **not** loaded. The trigger files (`database/triggers/`) are also commented out.

## Step 2: Migrate to PostgreSQL

### Prerequisites

- The `mysql` and `postgres` containers are running and healthy.
- MySQL contains the legacy data (Step 1).
- The PostgreSQL schema exists: the Prisma migrations have been applied (`npm run migrate:dev -- <name>`, or `npx prisma migrate deploy`).
- The PostgreSQL database is **empty**.
- `.env` contains the `MYSQL_*` variables (the same as Step 1) and `DATABASE_URL`.

### Running the Migration

```bash
npm run migrate:uuid
```

For every table the script prints a line when it starts and when it ends:

```
Migrating author...
author migrated: 1250
Migrating status...
...
Migration completed
```

### The Id Maps

A foreign key must point to the **new** UUID of the parent row, so while migrating a table the script remembers which UUID each old id received. These memory maps (`Map<number, string>`: old MySQL id → new UUID) live in `mapsRegistry`:

| Map             | Filled by the migration of | Used by                                                           |
| --------------- | -------------------------- | ----------------------------------------------------------------- |
| `authorMap`     | authors                    | author-manga                                                      |
| `statusMap`     | status                     | mangas                                                            |
| `comicTypeMap`  | comic types                | mangas                                                            |
| `categoryMap`   | categories                 | category-manga                                                    |
| `permissionMap` | permissions                | permission-roles                                                  |
| `roleMap`       | roles                      | permission-roles, users                                           |
| `userMap`       | users                      | mangas, posts, chapters, ratings, bookmarks                       |
| `mangaMap`      | mangas                     | author-manga, category-manga, posts, chapters, ratings, bookmarks |
| `chapterMap`    | chapters                   | pages, bookmarks                                                  |

The maps exist only in memory while the script runs. They are not saved anywhere.

### Migration Order

A table can only be migrated after the tables its foreign keys point to. `migrate.ts` therefore runs the steps in this order:

| #   | Step                     | MySQL table       | Creates map     | Needs maps                             |
| --- | ------------------------ | ----------------- | --------------- | -------------------------------------- |
| 1   | `migrateAuthors`         | `author`          | `authorMap`     |                                        |
| 2   | `migrateStatus`          | `status`          | `statusMap`     |                                        |
| 3   | `migrateComicTypes`      | `comictype`       | `comicTypeMap`  |                                        |
| 4   | `migrateCategories`      | `category`        | `categoryMap`   |                                        |
| 5   | `migratePermissions`     | `permissions`     | `permissionMap` |                                        |
| 6   | `migrateRoles`           | `roles`           | `roleMap`       |                                        |
| 7   | `migratePermissionRoles` | `permission_role` |                 | `roleMap`, `permissionMap`             |
| 8   | `migrateUsers`           | `users`           | `userMap`       | `roleMap`                              |
| 9   | `migrateMangas`          | `manga`           | `mangaMap`      | `statusMap`, `comicTypeMap`, `userMap` |
| 10  | `migrateAuthorMangas`    | `author_manga`    |                 | `mangaMap`, `authorMap`                |
| 11  | `migrateCategoryMangas`  | `category_manga`  |                 | `mangaMap`, `categoryMap`              |
| 12  | `migratePosts`           | `posts`           |                 | `userMap`, `mangaMap`                  |
| 13  | `migrateChapters`        | `chapter`         | `chapterMap`    | `mangaMap`, `userMap`                  |
| 14  | `migratePages`           | `page`            |                 | `chapterMap`                           |
| 15  | `migrateRatings`         | `ratings`         |                 | `userMap`, `mangaMap`                  |
| 16  | `migrateBookmarks`       | `bookmarks`       |                 | `mangaMap`, `userMap`, `chapterMap`    |

The last three seeded tables (`favorites`, `comment` and `reaction`) do not exist in the old website, so they have no legacy data and no migration step.

Every step is a small function that receives the MySQL connection, the Prisma client, the maps it needs, and delegates the work to `migrateModel`.

### How `migrateModel` Works

`migrateModel` (in `common.ts`) is the generic engine that every step uses.

| Parameter   | Description                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------------- |
| `mysql`     | The MySQL connection                                                                            |
| `create`    | A function that inserts a batch into PostgreSQL, normally `prisma.<model>.createMany`           |
| `modelMap`  | Optional. The map to fill with `old id → new UUID` (only for tables that other tables point to) |
| `tableName` | The MySQL table to read                                                                         |
| `fields`    | Describes which columns to read and how each one becomes a PostgreSQL field                     |

The algorithm:

```mermaid
graph TD
    A[SELECT the listed columns FROM the MySQL table] --> B[For each row: generate a new UUID]
    B --> C[Build the new record field by field]
    C --> D[Remember old id and new UUID in modelMap]
    D --> E[Add the record to the batch]
    E --> F{Batch has 2000 records?}
    F -->|yes| G[create - insert the batch, then clear it]
    F -->|no| H[Next row]
    G --> H
    H -->|rows left| B
    H -->|no rows left| I[Insert the last partial batch]
```

For each field of a row the engine applies one of these rules, in this order:

| Rule        | When it applies                      | Result                                                                                                                                                                 |
| ----------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New id      | The target field is `id`             | The newly generated UUID                                                                                                                                               |
| Foreign key | The field has a `foreignMap`         | `null` stays `null`; otherwise the parent's new UUID from the map. A missing parent **stops the migration** with an error that names the table, the row and the column |
| Transform   | The field has a `transform` function | The function's return value                                                                                                                                            |
| Copy        | none of the above                    | The value is copied unchanged                                                                                                                                          |

Rows are inserted in batches of **2000** with `createMany`, which keeps memory use and the number of queries under control.

### Describing a Table: the `fields` Object

Each key of `fields` is a **MySQL column**; its value describes the PostgreSQL side:

```ts
fields: {
  created_at: { field: 'createdAt' },                              // rename only
  manga_id:   { field: 'mangaId', foreignMap: mangaMap },          // old id -> new UUID
  hot:        { field: 'hot', transform: (v) => Boolean(v) }       // convert the value
}
```

| Property     | Required | Meaning                                                                                   |
| ------------ | -------- | ----------------------------------------------------------------------------------------- |
| `field`      | yes      | The name of the field in the Prisma model (MySQL `snake_case` becomes Prisma `camelCase`) |
| `foreignMap` | no       | The id map of the parent table; the value is replaced by the parent's UUID                |
| `transform`  | no       | A function that converts the MySQL value (booleans, enums, ...)                           |

Only the columns listed in `fields` are read and migrated. A column that is not listed is dropped.

### Examples

The existing steps show the common situations:

| Step                    | What it demonstrates                                                                                                                                                                                                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `migrateAuthors`        | The simplest table: `id` plus plain columns renamed to camelCase; fills `authorMap`                                                                                                                                                                                                 |
| `migrateMangas`         | Foreign keys to three parents (`statusMap`, `comicTypeMap`, `userMap`), `Boolean` transforms, fills `mangaMap`                                                                                                                                                                      |
| `migrateAuthorMangas`   | A **junction table** without an `id`: it only has foreign keys, plus a `transform` that turns the legacy `type` value into the `Author` / `Artist` enum                                                                                                                             |
| `migrateCategoryMangas` | A pure junction table with two foreign keys                                                                                                                                                                                                                                         |
| `migrateBookmarks`      | A `transform` that maps the legacy status text (`reading`, `completed`, `on_hold`, `planned`) to the PostgreSQL enum (`Reading`, `Completed`, `OnHold`, `Planned`); an unknown value becomes `OnHold` and is reported in a warning once the table is migrated (see `enumTransform`) |

A typical step looks like this:

```ts
export async function migrateAuthors({
  mysql,
  prisma,
  authorMap
}: {
  mysql: Connection
  prisma: PrismaClient
  authorMap: ModelMap
}) {
  return await migrateModel({
    mysql,
    create: (args) => prisma.author.createMany(args),
    modelMap: authorMap,
    tableName: 'author',
    fields: {
      id: { field: 'id' },
      name: { field: 'name' },
      created_at: { field: 'createdAt' },
      updated_at: { field: 'updatedAt' }
    }
  })
}
```

## Adding a Migration for a New Table

1. **Create the step file**, for example `migrateFavorites.ts`, next to the others in `src/adapters/prisma/migration/`. Copy a similar step: a table with a parent and no `id` (like `migrateCategoryMangas`) for a junction table, or `migrateMangas` for a table with its own id.
2. **List the columns** in `fields`: rename each one to the Prisma field, add `foreignMap` for every foreign key and `transform` for values that change shape.
3. **Add a map** to `mapsRegistry` (a new key in the list in `migrate.ts`) **only if other tables point to the new table**, and pass it as `modelMap`.
4. **Call the step in `migrate.ts`** after the steps that create the maps it needs, passing them in `foreignKeys`.
5. **Run the migration** on an empty database and check the result (see below).

## Verifying the Result

After `Migration completed`:

| Check                 | How                                                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Row counts            | Compare `SELECT COUNT(*)` of each table in MySQL and PostgreSQL. The logged `<table> migrated: N` lines give the MySQL side                                                    |
| Foreign key integrity | Sample records through the API or `npm run docker:postgres:exec` and check that related data (a manga with its chapters, pages, author) is complete                            |
| Enums and booleans    | Check the distinct values of the columns that have a `transform` (for example bookmark `status`), and read any `⚠️` warning about unknown values that were mapped to a default |
| Ids                   | Every `id` is a UUID, and every foreign key points to an existing row                                                                                                          |

## Known Limitations

- **Not transactional on the PostgreSQL side.** Each batch is inserted on its own. If the migration stops in the middle, PostgreSQL keeps the rows that were already inserted. Clear the database before trying again.
- **Not repeatable.** Every run generates new random UUIDs and the maps are kept in memory only, so running the script twice on the same database creates duplicates or violates unique constraints.
- **Strict about orphans.** A row whose parent does not exist (a chapter whose manga was deleted) stops the whole migration. Legacy data often contains such rows.
- **Whole tables are read into memory** (`SELECT ... FROM table`). This is acceptable for a one-time migration outside production, but it is not meant for very large tables.
- **Foreign key checks are off during the MySQL seed**, so the legacy data itself may contain broken references (see the previous point).

## Troubleshooting

| Symptom                                                                  | Cause and fix                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<table> <id> was not migrated. <column> with value <n> has been failed` | The row points to a parent that is missing in MySQL, or the parent step did not run before this one. Check the order, then look for orphans in MySQL (`LEFT JOIN` the parent and filter the rows where it is `NULL`) and fix or delete them |
| Unique constraint error (`P2002`) when running again                     | The target database is not empty. Clear it and run again                                                                                                                                                                                    |
| `Connection refused` to MySQL or PostgreSQL                              | The container is not running, or `MYSQL_HOST` / `MYSQL_PORT` / `DATABASE_URL` use a wrong host or port (see the host ports in the Docker Setup section)                                                                                     |
| A `table ... doesn't exist` error from Prisma                            | The Prisma migrations were not applied to PostgreSQL yet                                                                                                                                                                                    |
| `Table '...' doesn't exist` from MySQL                                   | The seed (Step 1) did not finish, or a SQL file is missing from `database/createsAndInserts/`                                                                                                                                               |
| The script ends without `Migration completed`                            | It stopped on an error: it prints `❌ Migration failed` followed by the error and exits with a non-zero code. The migration is partial (see Known Limitations)                                                                              |

## Summary

- MySQL holds the legacy data and is only the source; PostgreSQL is the application's database.
- `npm run seed:mysql` loads the legacy SQL files into MySQL in a fixed order.
- `npm run migrate:uuid` copies every table to PostgreSQL, giving each row a new UUID and rewriting foreign keys through in-memory id maps.
- All the steps use the generic `migrateModel`, described by a `fields` object; a new table needs a small step file and a call in `migrate.ts`, in dependency order.
- Run it once, outside production, on an empty PostgreSQL database, and verify the counts afterwards.
