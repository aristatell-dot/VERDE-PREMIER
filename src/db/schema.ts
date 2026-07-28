import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";

export const documents = pgTable("documents", {
  path: text("path").primaryKey(),
  collectionPath: text("collection_path").notNull(),
  data: jsonb("data").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
