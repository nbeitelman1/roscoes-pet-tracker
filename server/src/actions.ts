import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const okResponse = z.object({ ok: z.literal(true) });
const idResponse = z.object({ id: z.number() });

const profileShape = z.object({
  name: z.string(),
  breed: z.string().nullable(),
  dateOfBirth: z.string().nullable(),
  sex: z.string().nullable(),
  weightKg: z.string().nullable(),
  microchip: z.string().nullable(),
  notes: z.string().nullable(),
});

const vetShape = z.object({
  practiceName: z.string().nullable(),
  vetName: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  address: z.string().nullable(),
  hours: z.string().nullable(),
  emergencyInfo: z.string().nullable(),
  website: z.string().nullable(),
  notes: z.string().nullable(),
});

const vaccShape = z.object({
  id: z.number(),
  name: z.string(),
  dateGiven: z.string().nullable(),
  nextDue: z.string().nullable(),
  batch: z.string().nullable(),
  givenBy: z.string().nullable(),
  notes: z.string().nullable(),
});

const medShape = z.object({
  id: z.number(),
  name: z.string(),
  category: z.enum(["medication", "flea", "tick", "worming", "other"]),
  dosage: z.string().nullable(),
  frequency: z.string().nullable(),
  intervalDays: z.number().nullable(),
  lastGiven: z.string().nullable(),
  nextDue: z.string().nullable(),
  status: z.enum(["active", "paused", "finished"]),
  notes: z.string().nullable(),
});

const healthShape = z.object({
  id: z.number(),
  date: z.string(),
  type: z.enum(["allergy", "condition", "symptom", "vet_visit", "note"]),
  title: z.string(),
  description: z.string().nullable(),
  severity: z.string(),
  status: z.string(),
});

