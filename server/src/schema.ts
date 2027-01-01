import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const profile = sqliteTable("profile", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  breed: text("breed"),
  dateOfBirth: text("date_of_birth"),
  sex: text("sex"),
  weightKg: text("weight_kg"),
  microchip: text("microchip"),
  notes: text("notes"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const vetInfo = sqliteTable("vet_info", {
  id: integer("id").primaryKey(),
  practiceName: text("practice_name"),
  vetName: text("vet_name"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  hours: text("hours"),
  emergencyInfo: text("emergency_info"),
  website: text("website"),
  notes: text("notes"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const vaccinations = sqliteTable("vaccinations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  dateGiven: text("date_given"),
  nextDue: text("next_due"),
  batch: text("batch"),
  givenBy: text("given_by"),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const medications = sqliteTable("medications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  category: text("category", { enum: ["medication", "flea", "tick", "worming", "other"] }).notNull().default("medication"),
  dosage: text("dosage"),
  frequency: text("frequency"),
  intervalDays: integer("interval_days"),
  lastGiven: text("last_given"),
  nextDue: text("next_due"),
  status: text("status", { enum: ["active", "paused", "finished"] }).notNull().default("active"),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const healthLogs = sqliteTable("health_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  type: text("type", { enum: ["allergy", "condition", "symptom", "vet_visit", "note"] }).notNull().default("note"),
  title: text("title").notNull(),
  description: text("description"),
  severity: text("severity", { enum: ["mild", "moderate", "severe", ""] }).notNull().default(""),
  status: text("status", { enum: ["ongoing", "monitoring", "resolved", ""] }).notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const foodItems = sqliteTable("food_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  brand: text("brand"),
  kind: text("kind", { enum: ["food", "treat", "supplement", "other"] }).notNull().default("food"),
  size: text("size"),
  quantityOnHand: text("quantity_on_hand"),
  reorderWhen: text("reorder_when"),
  lastOrdered: text("last_ordered"),
  reorderBy: text("reorder_by"),
  supplier: text("supplier"),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
