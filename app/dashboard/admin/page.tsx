"use client";

import { useEffect, useState } from "react";
import { Ban, CheckCircle2, CreditCard, Search, StickyNote, Trash2, UserPlus } from "lucide-react";
import {
  PLAN_LABEL,
  addPlatformAdmin,
  getAdminSummary,
  listAdminBusinesses,
  listPlatformAdmins,
  removePlatformAdmin,
  setBusinessStatus,
  updateBusinessAdmin,
  type AdminBusiness,
  type AdminSummary,
  type Billing,
  type Plan,
  type PlatformAdmin,
} from "@/lib/api/admin";
import { Field, Modal, ghostBtn, inputClass, primaryBtn } from "@/components/kitchen/Modal";
import { errMsg } from "@/components/kitchen/format";
import { useIsPlatformAdmin } from "@/lib/platformAdmin";

const FILTERS = [
  { key: "", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "ACTIVE", label: "Active" },
  { key: "SUSPENDED", label: "Suspended" },
];

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  ACTIVE: "bg-green-100 text-green-800",
  SUSPENDED: "bg-red-100 text-red-700",
};

const BILLING_LABEL: Record<Billing, { text: string; cls: string }> = {
  NO_PLAN: { text: "No plan yet", cls: "text-gray-500" },
  PAID: { text: "Paid", cls: "text-green-700" },
  DUE_SOON: { text: "Due soon", cls: "text-amber-700" },
  OVERDUE: { text: "Overdue", cls: "text-red-700" },
};

const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

type Action =
  | { kind: "suspend"; b: AdminBusiness }
  | { kind: "payment"; b: AdminBusiness }
  | { kind: "notes"; b: AdminBusiness };