const foodShape = z.object({
  id: z.number(),
  name: z.string(),
  brand: z.string().nullable(),
  kind: z.enum(["food", "treat", "supplement", "other"]),
  size: z.string().nullable(),
  quantityOnHand: z.string().nullable(),
  reorderWhen: z.string().nullable(),
  lastOrdered: z.string().nullable(),
  reorderBy: z.string().nullable(),
  supplier: z.string().nullable(),
  notes: z.string().nullable(),
});

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const Actions = {
  getState: defineAction({
    description: "Returns Roscoe's full tracker: profile, vet, vaccinations, medications, health log, and food items.",
    request: z.object({}),
    response: z.object({
      profile: profileShape,
      vet: vetShape,
      vaccinations: z.array(vaccShape),
      medications: z.array(medShape),
      healthLogs: z.array(healthShape),
      foodItems: z.array(foodShape),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [prof] = await db.select().from(schema.profile).where(eq(schema.profile.id, 1));
      const [vet] = await db.select().from(schema.vetInfo).where(eq(schema.vetInfo.id, 1));
      const vaccs = await db.select().from(schema.vaccinations).orderBy(asc(schema.vaccinations.nextDue));
      const meds = await db.select().from(schema.medications).orderBy(asc(schema.medications.nextDue));
      const logs = await db.select().from(schema.healthLogs).orderBy(desc(schema.healthLogs.date), desc(schema.healthLogs.id));
      const foods = await db.select().from(schema.foodItems).orderBy(asc(schema.foodItems.reorderBy));
      return {
        profile: {
          name: prof?.name ?? "Roscoe",
          breed: prof?.breed ?? null,
          dateOfBirth: prof?.dateOfBirth ?? null,
          sex: prof?.sex ?? null,
          weightKg: prof?.weightKg ?? null,
          microchip: prof?.microchip ?? null,
          notes: prof?.notes ?? null,
        },
        vet: {
          practiceName: vet?.practiceName ?? null,
          vetName: vet?.vetName ?? null,
          phone: vet?.phone ?? null,
          email: vet?.email ?? null,
          address: vet?.address ?? null,
          hours: vet?.hours ?? null,
          emergencyInfo: vet?.emergencyInfo ?? null,
          website: vet?.website ?? null,
          notes: vet?.notes ?? null,
        },
        vaccinations: vaccs.map((v) => ({ id: v.id, name: v.name, dateGiven: v.dateGiven, nextDue: v.nextDue, batch: v.batch, givenBy: v.givenBy, notes: v.notes })),
        medications: meds.map((m) => ({ id: m.id, name: m.name, category: m.category, dosage: m.dosage, frequency: m.frequency, intervalDays: m.intervalDays, lastGiven: m.lastGiven, nextDue: m.nextDue, status: m.status, notes: m.notes })),
        healthLogs: logs.map((l) => ({ id: l.id, date: l.date, type: l.type, title: l.title, description: l.description, severity: l.severity, status: l.status })),
        foodItems: foods.map((f) => ({ id: f.id, name: f.name, brand: f.brand, kind: f.kind, size: f.size, quantityOnHand: f.quantityOnHand, reorderWhen: f.reorderWhen, lastOrdered: f.lastOrdered, reorderBy: f.reorderBy, supplier: f.supplier, notes: f.notes })),
      };
    },
  }),

  updateProfile: defineAction({
    description: "Updates Roscoe's profile details.",
    request: z.object({
      name: z.string().min(1),
      breed: z.string().nullable().optional(),
      dateOfBirth: z.string().nullable().optional(),
      sex: z.string().nullable().optional(),
      weightKg: z.string().nullable().optional(),
      microchip: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const vals = {
        name: args.name,
        breed: args.breed ?? null,
        dateOfBirth: args.dateOfBirth ?? null,
        sex: args.sex ?? null,
        weightKg: args.weightKg ?? null,
        microchip: args.microchip ?? null,
        notes: args.notes ?? null,
        updatedAt: new Date(),
      };
      await db.insert(schema.profile).values({ id: 1, ...vals }).onConflictDoUpdate({ target: schema.profile.id, set: vals });
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  updateVet: defineAction({
    description: "Updates the vet practice and contact details.",
    request: z.object({
      practiceName: z.string().nullable().optional(),
      vetName: z.string().nullable().optional(),
      phone: z.string().nullable().optional(),
      email: z.string().nullable().optional(),
      address: z.string().nullable().optional(),
      hours: z.string().nullable().optional(),
      emergencyInfo: z.string().nullable().optional(),
      website: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const vals = {
        practiceName: args.practiceName ?? null,
        vetName: args.vetName ?? null,
        phone: args.phone ?? null,
        email: args.email ?? null,
        address: args.address ?? null,
        hours: args.hours ?? null,
        emergencyInfo: args.emergencyInfo ?? null,
        website: args.website ?? null,
        notes: args.notes ?? null,
        updatedAt: new Date(),
      };
      await db.insert(schema.vetInfo).values({ id: 1, ...vals }).onConflictDoUpdate({ target: schema.vetInfo.id, set: vals });
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  saveVaccination: defineAction({
    description: "Creates or updates a vaccination record.",
    request: z.object({
      id: z.number().nullable().optional(),
      name: z.string().min(1),
      dateGiven: z.string().nullable().optional(),
      nextDue: z.string().nullable().optional(),
      batch: z.string().nullable().optional(),
      givenBy: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
    }),
    response: idResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const vals = { name: args.name, dateGiven: args.dateGiven ?? null, nextDue: args.nextDue ?? null, batch: args.batch ?? null, givenBy: args.givenBy ?? null, notes: args.notes ?? null };
      if (args.id) {
        await db.update(schema.vaccinations).set(vals).where(eq(schema.vaccinations.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [row] = await db.insert(schema.vaccinations).values(vals).returning({ id: schema.vaccinations.id });
      ctx.invalidateQueries();
      return { id: row!.id };
    },
  }),

  deleteVaccination: defineAction({
    description: "Deletes a vaccination record.",
    request: z.object({ id: z.number() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.vaccinations).where(eq(schema.vaccinations.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  saveMedication: defineAction({
    description: "Creates or updates a medication or treatment cycle.",
    request: z.object({
      id: z.number().nullable().optional(),
      name: z.string().min(1),
      category: z.enum(["medication", "flea", "tick", "worming", "other"]),
      dosage: z.string().nullable().optional(),
      frequency: z.string().nullable().optional(),
      intervalDays: z.number().int().positive().nullable().optional(),
      lastGiven: z.string().nullable().optional(),
      nextDue: z.string().nullable().optional(),
      status: z.enum(["active", "paused", "finished"]),
      notes: z.string().nullable().optional(),
    }),
    response: idResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      let nextDue = args.nextDue ?? null;
      // Auto-compute next due from last given + interval when not explicitly set
      if (!nextDue && args.lastGiven && args.intervalDays) {
        nextDue = addDays(args.lastGiven, args.intervalDays);
      }
      const vals = { name: args.name, category: args.category, dosage: args.dosage ?? null, frequency: args.frequency ?? null, intervalDays: args.intervalDays ?? null, lastGiven: args.lastGiven ?? null, nextDue, status: args.status, notes: args.notes ?? null };
      if (args.id) {
        await db.update(schema.medications).set(vals).where(eq(schema.medications.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [row] = await db.insert(schema.medications).values(vals).returning({ id: schema.medications.id });
      ctx.invalidateQueries();
      return { id: row!.id };
    },
  }),

  deleteMedication: defineAction({
    description: "Deletes a medication or treatment record.",
    request: z.object({ id: z.number() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.medications).where(eq(schema.medications.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  markMedicationGiven: defineAction({
    description: "Marks a treatment as given today and advances its next due date by its cycle.",
    request: z.object({ id: z.number(), date: z.string() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const [med] = await db.select().from(schema.medications).where(eq(schema.medications.id, args.id));
      if (!med) return { ok: true as const };
      const nextDue = med.intervalDays ? addDays(args.date, med.intervalDays) : med.nextDue;
      await db.update(schema.medications).set({ lastGiven: args.date, nextDue }).where(eq(schema.medications.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  saveHealthLog: defineAction({
    description: "Creates or updates an allergy / condition health log entry.",
    request: z.object({
      id: z.number().nullable().optional(),
      date: z.string().min(1),
      type: z.enum(["allergy", "condition", "symptom", "vet_visit", "note"]),
      title: z.string().min(1),
      description: z.string().nullable().optional(),
      severity: z.string().optional(),
      status: z.string().optional(),
    }),
    response: idResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const vals = { date: args.date, type: args.type, title: args.title, description: args.description ?? null, severity: (args.severity ?? "") as "" | "mild" | "moderate" | "severe", status: (args.status ?? "") as "" | "ongoing" | "monitoring" | "resolved" };
      if (args.id) {
        await db.update(schema.healthLogs).set(vals).where(eq(schema.healthLogs.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [row] = await db.insert(schema.healthLogs).values(vals).returning({ id: schema.healthLogs.id });
      ctx.invalidateQueries();
      return { id: row!.id };
    },
  }),

  deleteHealthLog: defineAction({
    description: "Deletes a health log entry.",
    request: z.object({ id: z.number() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.healthLogs).where(eq(schema.healthLogs.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  saveFoodItem: defineAction({
    description: "Creates or updates a food or treat reorder item.",
    request: z.object({
      id: z.number().nullable().optional(),
      name: z.string().min(1),
      brand: z.string().nullable().optional(),
      kind: z.enum(["food", "treat", "supplement", "other"]),
      size: z.string().nullable().optional(),
      quantityOnHand: z.string().nullable().optional(),
      reorderWhen: z.string().nullable().optional(),
      lastOrdered: z.string().nullable().optional(),
      reorderBy: z.string().nullable().optional(),
      supplier: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
    }),
    response: idResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const vals = { name: args.name, brand: args.brand ?? null, kind: args.kind, size: args.size ?? null, quantityOnHand: args.quantityOnHand ?? null, reorderWhen: args.reorderWhen ?? null, lastOrdered: args.lastOrdered ?? null, reorderBy: args.reorderBy ?? null, supplier: args.supplier ?? null, notes: args.notes ?? null };
      if (args.id) {
        await db.update(schema.foodItems).set(vals).where(eq(schema.foodItems.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [row] = await db.insert(schema.foodItems).values(vals).returning({ id: schema.foodItems.id });
      ctx.invalidateQueries();
      return { id: row!.id };
    },
  }),

  deleteFoodItem: defineAction({
    description: "Deletes a food or treat item.",
    request: z.object({ id: z.number() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.foodItems).where(eq(schema.foodItems.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  markFoodOrdered: defineAction({
    description: "Marks a food item as ordered today.",
    request: z.object({ id: z.number(), date: z.string() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.update(schema.foodItems).set({ lastOrdered: args.date }).where(eq(schema.foodItems.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),
} satisfies ActionsModule;
