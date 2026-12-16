import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/** Na primeira fase só existe a redatora. O enum já prepara a entrada de outros papéis. */
export const userRole = pgEnum("user_role", ["admin"]);
export const articleStatus = pgEnum("article_status", ["rascunho", "publicada"]);

const SLUG_PATTERN = "^[a-z0-9]+(-[a-z0-9]+)*$";

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
};

export const users = pgTable(
  "users",
  {
    id: uuid().primaryKey().defaultRandom(),
    email: text().notNull().unique(),
    passwordHash: text().notNull(),
    name: text().notNull(),
    role: userRole().notNull().default("admin"),
    createdAt: timestamps.createdAt,
  },
  (t) => [check("users_email_lowercase", sql`${t.email} = lower(${t.email})`)],
);

export const articles = pgTable(
  "articles",
  {
    id: uuid().primaryKey().defaultRandom(),
    title: text().notNull(),
    slug: text().notNull().unique(),
    summary: text().notNull(),
    body: text().notNull(),
    coverUrl: text(),
    authorId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    status: articleStatus().notNull().default("rascunho"),
    publishedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check("articles_slug_format", sql`${t.slug} ~ ${sql.raw(`'${SLUG_PATTERN}'`)}`),
    check(
      "articles_published_has_date",
      sql`${t.status} <> 'publicada' or ${t.publishedAt} is not null`,
    ),
    index("articles_public_listing_idx").on(t.status, t.publishedAt.desc()),
  ],
);

/** O id da sessão é o hash SHA-256 (hex) do token. O token puro nunca é gravado. */
export const sessions = pgTable(
  "sessions",
  {
    id: text().primaryKey(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamps.createdAt,
  },
  (t) => [
    check("sessions_id_is_sha256_hex", sql`${t.id} ~ '^[0-9a-f]{64}$'`),
    index("sessions_user_idx").on(t.userId),
  ],
);

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    ip: text().notNull(),
    email: text().notNull(),
    success: boolean().notNull(),
    createdAt: timestamps.createdAt,
  },
  (t) => [
    index("login_attempts_ip_idx").on(t.ip, t.createdAt),
    index("login_attempts_email_idx").on(t.email, t.createdAt),
  ],
);

export type User = typeof users.$inferSelect;
export type Article = typeof articles.$inferSelect;
export type ArticleStatus = (typeof articleStatus.enumValues)[number];
export type Session = typeof sessions.$inferSelect;