function SuspendModal({ b, onClose, onDone }: { b: AdminBusiness; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("Subscription not paid");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await setBusinessStatus(b.id, "SUSPENDED", reason);
      onDone();
    } catch (err) {
      setError(errMsg(err, "Could not suspend"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={`Suspend ${b.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <p className="text-sm text-gray-600">
          The shop becomes read-only: staff can still look at records, but cannot sell or change anything. Nothing is deleted.
        </p>
        <Field label="Reason (the owner will see this)">
          <input className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
        </Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtn}>Cancel</button>
          <button disabled={busy || !reason.trim()} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? "Suspending…" : "Suspend"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PaymentModal({ b, onClose, onDone }: { b: AdminBusiness; onClose: () => void; onDone: () => void }) {
  const [plan, setPlan] = useState<Plan>(b.plan ?? "MONTHLY");
  const [paidUntil, setPaidUntil] = useState(b.paidUntil ? b.paidUntil.slice(0, 10) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await fn();
      onDone();
    } catch (err) {
      setError(errMsg(err, "Could not save"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`Subscription: ${b.name}`} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-gray-600">
          Paid until <b>{fmtDate(b.paidUntil)}</b>
          {b.plan ? <> · plan {PLAN_LABEL[b.plan]}</> : null}
        </p>
        <Field label="They just paid for" hint="Adds the months to their paid-until date (from today, or from the current date if still running).">
          <select className={inputClass} value={plan} onChange={(e) => setPlan(e.target.value as Plan)}>
            {(Object.keys(PLAN_LABEL) as Plan[]).map((p) => (
              <option key={p} value={p}>{PLAN_LABEL[p]}</option>
            ))}
          </select>
        </Field>
        <button disabled={busy} onClick={() => run(() => updateBusinessAdmin(b.id, { recordPayment: plan }))} className={`${primaryBtn} w-full`}>
          {busy ? "Saving…" : "Record payment"}
        </button>
        <div className="border-t border-gray-100 pt-3">
          <Field label="Or set the paid-until date yourself">
            <input type="date" className={inputClass} value={paidUntil} onChange={(e) => setPaidUntil(e.target.value)} />
          </Field>
          <button
            disabled={busy || !paidUntil}
            onClick={() => run(() => updateBusinessAdmin(b.id, { plan, paidUntil: new Date(`${paidUntil}T23:59:59Z`).toISOString() }))}
            className={`${ghostBtn} mt-2`}
          >
            Save date
          </button>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </Modal>
  );
}

function NotesModal({ b, onClose, onDone }: { b: AdminBusiness; onClose: () => void; onDone: () => void }) {
  const [notes, setNotes] = useState(b.adminNotes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await updateBusinessAdmin(b.id, { adminNotes: notes.trim() || null });
      onDone();
    } catch (err) {
      setError(errMsg(err, "Could not save"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={`Notes: ${b.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Private notes (only platform admins see these)">
          <textarea className={inputClass} rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Paid via Lone Pay 20 Nov, signed agreement" />
        </Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtn}>Cancel</button>
          <button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save notes"}</button>
        </div>
      </form>
    </Modal>
  );
}

function AdminsCard() {
  const [admins, setAdmins] = useState<PlatformAdmin[]>([]);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [key, setKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await listPlatformAdmins();
        if (!cancelled) setAdmins(r.admins);
      } catch (e) {
        if (!cancelled) setError(errMsg(e, "Could not load admins"));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [key]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await addPlatformAdmin(email.trim());
      setEmail("");
      setKey((k) => k + 1);
    } catch (err) {
      setError(errMsg(err, "Could not add"));
    }
  }

  async function remove(id: string) {
    setError("");
    try {
      await removePlatformAdmin(id);
      setKey((k) => k + 1);
    } catch (err) {
      setError(errMsg(err, "Could not remove"));
    }
  }

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <h2 className="font-semibold text-[#071A2F]">Platform admins</h2>
      <p className="text-xs text-gray-500">People who can approve and suspend shops. They must already have a SalesPoint account.</p>
      <ul className="mt-3 divide-y divide-gray-100 text-sm">
        {admins.map((a) => (
          <li key={a.id} className="flex items-center justify-between py-2">
            <span>
              <b className="text-[#071A2F]">{a.name}</b> <span className="text-gray-500">{a.email} · {a.businessName}</span>
              {a.fromSettings && <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600">set on server</span>}
            </span>
            {!a.fromSettings && (
              <button onClick={() => remove(a.id)} className="text-gray-400 hover:text-red-600" aria-label={`Remove ${a.name}`}>
                <Trash2 size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <input className={inputClass} type="email" placeholder="helper@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button disabled={!email} className={`${primaryBtn} inline-flex items-center gap-1`}><UserPlus size={16} /> Add</button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default function AdminPanelPage() {
  const isAdmin = useIsPlatformAdmin();
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [rows, setRows] = useState<AdminBusiness[]>([]);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState<Action | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setSearch(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        const [s, l] = await Promise.all([getAdminSummary(), listAdminBusinesses({ status: filter, q: search })]);
        if (!cancelled) {
          setSummary(s);
          setRows(l.businesses);
          setError("");
        }
      } catch (e) {
        if (!cancelled) setError(errMsg(e, "Could not load businesses"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, filter, search, reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);
  const done = () => {
    setAction(null);
    reload();
  };

  async function approve(b: AdminBusiness) {
    setError("");
    try {
      await setBusinessStatus(b.id, "ACTIVE");
      reload();
    } catch (e) {
      setError(errMsg(e, "Could not approve"));
    }
  }

  if (!isAdmin) {
    return <p className="rounded-2xl bg-white p-6 text-sm text-gray-500 shadow-sm ring-1 ring-black/5">This page is for platform admins only.</p>;
  }

  const tiles = summary
    ? [
        { label: "Waiting for approval", value: summary.PENDING, cls: "text-amber-700" },
        { label: "Active", value: summary.ACTIVE, cls: "text-green-700" },
        { label: "Suspended", value: summary.SUSPENDED, cls: "text-red-700" },
        { label: "Due within 7 days", value: summary.dueSoon, cls: "text-amber-700" },
        { label: "Overdue", value: summary.overdue, cls: "text-red-700" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#071A2F]">Admin panel</h1>
        <p className="text-sm text-gray-500">Approve new shops, suspend unpaid ones and keep track of subscriptions.</p>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <p className={`text-2xl font-bold ${t.cls}`}>{t.value}</p>
            <p className="text-xs text-gray-500">{t.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-black/5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${filter === f.key ? "bg-[#071A2F] text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className={`${inputClass} pl-9`} placeholder="Search by shop name, phone or owner email" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {loading && <p className="text-gray-500">Loading…</p>}
      {!loading && rows.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-sm text-gray-500 shadow-sm ring-1 ring-black/5">No shops match.</p>
      )}

      <div className="space-y-3">
        {rows.map((b) => {
          const bill = BILLING_LABEL[b.billing];
          return (
            <div key={b.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[#071A2F]">{b.name}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[b.status]}`}>{b.status}</span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{b.kind === "restaurant" ? "Restaurant" : "Shop"}</span>
                  </div>
                  <p className="text-sm text-gray-500">
                    {b.owner ? `${b.owner.name} · ${b.owner.email}${b.owner.phone ? ` · ${b.owner.phone}` : ""}` : "No owner"}
                  </p>
                  {b.status === "SUSPENDED" && b.statusReason && <p className="text-sm text-red-600">Reason: {b.statusReason}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {b.status !== "ACTIVE" && (
                    <button onClick={() => approve(b)} className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-sm font-semibold text-white">
                      <CheckCircle2 size={16} /> {b.status === "PENDING" ? "Approve" : "Reactivate"}
                    </button>
                  )}
                  {b.status !== "SUSPENDED" && (
                    <button onClick={() => setAction({ kind: "suspend", b })} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700">
                      <Ban size={16} /> Suspend
                    </button>
                  )}
                  <button onClick={() => setAction({ kind: "payment", b })} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-[#071A2F]">
                    <CreditCard size={16} /> Subscription
                  </button>
                  <button onClick={() => setAction({ kind: "notes", b })} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-[#071A2F]">
                    <StickyNote size={16} /> Notes
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-5">
                <div><p className="text-xs text-gray-500">Plan</p><p className="font-medium text-[#071A2F]">{b.plan ? PLAN_LABEL[b.plan] : "—"}</p></div>
                <div><p className="text-xs text-gray-500">Paid until</p><p className={`font-medium ${bill.cls}`}>{fmtDate(b.paidUntil)} · {bill.text}</p></div>
                <div><p className="text-xs text-gray-500">Sales recorded</p><p className="font-medium text-[#071A2F]">{b.stats.sales}</p></div>
                <div><p className="text-xs text-gray-500">Last sale</p><p className="font-medium text-[#071A2F]">{fmtDate(b.stats.lastSaleAt)}</p></div>
                <div><p className="text-xs text-gray-500">Staff · Joined</p><p className="font-medium text-[#071A2F]">{b.stats.staff} · {fmtDate(b.createdAt)}</p></div>
              </div>
              {b.adminNotes && <p className="mt-3 rounded-lg bg-[#FFF3EA] p-2 text-sm text-gray-700">📝 {b.adminNotes}</p>}
            </div>
          );
        })}
      </div>

      <AdminsCard />

      {action?.kind === "suspend" && <SuspendModal b={action.b} onClose={() => setAction(null)} onDone={done} />}
      {action?.kind === "payment" && <PaymentModal b={action.b} onClose={() => setAction(null)} onDone={done} />}
      {action?.kind === "notes" && <NotesModal b={action.b} onClose={() => setAction(null)} onDone={done} />}
    </div>
  );
}
