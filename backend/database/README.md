# AgriSaarthi Production Database Migrations & Backups

## 1. Initial Schema Provisioning
Run `001_init_agrisaarthi.sql` against your managed MySQL instance:

```bash
mysql -h "$MYSQL_HOST" -P "${MYSQL_PORT:-3306}" -u "$MYSQL_USER" -p < backend/database/migrations/001_init_agrisaarthi.sql
```

Note: Node.js (`backend/server/config/db.js`) also creates missing tables automatically at startup. Both Spring Boot services (`auth-service` and `farmer-service`) should share the same `MYSQL_DATABASE=agrisaarthi` environment variable in production.

## 2. Automated Backups
Set `MYSQL_PWD` in a secure cron/CI secret store and run `backup.sh`:

```bash
0 2 * * * MYSQL_HOST=... MYSQL_USER=... MYSQL_PWD=... /path/to/backend/database/backup.sh
```

## 3. Recovery / Restore
```bash
gunzip -c backups/agrisaarthi_YYYYMMDD_HHMMSS.sql.gz | mysql -h "$MYSQL_HOST" -P "${MYSQL_PORT:-3306}" -u "$MYSQL_USER" -p "$MYSQL_DATABASE"
```
