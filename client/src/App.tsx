import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { api, type ApiResponse } from "./api";

type State = ApiResponse<typeof api, "getState">;
type Vacc = State["vaccinations"][number];
type Med = State["medications"][number];
type Log = State["healthLogs"][number];
type Food = State["foodItems"][number];

const TODAY = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

function fmtDate(s: string | null | undefined): string {
  if (!s) return "";
  const d = new Date(`${s}T00:00:00`);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function daysUntil(s: string | null | undefined): number | null {
  if (!s) return null;
  const target = new Date(`${s}T00:00:00`).getTime();
  const now = new Date(`${TODAY()}T00:00:00`).getTime();
  if (Number.isNaN(target)) return null;
  return Math.round((target - now) / 86400000);
}

type DueStatus = "overdue" | "soon" | "ok" | "none";
function dueStatus(s: string | null | undefined): DueStatus {
  const d = daysUntil(s);
  if (d === null) return "none";
  if (d < 0) return "overdue";
  if (d <= 14) return "soon";
  return "ok";
}

function dueLabel(s: string | null | undefined): string {
  const d = daysUntil(s);
  if (d === null) return "No date set";
  if (d < 0) return `${Math.abs(d)}d overdue`;
  if (d === 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  return `In ${d} days`;
}

function ageLabel(dob: string | null): string | null {
  if (!dob) return null;
  const birth = new Date(`${dob}T00:00:00`);
  const now = new Date();
  if (Number.isNaN(birth.getTime())) return null;
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  if (now.getDate() < birth.getDate()) months -= 1;
  if (months < 0) { years -= 1; months += 12; }
  if (years < 0) return null;
  if (years === 0) return `${months} mo old`;
  if (months === 0) return `${years} ${years === 1 ? "yr" : "yrs"} old`;
  return `${years} ${years === 1 ? "yr" : "yrs"}, ${months} mo`;
}

const STATUS_STYLES: Record<DueStatus, string> = {
  overdue: "bg-[var(--red-soft)] text-[var(--red)] border-[var(--red)]/30",
  soon: "bg-[var(--amber-soft)] text-[var(--amber)] border-[var(--amber)]/30",
  ok: "bg-[var(--sage-soft)] text-[var(--sage)] border-[var(--sage)]/30",
  none: "bg-[var(--surface-warm)] text-[var(--dim)] border-[var(--border)]",
};

function DueBadge({ date }: { date: string | null }) {
  const st = dueStatus(date);
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[st]}`}>
      {dueLabel(date)}
    </span>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">{label}</span>
      {children}
    </label>
  );
}

const inputCls = "w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--text)] placeholder:text-[var(--dim)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40";
const btnPrimary = "rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white active:opacity-80 min-h-[2.5rem]";
const btnGhost = "rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] active:opacity-70 min-h-[2.5rem]";
const btnSmall = "rounded-full border border-[var(--border)] px-3 py-1 text-xs font-medium text-[var(--text)] active:opacity-70 min-h-[2rem]";

function EmptyNote({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-warm)] px-4 py-5 text-center">
      <p className="text-sm text-[var(--dim)]">{text}</p>
    </div>
  );
}

function NotSet({ label }: { label: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="text-sm text-[var(--dim)]">{label}</span>
      <span className="text-sm italic text-[var(--dim)]/80">Not added yet</span>
    </div>
  );
}

function InfoRow({ label, value, href }: { label: string; value: string | null; href?: string }) {
  if (!value) return <NotSet label={label} />;
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="shrink-0 text-sm text-[var(--dim)]">{label}</span>
      {href ? (
        <a href={href} className="text-right text-sm font-medium text-[var(--accent)] underline underline-offset-2">{value}</a>
      ) : (
        <span className="text-right text-sm font-medium text-[var(--text)]">{value}</span>
      )}
    </div>
  );
}

function DeleteButton({ label, onDelete }: { label: string; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  if (confirm) {
    return (
      <span className="inline-flex gap-1">
        <button type="button" aria-label={`Confirm delete ${label}`} className="rounded-full bg-[var(--red)] px-3 py-1 text-xs font-semibold text-white min-h-[2rem]" onClick={onDelete}>Delete</button>
        <button type="button" aria-label={`Cancel delete ${label}`} className={btnSmall} onClick={() => setConfirm(false)}>Keep</button>
      </span>
    );
  }
  return (
    <button type="button" aria-label={`Delete ${label}`} className="rounded-full px-3 py-1 text-xs font-medium text-[var(--red)] min-h-[2rem]" onClick={() => setConfirm(true)}>Delete</button>
  );
}

function SectionShell({ id, title, blurb, children }: { id: string; title: string; blurb: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="font-display text-[22px] font-semibold text-[var(--text)]">{title}</h2>
      <p className="mt-0.5 text-sm text-[var(--dim)]">{blurb}</p>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/* ---------------- Profile ---------------- */

function ProfileForm({ state, onDone }: { state: State; onDone: () => void }) {
  const qc = useQueryClient();
  const p = state.profile;
  const [name, setName] = useState(p.name);
  const [breed, setBreed] = useState(p.breed ?? "");
  const [dob, setDob] = useState(p.dateOfBirth ?? "");
  const [sex, setSex] = useState(p.sex ?? "");
  const [weight, setWeight] = useState(p.weightKg ?? "");
  const [chip, setChip] = useState(p.microchip ?? "");
  const [notes, setNotes] = useState(p.notes ?? "");
  const mut = useMutation({
    mutationFn: async () => await api.updateProfile({
      name: name.trim() || "Roscoe",
      breed: breed.trim() || null,
      dateOfBirth: dob || null,
      sex: sex.trim() || null,
      weightKg: weight.trim() || null,
      microchip: chip.trim() || null,
      notes: notes.trim() || null,
    }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["state"] }); onDone(); },
  });
  const submit = (e: FormEvent) => { e.preventDefault(); mut.mutate(); };
  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name"><input aria-label="Name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Breed"><input aria-label="Breed" className={inputCls} placeholder="Not added yet" value={breed} onChange={(e) => setBreed(e.target.value)} /></Field>
        <Field label="Date of birth"><input aria-label="Date of birth" type="date" className={inputCls} value={dob} onChange={(e) => setDob(e.target.value)} /></Field>
        <Field label="Sex"><input aria-label="Sex" className={inputCls} placeholder="e.g. Male, neutered" value={sex} onChange={(e) => setSex(e.target.value)} /></Field>
        <Field label="Weight"><input aria-label="Weight" className={inputCls} placeholder="e.g. 28 kg / 62 lb" value={weight} onChange={(e) => setWeight(e.target.value)} /></Field>
        <Field label="Microchip no."><input aria-label="Microchip number" className={inputCls} value={chip} onChange={(e) => setChip(e.target.value)} /></Field>
      </div>
      <Field label="Notes"><textarea aria-label="Profile notes" className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      {mut.isError && <p className="text-sm text-[var(--red)]">Couldn’t save — try again.</p>}
      <div className="flex gap-2">
        <button type="submit" className={btnPrimary} disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Save profile"}</button>
        <button type="button" className={btnGhost} onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

/* ---------------- Vet ---------------- */

function VetSection({ state }: { state: State }) {
  const qc = useQueryClient();
  const v = state.vet;
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState({ practiceName: "", vetName: "", phone: "", email: "", address: "", hours: "", emergencyInfo: "", website: "", notes: "" });
  const mut = useMutation({
    mutationFn: async () => await api.updateVet({
      practiceName: f.practiceName.trim() || null,
      vetName: f.vetName.trim() || null,
      phone: f.phone.trim() || null,
      email: f.email.trim() || null,
      address: f.address.trim() || null,
      hours: f.hours.trim() || null,
      emergencyInfo: f.emergencyInfo.trim() || null,
      website: f.website.trim() || null,
      notes: f.notes.trim() || null,
    }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["state"] }); setEditing(false); },
  });
  const startEdit = () => {
    setF({
      practiceName: v.practiceName ?? "", vetName: v.vetName ?? "", phone: v.phone ?? "", email: v.email ?? "",
      address: v.address ?? "", hours: v.hours ?? "", emergencyInfo: v.emergencyInfo ?? "", website: v.website ?? "", notes: v.notes ?? "",
    });
    setEditing(true);
  };
  const hasAny = Boolean(v.practiceName || v.vetName || v.phone || v.email || v.address);
  if (editing) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); mut.mutate(); }} className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Practice name"><input aria-label="Practice name" className={inputCls} value={f.practiceName} onChange={(e) => setF({ ...f, practiceName: e.target.value })} /></Field>
          <Field label="Vet name"><input aria-label="Vet name" className={inputCls} value={f.vetName} onChange={(e) => setF({ ...f, vetName: e.target.value })} /></Field>
          <Field label="Phone"><input aria-label="Vet phone" type="tel" className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="Email"><input aria-label="Vet email" type="email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        </div>
        <Field label="Address"><textarea aria-label="Vet address" className={inputCls} rows={2} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Opening hours"><input aria-label="Opening hours" className={inputCls} placeholder="e.g. Mon–Fri 8am–6pm" value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></Field>
          <Field label="Website"><input aria-label="Vet website" className={inputCls} value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></Field>
        </div>
        <Field label="Out-of-hours / emergency"><textarea aria-label="Emergency info" className={inputCls} rows={2} value={f.emergencyInfo} onChange={(e) => setF({ ...f, emergencyInfo: e.target.value })} /></Field>
        <Field label="Notes"><textarea aria-label="Vet notes" className={inputCls} rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
        {mut.isError && <p className="text-sm text-[var(--red)]">Couldn’t save — try again.</p>}
        <div className="flex gap-2">
          <button type="submit" className={btnPrimary} disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Save vet details"}</button>
          <button type="button" className={btnGhost} onClick={() => setEditing(false)}>Cancel</button>
        </div>
      </form>
    );
  }
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      {!hasAny && <p className="mb-2 text-sm text-[var(--dim)]">No vet details added yet — tap Edit to add Roscoe’s practice.</p>}
      <div className="divide-y divide-[var(--border)]/60">
        <InfoRow label="Practice" value={v.practiceName} />
        <InfoRow label="Vet" value={v.vetName} />
        <InfoRow label="Phone" value={v.phone} href={v.phone ? `tel:${v.phone.replace(/[^+\d]/g, "")}` : undefined} />
        <InfoRow label="Email" value={v.email} href={v.email ? `mailto:${v.email}` : undefined} />
        <InfoRow label="Address" value={v.address} />
        <InfoRow label="Hours" value={v.hours} />
        <InfoRow label="Emergency" value={v.emergencyInfo} />
        <InfoRow label="Website" value={v.website} />
        <InfoRow label="Notes" value={v.notes} />
      </div>
      <button type="button" className={`${btnGhost} mt-3`} onClick={startEdit}>Edit vet details</button>
    </div>
  );
}

/* ---------------- Vaccinations ---------------- */

function VaccSection({ state }: { state: State }) {
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState({ name: "", dateGiven: "", nextDue: "", batch: "", givenBy: "", notes: "" });
  const save = useMutation({
    mutationFn: async () => await api.saveVaccination({
      id: editingId,
      name: f.name.trim(),
      dateGiven: f.dateGiven || null,
      nextDue: f.nextDue || null,
      batch: f.batch.trim() || null,
      givenBy: f.givenBy.trim() || null,
      notes: f.notes.trim() || null,
    }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["state"] }); setFormOpen(false); setEditingId(null); },
  });
  const del = useMutation({
    mutationFn: async (id: number) => await api.deleteVaccination({ id }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["state"] }),
  });
  const openNew = () => { setF({ name: "", dateGiven: "", nextDue: "", batch: "", givenBy: "", notes: "" }); setEditingId(null); setFormOpen(true); };
  const openEdit = (v: Vacc) => {
    setF({ name: v.name, dateGiven: v.dateGiven ?? "", nextDue: v.nextDue ?? "", batch: v.batch ?? "", givenBy: v.givenBy ?? "", notes: v.notes ?? "" });
    setEditingId(v.id); setFormOpen(true);
  };
  return (
    <div>
      {state.vaccinations.length === 0 && !formOpen && <EmptyNote text="No vaccinations recorded yet. Add the first one and its next due date will appear in Due next." />}
      <div className="space-y-2">
        {state.vaccinations.map((v) => (
          <article key={v.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-semibold text-[var(--text)]">{v.name}</h3>
              <DueBadge date={v.nextDue} />
            </div>
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Given</dt><dd className="text-[var(--text)]">{v.dateGiven ? fmtDate(v.dateGiven) : <span className="italic text-[var(--dim)]">Not added yet</span>}</dd></div>
              <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Next due</dt><dd className="text-[var(--text)]">{v.nextDue ? fmtDate(v.nextDue) : <span className="italic text-[var(--dim)]">Not added yet</span>}</dd></div>
              {v.givenBy && <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Given by</dt><dd className="text-[var(--text)]">{v.givenBy}</dd></div>}
              {v.batch && <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Batch</dt><dd className="text-[var(--text)]">{v.batch}</dd></div>}
              {v.notes && <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Notes</dt><dd className="text-[var(--text)]">{v.notes}</dd></div>}
            </dl>
            <div className="mt-3 flex gap-2">
              <button type="button" aria-label={`Edit ${v.name}`} className={btnSmall} onClick={() => openEdit(v)}>Edit</button>
              <DeleteButton label={v.name} onDelete={() => del.mutate(v.id)} />
            </div>
          </article>
        ))}
      </div>
      {formOpen ? (
        <form onSubmit={(e) => { e.preventDefault(); if (f.name.trim()) save.mutate(); }} className="mt-3 space-y-3 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] p-4">
          <Field label="Vaccine name *"><input aria-label="Vaccine name" className={inputCls} placeholder="e.g. Rabies, DHPP, Bordetella" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date given"><input aria-label="Vaccination date given" type="date" className={inputCls} value={f.dateGiven} onChange={(e) => setF({ ...f, dateGiven: e.target.value })} /></Field>
            <Field label="Next due"><input aria-label="Vaccination next due" type="date" className={inputCls} value={f.nextDue} onChange={(e) => setF({ ...f, nextDue: e.target.value })} /></Field>
            <Field label="Given by"><input aria-label="Vaccination given by" className={inputCls} value={f.givenBy} onChange={(e) => setF({ ...f, givenBy: e.target.value })} /></Field>
            <Field label="Batch / lot"><input aria-label="Vaccination batch" className={inputCls} value={f.batch} onChange={(e) => setF({ ...f, batch: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><textarea aria-label="Vaccination notes" className={inputCls} rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          {save.isError && <p className="text-sm text-[var(--red)]">Couldn’t save — try again.</p>}
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary} disabled={save.isPending || !f.name.trim()}>{save.isPending ? "Saving…" : editingId ? "Save changes" : "Add vaccination"}</button>
            <button type="button" className={btnGhost} onClick={() => { setFormOpen(false); setEditingId(null); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className={`${btnPrimary} mt-3`} onClick={openNew}>+ Add vaccination</button>
      )}
    </div>
  );
}

/* ---------------- Medications & treatments ---------------- */

const MED_CATS = [
  { value: "flea", label: "Flea" },
  { value: "tick", label: "Tick" },
  { value: "worming", label: "Worming" },
  { value: "medication", label: "Medication" },
  { value: "other", label: "Other" },
] as const;
type MedCat = (typeof MED_CATS)[number]["value"];
const catLabel = (c: string) => MED_CATS.find((x) => x.value === c)?.label ?? c;

function MedSection({ state }: { state: State }) {
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<{ name: string; category: MedCat; dosage: string; frequency: string; intervalDays: string; lastGiven: string; nextDue: string; status: "active" | "paused" | "finished"; notes: string }>({
    name: "", category: "flea", dosage: "", frequency: "", intervalDays: "", lastGiven: "", nextDue: "", status: "active", notes: "",
  });
  const save = useMutation({
    mutationFn: async () => await api.saveMedication({
      id: editingId,
      name: f.name.trim(),
      category: f.category,
      dosage: f.dosage.trim() || null,
      frequency: f.frequency.trim() || null,
      intervalDays: f.intervalDays ? Number(f.intervalDays) : null,
      lastGiven: f.lastGiven || null,
      nextDue: f.nextDue || null,
      status: f.status,
      notes: f.notes.trim() || null,
    }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["state"] }); setFormOpen(false); setEditingId(null); },
  });
  const del = useMutation({
    mutationFn: async (id: number) => await api.deleteMedication({ id }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["state"] }),
  });
  const given = useMutation({
    mutationFn: async (id: number) => await api.markMedicationGiven({ id, date: TODAY() }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["state"] }),
  });
  const openNew = (cat: MedCat = "flea") => {
    setF({ name: "", category: cat, dosage: "", frequency: "", intervalDays: "", lastGiven: "", nextDue: "", status: "active", notes: "" });
    setEditingId(null); setFormOpen(true);
  };
  const openEdit = (m: Med) => {
    setF({ name: m.name, category: m.category, dosage: m.dosage ?? "", frequency: m.frequency ?? "", intervalDays: m.intervalDays ? String(m.intervalDays) : "", lastGiven: m.lastGiven ?? "", nextDue: m.nextDue ?? "", status: m.status, notes: m.notes ?? "" });
    setEditingId(m.id); setFormOpen(true);
  };
  return (
    <div>
      {state.medications.length === 0 && !formOpen && <EmptyNote text="No medications or treatments yet. Add flea, tick, and worming cycles here and they'll stay on schedule." />}
      <div className="space-y-2">
        {state.medications.map((m) => (
          <article key={m.id} className={`rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 ${m.status !== "active" ? "opacity-60" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[var(--text)]">{m.name}</h3>
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--dim)]">{catLabel(m.category)}{m.status !== "active" ? ` · ${m.status}` : ""}</p>
              </div>
              {m.status === "active" && <DueBadge date={m.nextDue} />}
            </div>
            <dl className="mt-2 space-y-1 text-sm">
              {m.dosage && <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Dose</dt><dd className="text-[var(--text)]">{m.dosage}</dd></div>}
              {m.frequency && <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Cycle</dt><dd className="text-[var(--text)]">{m.frequency}</dd></div>}
              {!m.frequency && m.intervalDays ? <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Cycle</dt><dd className="text-[var(--text)]">Every {m.intervalDays} days</dd></div> : null}
              <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Last given</dt><dd className="text-[var(--text)]">{m.lastGiven ? fmtDate(m.lastGiven) : <span className="italic text-[var(--dim)]">Not added yet</span>}</dd></div>
              <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Next due</dt><dd className="text-[var(--text)]">{m.nextDue ? fmtDate(m.nextDue) : <span className="italic text-[var(--dim)]">Not added yet</span>}</dd></div>
              {m.notes && <div className="flex gap-2"><dt className="w-24 shrink-0 text-[var(--dim)]">Notes</dt><dd className="text-[var(--text)]">{m.notes}</dd></div>}
            </dl>
            <div className="mt-3 flex flex-wrap gap-2">
              {m.status === "active" && (
                <button type="button" aria-label={`Mark ${m.name} given today`} className="rounded-full bg-[var(--sage)] px-3 py-1 text-xs font-semibold text-white min-h-[2rem]" onClick={() => given.mutate(m.id)} disabled={given.isPending}>✓ Given today</button>
              )}
              <button type="button" aria-label={`Edit ${m.name}`} className={btnSmall} onClick={() => openEdit(m)}>Edit</button>
              <DeleteButton label={m.name} onDelete={() => del.mutate(m.id)} />
            </div>
          </article>
        ))}
      </div>
      {formOpen ? (
        <form onSubmit={(e) => { e.preventDefault(); if (f.name.trim()) save.mutate(); }} className="mt-3 space-y-3 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Name *"><input aria-label="Treatment name" className={inputCls} placeholder="e.g. NexGard, Drontal" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Type">
              <select aria-label="Treatment type" className={inputCls} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as MedCat })}>
                {MED_CATS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Dose"><input aria-label="Treatment dose" className={inputCls} placeholder="e.g. 1 chew, 2 tablets" value={f.dosage} onChange={(e) => setF({ ...f, dosage: e.target.value })} /></Field>
            <Field label="Status">
              <select aria-label="Treatment status" className={inputCls} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as typeof f.status })}>
                <option value="active">Active</option><option value="paused">Paused</option><option value="finished">Finished</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Cycle — every (days)"><input aria-label="Cycle in days" type="number" min="1" className={inputCls} placeholder="30, 90…" value={f.intervalDays} onChange={(e) => setF({ ...f, intervalDays: e.target.value })} /></Field>
            <Field label="Cycle — in words"><input aria-label="Cycle in words" className={inputCls} placeholder="e.g. Monthly, every 3 months" value={f.frequency} onChange={(e) => setF({ ...f, frequency: e.target.value })} /></Field>
            <Field label="Last given"><input aria-label="Treatment last given" type="date" className={inputCls} value={f.lastGiven} onChange={(e) => setF({ ...f, lastGiven: e.target.value })} /></Field>
            <Field label="Next due (optional)"><input aria-label="Treatment next due" type="date" className={inputCls} value={f.nextDue} onChange={(e) => setF({ ...f, nextDue: e.target.value })} /></Field>
          </div>
          <p className="text-xs text-[var(--dim)]">Leave “Next due” blank and it’s worked out from Last given + cycle days. “Given today” advances it by one cycle.</p>
          <Field label="Notes"><textarea aria-label="Treatment notes" className={inputCls} rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          {save.isError && <p className="text-sm text-[var(--red)]">Couldn’t save — try again.</p>}
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary} disabled={save.isPending || !f.name.trim()}>{save.isPending ? "Saving…" : editingId ? "Save changes" : "Add treatment"}</button>
            <button type="button" className={btnGhost} onClick={() => { setFormOpen(false); setEditingId(null); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={() => openNew("medication")}>+ Add treatment</button>
          <button type="button" className={btnGhost} onClick={() => openNew("flea")}>+ Flea</button>
          <button type="button" className={btnGhost} onClick={() => openNew("tick")}>+ Tick</button>
          <button type="button" className={btnGhost} onClick={() => openNew("worming")}>+ Worming</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- Health log ---------------- */

const LOG_TYPES = [
  { value: "allergy", label: "Allergy" },
  { value: "condition", label: "Condition" },
  { value: "symptom", label: "Symptom" },
  { value: "vet_visit", label: "Vet visit" },
  { value: "note", label: "Note" },
] as const;
type LogType = (typeof LOG_TYPES)[number]["value"];
const logLabel = (t: string) => LOG_TYPES.find((x) => x.value === t)?.label ?? t;

function HealthSection({ state }: { state: State }) {
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<{ date: string; type: LogType; title: string; description: string; severity: string; status: string }>({
    date: TODAY(), type: "allergy", title: "", description: "", severity: "", status: "",
  });
  const save = useMutation({
    mutationFn: async () => await api.saveHealthLog({
      id: editingId, date: f.date, type: f.type, title: f.title.trim(),
      description: f.description.trim() || null, severity: f.severity, status: f.status,
    }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["state"] }); setFormOpen(false); setEditingId(null); },
  });
  const del = useMutation({
    mutationFn: async (id: number) => await api.deleteHealthLog({ id }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["state"] }),
  });
  const openNew = () => { setF({ date: TODAY(), type: "allergy", title: "", description: "", severity: "", status: "" }); setEditingId(null); setFormOpen(true); };
  const openEdit = (l: Log) => {
    setF({ date: l.date, type: l.type, title: l.title, description: l.description ?? "", severity: l.severity, status: l.status });
    setEditingId(l.id); setFormOpen(true);
  };
  return (
    <div>
      {state.healthLogs.length === 0 && !formOpen && <EmptyNote text="Nothing logged yet. Allergies, ongoing conditions, and flare-ups you note here build Roscoe's health timeline." />}
      <div className="relative space-y-2">
        {state.healthLogs.map((l) => (
          <article key={l.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">{logLabel(l.type)}</span>
              <span className="text-xs text-[var(--dim)]">{fmtDate(l.date)}</span>
              {l.severity && <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-xs text-[var(--dim)]">{l.severity}</span>}
              {l.status && <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-xs text-[var(--dim)]">{l.status}</span>}
            </div>
            <h3 className="mt-2 font-display text-lg font-semibold text-[var(--text)]">{l.title}</h3>
            {l.description && <p className="mt-1 text-sm text-[var(--text)]">{l.description}</p>}
            <div className="mt-3 flex gap-2">
              <button type="button" aria-label={`Edit ${l.title}`} className={btnSmall} onClick={() => openEdit(l)}>Edit</button>
              <DeleteButton label={l.title} onDelete={() => del.mutate(l.id)} />
            </div>
          </article>
        ))}
      </div>
      {formOpen ? (
        <form onSubmit={(e) => { e.preventDefault(); if (f.title.trim()) save.mutate(); }} className="mt-3 space-y-3 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] p-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><input aria-label="Log date" type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Type">
              <select aria-label="Log type" className={inputCls} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as LogType })}>
                {LOG_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Title *"><input aria-label="Log title" className={inputCls} placeholder="e.g. Chicken allergy, Hot spot on paw" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Details"><textarea aria-label="Log details" className={inputCls} rows={3} placeholder="What happened, what helps, what the vet said…" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Severity">
              <select aria-label="Log severity" className={inputCls} value={f.severity} onChange={(e) => setF({ ...f, severity: e.target.value })}>
                <option value="">Not set</option><option value="mild">Mild</option><option value="moderate">Moderate</option><option value="severe">Severe</option>
              </select>
            </Field>
            <Field label="Status">
              <select aria-label="Log status" className={inputCls} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
                <option value="">Not set</option><option value="ongoing">Ongoing</option><option value="monitoring">Monitoring</option><option value="resolved">Resolved</option>
              </select>
            </Field>
          </div>
          {save.isError && <p className="text-sm text-[var(--red)]">Couldn’t save — try again.</p>}
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary} disabled={save.isPending || !f.title.trim()}>{save.isPending ? "Saving…" : editingId ? "Save changes" : "Add to log"}</button>
            <button type="button" className={btnGhost} onClick={() => { setFormOpen(false); setEditingId(null); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className={`${btnPrimary} mt-3`} onClick={openNew}>+ Log allergy / condition</button>
      )}
    </div>
  );
}

/* ---------------- Food & treats ---------------- */

const FOOD_KINDS = [
  { value: "food", label: "Food" },
  { value: "treat", label: "Treat" },
  { value: "supplement", label: "Supplement" },
  { value: "other", label: "Other" },
] as const;
type FoodKind = (typeof FOOD_KINDS)[number]["value"];
const kindLabel = (k: string) => FOOD_KINDS.find((x) => x.value === k)?.label ?? k;

function FoodSection({ state }: { state: State }) {
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<{ name: string; brand: string; kind: FoodKind; size: string; quantityOnHand: string; reorderWhen: string; lastOrdered: string; reorderBy: string; supplier: string; notes: string }>({
    name: "", brand: "", kind: "food", size: "", quantityOnHand: "", reorderWhen: "", lastOrdered: "", reorderBy: "", supplier: "", notes: "",
  });
  const save = useMutation({
    mutationFn: async () => await api.saveFoodItem({
      id: editingId, name: f.name.trim(), brand: f.brand.trim() || null, kind: f.kind,
      size: f.size.trim() || null, quantityOnHand: f.quantityOnHand.trim() || null,
      reorderWhen: f.reorderWhen.trim() || null, lastOrdered: f.lastOrdered || null,
      reorderBy: f.reorderBy || null, supplier: f.supplier.trim() || null, notes: f.notes.trim() || null,
    }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["state"] }); setFormOpen(false); setEditingId(null); },
  });
  const del = useMutation({
    mutationFn: async (id: number) => await api.deleteFoodItem({ id }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["state"] }),
  });
  const ordered = useMutation({
    mutationFn: async (id: number) => await api.markFoodOrdered({ id, date: TODAY() }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["state"] }),
  });
  const openNew = () => {
    setF({ name: "", brand: "", kind: "food", size: "", quantityOnHand: "", reorderWhen: "", lastOrdered: "", reorderBy: "", supplier: "", notes: "" });
    setEditingId(null); setFormOpen(true);
  };
  const openEdit = (it: Food) => {
    setF({ name: it.name, brand: it.brand ?? "", kind: it.kind, size: it.size ?? "", quantityOnHand: it.quantityOnHand ?? "", reorderWhen: it.reorderWhen ?? "", lastOrdered: it.lastOrdered ?? "", reorderBy: it.reorderBy ?? "", supplier: it.supplier ?? "", notes: it.notes ?? "" });
    setEditingId(it.id); setFormOpen(true);
  };
  return (
    <div>
      {state.foodItems.length === 0 && !formOpen && <EmptyNote text="No food or treats listed yet. Add what you buy, the size, and when to reorder so you never run out." />}
      <div className="space-y-2">
        {state.foodItems.map((it) => (
          <article key={it.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[var(--text)]">{it.name}</h3>
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--dim)]">{kindLabel(it.kind)}{it.brand ? ` · ${it.brand}` : ""}{it.size ? ` · ${it.size}` : ""}</p>
              </div>
              {it.reorderBy && <DueBadge date={it.reorderBy} />}
            </div>
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex gap-2"><dt className="w-28 shrink-0 text-[var(--dim)]">Size</dt><dd className="text-[var(--text)]">{it.size ?? <span className="italic text-[var(--dim)]">Not added yet</span>}</dd></div>
              <div className="flex gap-2"><dt className="w-28 shrink-0 text-[var(--dim)]">On hand</dt><dd className="text-[var(--text)]">{it.quantityOnHand ?? <span className="italic text-[var(--dim)]">Not added yet</span>}</dd></div>
              <div className="flex gap-2"><dt className="w-28 shrink-0 text-[var(--dim)]">Reorder when</dt><dd className="text-[var(--text)]">{it.reorderWhen ?? <span className="italic text-[var(--dim)]">Not added yet</span>}</dd></div>
              <div className="flex gap-2"><dt className="w-28 shrink-0 text-[var(--dim)]">Reorder by</dt><dd className="text-[var(--text)]">{it.reorderBy ? fmtDate(it.reorderBy) : <span className="italic text-[var(--dim)]">Not added yet</span>}</dd></div>
              <div className="flex gap-2"><dt className="w-28 shrink-0 text-[var(--dim)]">Last ordered</dt><dd className="text-[var(--text)]">{it.lastOrdered ? fmtDate(it.lastOrdered) : <span className="italic text-[var(--dim)]">Not added yet</span>}</dd></div>
              {it.supplier && <div className="flex gap-2"><dt className="w-28 shrink-0 text-[var(--dim)]">Bought from</dt><dd className="text-[var(--text)]">{it.supplier}</dd></div>}
              {it.notes && <div className="flex gap-2"><dt className="w-28 shrink-0 text-[var(--dim)]">Notes</dt><dd className="text-[var(--text)]">{it.notes}</dd></div>}
            </dl>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" aria-label={`Mark ${it.name} ordered today`} className="rounded-full bg-[var(--sage)] px-3 py-1 text-xs font-semibold text-white min-h-[2rem]" onClick={() => ordered.mutate(it.id)} disabled={ordered.isPending}>✓ Ordered today</button>
              <button type="button" aria-label={`Edit ${it.name}`} className={btnSmall} onClick={() => openEdit(it)}>Edit</button>
              <DeleteButton label={it.name} onDelete={() => del.mutate(it.id)} />
            </div>
          </article>
        ))}
      </div>
      {formOpen ? (
        <form onSubmit={(e) => { e.preventDefault(); if (f.name.trim()) save.mutate(); }} className="mt-3 space-y-3 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="What you buy *"><input aria-label="Food item name" className={inputCls} placeholder="e.g. Salmon & sweet potato kibble" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Brand"><input aria-label="Food brand" className={inputCls} value={f.brand} onChange={(e) => setF({ ...f, brand: e.target.value })} /></Field>
            <Field label="Type">
              <select aria-label="Food item type" className={inputCls} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as FoodKind })}>
                {FOOD_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
              </select>
            </Field>
            <Field label="Size"><input aria-label="Food size" className={inputCls} placeholder="e.g. 12 kg bag, 24-pack" value={f.size} onChange={(e) => setF({ ...f, size: e.target.value })} /></Field>
            <Field label="Quantity on hand"><input aria-label="Quantity on hand" className={inputCls} placeholder="e.g. Half a bag, 6 chews" value={f.quantityOnHand} onChange={(e) => setF({ ...f, quantityOnHand: e.target.value })} /></Field>
            <Field label="Bought from"><input aria-label="Food supplier" className={inputCls} placeholder="e.g. Pet store, online" value={f.supplier} onChange={(e) => setF({ ...f, supplier: e.target.value })} /></Field>
          </div>
          <Field label="Reorder when"><input aria-label="Reorder when" className={inputCls} placeholder="e.g. Bag is ¼ full, 5 chews left" value={f.reorderWhen} onChange={(e) => setF({ ...f, reorderWhen: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Last ordered"><input aria-label="Food last ordered" type="date" className={inputCls} value={f.lastOrdered} onChange={(e) => setF({ ...f, lastOrdered: e.target.value })} /></Field>
            <Field label="Reorder by"><input aria-label="Food reorder by" type="date" className={inputCls} value={f.reorderBy} onChange={(e) => setF({ ...f, reorderBy: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><textarea aria-label="Food notes" className={inputCls} rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          {save.isError && <p className="text-sm text-[var(--red)]">Couldn’t save — try again.</p>}
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary} disabled={save.isPending || !f.name.trim()}>{save.isPending ? "Saving…" : editingId ? "Save changes" : "Add item"}</button>
            <button type="button" className={btnGhost} onClick={() => { setFormOpen(false); setEditingId(null); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className={`${btnPrimary} mt-3`} onClick={openNew}>+ Add food or treat</button>
      )}
    </div>
  );
}

/* ---------------- App ---------------- */

type DueItem = { key: string; label: string; detail: string; date: string; href: string };

export function App() {
  const [profileEditing, setProfileEditing] = useState(false);
  const stateQ = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const state = stateQ.data;

  const dueItems = useMemo<DueItem[]>(() => {
    if (!state) return [];
    const items: DueItem[] = [];
    for (const v of state.vaccinations) {
      if (v.nextDue) items.push({ key: `v-${v.id}`, label: v.name, detail: "Vaccination", date: v.nextDue, href: "#vaccinations" });
    }
    for (const m of state.medications) {
      if (m.status === "active" && m.nextDue) items.push({ key: `m-${m.id}`, label: m.name, detail: `${catLabel(m.category)} treatment`, date: m.nextDue, href: "#medications" });
    }
    for (const f of state.foodItems) {
      if (f.reorderBy) items.push({ key: `f-${f.id}`, label: f.name, detail: "Reorder", date: f.reorderBy, href: "#food" });
    }
    items.sort((a, b) => a.date.localeCompare(b.date));
    return items.slice(0, 4);
  }, [state]);

  if (stateQ.isPending) {
    return (
      <div className="min-h-screen bg-[var(--bg)]">
        <SafeAreaTopScrim backgroundColor="var(--bg)" />
        <main className="px-4 py-16 text-center">
          <p className="font-display text-2xl text-[var(--text)]">Roscoe’s tracker</p>
          <p className="mt-2 text-sm text-[var(--dim)]">Loading…</p>
        </main>
      </div>
    );
  }
  if (stateQ.isError || !state) {
    return (
      <div className="min-h-screen bg-[var(--bg)]">
        <SafeAreaTopScrim backgroundColor="var(--bg)" />
        <main className="px-4 py-16 text-center">
          <p className="text-base text-[var(--text)]">Couldn’t load Roscoe’s tracker.</p>
          <button type="button" className={`${btnPrimary} mt-4`} onClick={() => void stateQ.refetch()}>Try again</button>
        </main>
      </div>
    );
  }

  const p = state.profile;
  const age = ageLabel(p.dateOfBirth);

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto w-full max-w-2xl px-4 pb-16">
        {/* Profile header */}
        <header className="pt-6">
          <div className="flex items-start gap-4">
            <div aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] font-display text-3xl font-bold text-white">R</div>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-4xl font-bold leading-tight text-[var(--text)]">{p.name}</h1>
              <p className="mt-1 text-sm text-[var(--dim)]">{p.breed ?? "Breed not added yet"}</p>
            </div>
            <button type="button" className={btnGhost} onClick={() => setProfileEditing((s) => !s)}>{profileEditing ? "Close" : "Edit profile"}</button>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--dim)]">Age</dt>
              <dd className="mt-0.5 text-sm font-medium text-[var(--text)]">{age ?? <span className="italic font-normal text-[var(--dim)]">Not added yet</span>}</dd>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--dim)]">Born</dt>
              <dd className="mt-0.5 text-sm font-medium text-[var(--text)]">{p.dateOfBirth ? fmtDate(p.dateOfBirth) : <span className="italic font-normal text-[var(--dim)]">Not added yet</span>}</dd>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--dim)]">Weight</dt>
              <dd className="mt-0.5 text-sm font-medium text-[var(--text)]">{p.weightKg ?? <span className="italic font-normal text-[var(--dim)]">Not added yet</span>}</dd>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--dim)]">Sex</dt>
              <dd className="mt-0.5 text-sm font-medium text-[var(--text)]">{p.sex ?? <span className="italic font-normal text-[var(--dim)]">Not added yet</span>}</dd>
            </div>
          </dl>
          {p.microchip && <p className="mt-2 text-xs text-[var(--dim)]">Microchip: {p.microchip}</p>}
          {p.notes && <p className="mt-2 text-sm text-[var(--text)]">{p.notes}</p>}
          {profileEditing && <div className="mt-3"><ProfileForm state={state} onDone={() => setProfileEditing(false)} /></div>}
        </header>

        {/* Due next */}
        <section aria-label="Due next" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface-warm)] p-4">
          <h2 className="font-display text-xl font-semibold text-[var(--text)]">Due next</h2>
          {dueItems.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--dim)]">Nothing scheduled yet — add a vaccination due date, a treatment cycle, or a food reorder-by date and it will show up here, soonest first.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {dueItems.map((item) => (
                <li key={item.key}>
                  <a href={item.href} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 active:opacity-80">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[var(--text)]">{item.label}</span>
                      <span className="block text-xs text-[var(--dim)]">{item.detail} · {fmtDate(item.date)}</span>
                    </span>
                    <DueBadge date={item.date} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Quick nav */}
        <nav aria-label="Sections" className="sticky top-2 z-10 mt-6 flex gap-2 overflow-x-auto pb-1">
          {[
            ["#vet", "Vet"],
            ["#vaccinations", "Vaccinations"],
            ["#medications", "Meds & treatments"],
            ["#health", "Health log"],
            ["#food", "Food & treats"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium text-[var(--text)] shadow-sm">{label}</a>
          ))}
        </nav>

        <div className="mt-8 space-y-12">
          <SectionShell id="vet" title="Vet practice" blurb="Who looks after Roscoe, and how to reach them fast.">
            <VetSection state={state} />
          </SectionShell>

          <SectionShell id="vaccinations" title="Vaccinations & boosters" blurb="Every shot on record, with what’s due next.">
            <VaccSection state={state} />
          </SectionShell>

          <SectionShell id="medications" title="Medications & treatments" blurb="Daily meds plus flea, tick, and worming cycles. Mark one given and the next due date rolls forward.">
            <MedSection state={state} />
          </SectionShell>

          <SectionShell id="health" title="Allergies & health log" blurb="Allergies and ongoing conditions, logged over time.">
            <HealthSection state={state} />
          </SectionShell>

          <SectionShell id="food" title="Food & treat reordering" blurb="What you buy, the size, and when to reorder.">
            <FoodSection state={state} />
          </SectionShell>
        </div>
      </main>
    </div>
  );
}
