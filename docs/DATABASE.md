# Database Guide (Backups & Migrations)

This guide covers backing up, restoring, and safely updating the PostgreSQL database for Kaminari.

---

## 1. Backups

Backups are stored in `kaminari-server/backups/` in PostgreSQL custom format (`.dump`). Only the last 14 backups are kept automatically.

### Run a manual backup (Windows PowerShell)

From inside `kaminari-server`:

```powershell
powershell -ExecutionPolicy Bypass -File "scripts\backup.ps1"
```

### Run a manual backup (Linux)

```bash
bash "scripts/backup.sh"
```

### Schedule automatic daily backups on Windows (Task Scheduler)

1. Open **Task Scheduler** -> **Create Basic Task...**
2. Name it `Kaminari Daily Backup`, choose **Daily** (for example at `03:00`).
3. Action: **Start a program**
   - Program/script: `powershell.exe`
   - Add arguments: `-NoProfile -ExecutionPolicy Bypass -File "C:\path\to\kaminari\kaminari-server\scripts\backup.ps1"`
4. Finish and test by right-clicking the task -> **Run**.

*(On Linux, add a cron job with `crontab -e`: `0 3 * * * bash "/path/to/kaminari/kaminari-server/scripts/backup.sh"`)*

---

## 2. Restoring from a backup

1. Stop the Kaminari server.
2. Restore into your database (example with a fresh or target database):

```powershell
pg_restore -c --if-exists -d "postgresql://postgres:YOUR_PASSWORD@localhost:5432/kaminari" "backups\kaminari-YYYYMMDD-HHMMSS.dump"
```

*(If restoring into a brand-new empty database, drop the `-c --if-exists` flags and create the database first with `createdb`.)*

3. Start the Kaminari server again.

---

## 3. Migrations (Drizzle)

Do **not** use `drizzle-kit push` anymore — it can drop data on risky changes. Use migrations instead:

### On a fresh database (new host PC)

```powershell
npm run db:migrate
```

### After changing `src/schema.ts`

1. Back up the database first!
2. Generate a new SQL migration file:

```powershell
npm run db:generate
```

3. Read the new `.sql` file inside `kaminari-server/drizzle/` to make sure there are no unwanted `DROP` statements.
4. Apply the migration:

```powershell
npm run db:migrate
```

### Note for an existing database created earlier with `db:push`

If your database already had all tables before `drizzle/` existed, a fresh `npm run db:migrate` will try to run the baseline `0000_*.sql` `CREATE TABLE` statements and stop because the tables already exist.

To mark the baseline as already applied on an existing database:
1. Make sure the case-insensitive username index exists (after checking for duplicate usernames):
   ```sql
   CREATE UNIQUE INDEX IF NOT EXISTS "users_username_lower_idx" ON "users" USING btree (lower("username"));
   ```
2. Or start clean on the Windows host PC (if moving from dev) by creating a fresh database and running `npm run db:migrate`.
