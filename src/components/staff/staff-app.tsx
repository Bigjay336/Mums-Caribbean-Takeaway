"use client";

import { AddToPhone } from "@/components/staff/add-to-phone";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Status = "ok" | "low" | "out";
type Item = {
  id: string;
  name: string;
  detail: string;
  location: string;
  address: string;
  aisle: string;
  unit: string;
  stock: number;
  lowAt: number;
  reorderQty: number;
  status: Status;
  qtyNeeded: number;
  note: string;
  updatedAt: number;
  updatedBy: string;
};
type Activity = { id: string; type: string; text: string; byName: string; at: number };
// "1 packs" -> "1 pack": units are stored in the plural, so singularise for a count of exactly 1.
function unitFor(count: number, unit: string) {
  if (count !== 1 || !unit) return unit;
  if (/(boxes|sacks|cases|packs|bags|drums|cans|blocks|bottles|cartons)$/i.test(unit)) {
    return unit.replace(/boxes$/i, "box").replace(/s$/i, "");
  }
  return unit;
}

type Me = { name: string; role: "manager" | "driver" };
type Member = { id: string; name: string; role: "manager" | "driver"; active: boolean; locked: boolean };
type Tab = "pick" | "stock" | "log" | "team";

const SEEN_KEY = "mums-staff-seen";
const NO_LOCATION = "No location set";

function ago(t: number) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

const needs = (i: Item) => i.status !== "ok" || i.qtyNeeded > 0;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Something went wrong");
  return data;
}

const btn =
  "rounded-lg border border-ink/15 bg-white px-4 py-2.5 text-sm font-semibold text-ink min-h-11";
const btnPrimary =
  "rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-cream min-h-11 disabled:opacity-50";
const field =
  "w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-base text-ink";

export function StaffApp() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("pick");
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const [lastSeen, setLastSeen] = useState(() => {
    try {
      return Number(localStorage.getItem(SEEN_KEY)) || 0;
    } catch {
      return 0; // storage unavailable (or server render): fine
    }
  });
  const sheetOpen = useRef(false);
  useEffect(() => {
    sheetOpen.current = sheet !== null;
  }, [sheet]);

  const load = useCallback(async () => {
    try {
      const data = await api<{ me: Me; items: Item[]; activity: Activity[] }>("/api/staff/stock");
      setMe(data.me);
      setItems(data.items);
      setActivity(data.activity);
      setError(null);
      setLoaded(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Connection problem";
      if (/sign-in|Manager access/i.test(msg)) router.push("/staff/login");
      setError(msg);
    }
  }, [router]);

  // Live-ish: refresh every 8 seconds while the screen is visible.
  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && !sheetOpen.current) load();
    }, 8000);
    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearTimeout(first);
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [load]);

  async function act(id: string, body: object) {
    try {
      await api(`/api/staff/stock/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      setSheet(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    }
  }

  function markSeen() {
    const now = Date.now();
    setLastSeen(now);
    try {
      localStorage.setItem(SEEN_KEY, String(now));
    } catch {
      /* ignore */
    }
  }

  const isManager = me?.role === "manager";
  const unseen = activity.filter(
    (a) => a.at > lastSeen && a.byName !== me?.name && ["restocked", "out", "low", "blocked"].includes(a.type)
  );
  const pickCount = items.filter(needs).length;

  // ----- dialogs
  function restockSheet(i: Item) {
    setSheet(<RestockSheet item={i} onSave={(qty) => act(i.id, { action: "restock", qty })} onClose={() => setSheet(null)} />);
  }
  function blockedSheet(i: Item) {
    setSheet(<BlockedSheet item={i} onSave={(note) => act(i.id, { action: "blocked", note })} onClose={() => setSheet(null)} />);
  }
  function editSheet(i: Item | null) {
    setSheet(
      <ItemSheet
        item={i}
        onClose={() => setSheet(null)}
        onSave={async (fields) => {
          try {
            if (i) await api(`/api/staff/stock/${i.id}`, { method: "PATCH", body: JSON.stringify({ action: "edit", fields }) });
            else await api("/api/staff/stock", { method: "POST", body: JSON.stringify(fields) });
            setSheet(null);
            await load();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Could not save");
          }
        }}
        onDelete={
          i
            ? async () => {
                await api(`/api/staff/stock/${i.id}`, { method: "DELETE" });
                setSheet(null);
                await load();
              }
            : undefined
        }
      />
    );
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/staff/login");
    router.refresh();
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "pick", label: "To collect" },
    { id: "stock", label: "Stock" },
    { id: "log", label: "Activity" },
    ...(isManager ? [{ id: "team" as Tab, label: "Team" }] : []),
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-cream text-ink">
      <header className="sticky top-0 z-10 border-b border-ink/10 bg-cream px-4 pt-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div>
            <h1 className="font-display text-lg font-bold">Pick-up &amp; stock</h1>
            <p className="text-xs text-ink/60">{me ? `${me.name} · ${me.role}` : "Loading…"}</p>
          </div>
          <button onClick={logout} className="text-sm font-semibold text-ink/60 underline">
            Sign out
          </button>
        </div>
        <nav className="mx-auto mt-2 flex max-w-2xl">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                if (t.id === "log") markSeen();
              }}
              className={`flex-1 border-b-4 py-3 text-sm font-bold ${
                tab === t.id ? "border-mango text-ink" : "border-transparent text-ink/50"
              }`}
            >
              {t.label}
              {t.id === "pick" && pickCount > 0 && (
                <span className="ml-1.5 rounded-full bg-jerk-red px-2 py-0.5 text-xs text-cream">{pickCount}</span>
              )}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-4 pb-28">
        {error && (
          <div className="mb-3 rounded-xl border border-jerk-red bg-jerk-red/10 p-3 text-sm">{error}</div>
        )}
        {!loaded && !error && <p className="py-10 text-center text-ink/60">Loading…</p>}

        {loaded && tab !== "log" && tab !== "team" && unseen.length > 0 && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-ink/15 bg-white p-3 text-sm">
            <div className="space-y-1">
              {unseen.slice(0, 4).map((a) => (
                <div key={a.id}>
                  {a.type === "restocked" ? "✅ " : a.type === "blocked" ? "⚠️ " : "🔴 "}
                  {a.text} <span className="text-ink/50">· {a.byName}</span>
                </div>
              ))}
            </div>
            <button aria-label="Dismiss" onClick={markSeen} className="text-lg leading-none text-ink/50">
              ✕
            </button>
          </div>
        )}

        {loaded && tab === "pick" && <PickList items={items} onGot={restockSheet} onBlocked={blockedSheet} />}
        {loaded && tab === "stock" && (
          <StockList
            items={items}
            query={query}
            setQuery={setQuery}
            isManager={!!isManager}
            onOut={(i) => act(i.id, { action: "out" })}
            onLow={(i) => act(i.id, { action: "low" })}
            onRestock={restockSheet}
            onEdit={editSheet}
          />
        )}
        {loaded && tab === "log" && (
          <>
            <LogList activity={activity} />
            <div className="mt-6">
              <AddToPhone />
            </div>
          </>
        )}
        {loaded && tab === "team" && isManager && <Team myName={me?.name ?? ""} />}
      </main>

      {loaded && tab === "stock" && isManager && (
        <button
          onClick={() => editSheet(null)}
          className="fixed bottom-5 right-4 z-20 rounded-full bg-mango px-5 py-3.5 text-sm font-bold text-ink shadow-lg"
        >
          + Add item
        </button>
      )}

      {sheet && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center bg-ink/60"
          onClick={(e) => e.target === e.currentTarget && setSheet(null)}
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-auto rounded-t-2xl bg-cream p-4">{sheet}</div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- cards

function Badge({ status }: { status: Status }) {
  const style =
    status === "out"
      ? "bg-jerk-red/15 text-jerk-red-dark"
      : status === "low"
        ? "bg-gold/25 text-ink"
        : "bg-green-100 text-green-800";
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${style}`}>
      {status === "out" ? "Out" : status === "low" ? "Low" : "In stock"}
    </span>
  );
}

function ItemCard({ item, mode, children }: { item: Item; mode: "pick" | "stock"; children: React.ReactNode }) {
  const qty = item.qtyNeeded || item.reorderQty || 1;
  return (
    <div className="mb-2 rounded-xl border border-ink/10 bg-white p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold">{item.name}</div>
          {item.aisle && <div className="text-sm font-bold">Aisle {item.aisle}</div>}
          {item.detail && <div className="text-sm text-ink/60">{item.detail}</div>}
          <div className="text-sm text-ink/60">
            {mode === "pick"
              ? `Need about ${qty} ${unitFor(qty, item.unit)} · ${item.stock} ${unitFor(item.stock, item.unit)} in stock`
              : `${item.stock} ${unitFor(item.stock, item.unit)} in stock${item.location ? " · " + item.location : ""}`}
          </div>
        </div>
        <Badge status={item.status} />
      </div>
      {item.note && <div className="mt-2 rounded-lg bg-gold/20 px-2.5 py-1.5 text-sm">Note: {item.note}</div>}
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function PickList({ items, onGot, onBlocked }: { items: Item[]; onGot: (i: Item) => void; onBlocked: (i: Item) => void }) {
  const [copied, setCopied] = useState(false);
  const groups = useMemo(() => {
    const g: Record<string, Item[]> = {};
    items.filter(needs).forEach((i) => (g[i.location || NO_LOCATION] ??= []).push(i));
    Object.values(g).forEach((arr) =>
      arr.sort(
        (a, b) =>
          (a.aisle || "zz").localeCompare(b.aisle || "zz", undefined, { numeric: true }) || a.name.localeCompare(b.name)
      )
    );
    return g;
  }, [items]);
  const names = Object.keys(groups).sort();

  if (!names.length)
    return (
      <p className="py-12 text-center text-ink/60">
        {items.length ? "Nothing to collect. Everything is in stock. 🎉" : "No items yet. A manager can add them in Stock."}
      </p>
    );

  return (
    <div>
      {names.map((loc) => {
        const addr = groups[loc].find((i) => i.address)?.address;
        return (
          <section key={loc} className="mb-5">
            <h2 className="mb-2 flex items-baseline justify-between gap-2 font-display text-base font-bold">
              <span>
                {loc}
                {addr && <span className="block text-xs font-normal text-ink/60">{addr}</span>}
              </span>
              {loc !== NO_LOCATION && (
                <a
                  className="text-sm font-semibold text-jerk-red-dark underline"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr || loc)}`}
                >
                  Map ↗
                </a>
              )}
            </h2>
            {groups[loc].map((i) => (
              <ItemCard key={i.id} item={i} mode="pick">
                <button className={btnPrimary} onClick={() => onGot(i)}>
                  Got it
                </button>
                <button className={btn} onClick={() => onBlocked(i)}>
                  Couldn&rsquo;t get
                </button>
              </ItemCard>
            ))}
          </section>
        );
      })}
      <button
        className={btn}
        onClick={async () => {
          const text = names
            .map(
              (l) =>
                `${l}\n` +
                groups[l]
                  .map((i) => `- ${i.name} x ${i.qtyNeeded || i.reorderQty || 1} ${i.unit}${i.aisle ? " (aisle " + i.aisle + ")" : ""}`)
                  .join("\n")
            )
            .join("\n\n");
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          } catch {
            /* clipboard blocked */
          }
        }}
      >
        {copied ? "Copied ✓" : "Copy list (to paste in WhatsApp)"}
      </button>
    </div>
  );
}

function StockList(props: {
  items: Item[];
  query: string;
  setQuery: (q: string) => void;
  isManager: boolean;
  onOut: (i: Item) => void;
  onLow: (i: Item) => void;
  onRestock: (i: Item) => void;
  onEdit: (i: Item) => void;
}) {
  const rank = { out: 0, low: 1, ok: 2 } as const;
  const q = props.query.toLowerCase();
  const list = props.items
    .filter((i) => !q || `${i.name} ${i.location}`.toLowerCase().includes(q))
    .sort((a, b) => rank[a.status] - rank[b.status] || a.name.localeCompare(b.name));
  return (
    <div>
      <input
        type="search"
        placeholder="Search items or shops"
        value={props.query}
        onChange={(e) => props.setQuery(e.target.value)}
        className={`${field} mb-3`}
      />
      {list.map((i) => (
        <ItemCard key={i.id} item={i} mode="stock">
          {i.status !== "out" && (
            <button className={`${btn} text-jerk-red-dark`} onClick={() => props.onOut(i)}>
              Ran out
            </button>
          )}
          {i.status === "ok" && (
            <button className={btn} onClick={() => props.onLow(i)}>
              Running low
            </button>
          )}
          {i.status !== "ok" && (
            <button className={btnPrimary} onClick={() => props.onRestock(i)}>
              Restocked
            </button>
          )}
          {props.isManager && (
            <button className={btn} onClick={() => props.onEdit(i)}>
              Edit
            </button>
          )}
        </ItemCard>
      ))}
      {!list.length && <p className="py-10 text-center text-ink/60">No items found.</p>}
    </div>
  );
}

function LogList({ activity }: { activity: Activity[] }) {
  if (!activity.length) return <p className="py-12 text-center text-ink/60">No activity yet.</p>;
  const icon: Record<string, string> = { restocked: "✅", out: "🔴", low: "🟡", blocked: "⚠️", added: "➕" };
  return (
    <div>
      {activity.map((a) => (
        <div key={a.id} className="flex gap-3 border-b border-ink/10 py-3 text-sm">
          <span className="w-16 shrink-0 text-xs text-ink/50">{ago(a.at)}</span>
          <div>
            {icon[a.type] ?? ""} {a.text}
            <div className="text-xs text-ink/50">by {a.byName}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- sheets

function SheetTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-3 font-display text-lg font-bold">{children}</h3>;
}

function RestockSheet({ item, onSave, onClose }: { item: Item; onSave: (qty: number) => void; onClose: () => void }) {
  const [qty, setQty] = useState(String(item.qtyNeeded || item.reorderQty || 1));
  return (
    <div>
      <SheetTitle>Picked up: {item.name}</SheetTitle>
      <label className="mb-1 block text-sm text-ink/60">How many {item.unit || "units"} did you get?</label>
      <input autoFocus type="number" inputMode="decimal" min="0" value={qty} onChange={(e) => setQty(e.target.value)} className={field} />
      <div className="mt-4 flex gap-2">
        <button className={btnPrimary} onClick={() => onSave(Math.max(0, parseFloat(qty) || 0))}>
          Confirm, now in stock
        </button>
        <button className={btn} onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function BlockedSheet({ item, onSave, onClose }: { item: Item; onSave: (note: string) => void; onClose: () => void }) {
  const [note, setNote] = useState("");
  return (
    <div>
      <SheetTitle>Couldn&rsquo;t get: {item.name}</SheetTitle>
      <label className="mb-1 block text-sm text-ink/60">Note for the shop (optional)</label>
      <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Shop was out, try again Friday" className={field} />
      <div className="mt-4 flex gap-2">
        <button className={btnPrimary} onClick={() => onSave(note.trim())}>
          Send note
        </button>
        <button className={btn} onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function ItemSheet(props: {
  item: Item | null;
  onSave: (f: object) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const i = props.item;
  const [f, setF] = useState({
    name: i?.name ?? "",
    detail: i?.detail ?? "",
    location: i?.location ?? "",
    address: i?.address ?? "",
    aisle: i?.aisle ?? "",
    unit: i?.unit ?? "",
    stock: String(i?.stock ?? 0),
    lowAt: String(i?.lowAt ?? 1),
    reorderQty: String(i?.reorderQty ?? 1),
  });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const row = (label: string, k: keyof typeof f, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="mb-3 block text-sm text-ink/60">
      {label}
      <input value={f[k]} onChange={set(k)} className={`${field} mt-1`} {...extra} />
    </label>
  );
  return (
    <div>
      <SheetTitle>{i ? "Edit item" : "Add item"}</SheetTitle>
      {row("Item", "name", { placeholder: "e.g. Chicken thighs" })}
      {row("Pack size / details", "detail", { placeholder: "e.g. 1000 per pack, code 22781216" })}
      {row("Where to pick it up", "location", { placeholder: "e.g. Wing Yip" })}
      {row("Address or postcode (for the map link)", "address")}
      {row("Aisle / shelf", "aisle", { placeholder: "e.g. 14" })}
      <div className="grid grid-cols-2 gap-3">
        {row("Unit", "unit", { placeholder: "kg, boxes, packs" })}
        {row("In stock now", "stock", { type: "number", inputMode: "decimal" })}
        {row("Flag as low at or below", "lowAt", { type: "number", inputMode: "decimal" })}
        {row("Usual amount to buy", "reorderQty", { type: "number", inputMode: "decimal" })}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          className={btnPrimary}
          disabled={!f.name.trim()}
          onClick={() =>
            props.onSave({
              ...f,
              stock: parseFloat(f.stock) || 0,
              lowAt: parseFloat(f.lowAt) || 0,
              reorderQty: parseFloat(f.reorderQty) || 1,
            })
          }
        >
          {i ? "Save" : "Add item"}
        </button>
        <button className={btn} onClick={props.onClose}>
          Cancel
        </button>
        {props.onDelete && (
          <button
            className={`${btn} text-jerk-red-dark`}
            onClick={() => (confirmDelete ? props.onDelete?.() : setConfirmDelete(true))}
          >
            {confirmDelete ? "Tap again to delete" : "Delete"}
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- team (managers)

function Team({ myName }: { myName: string }) {
  const [team, setTeam] = useState<Member[]>([]);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [role, setRole] = useState<"driver" | "manager">("driver");
  const [msg, setMsg] = useState<string | null>(null);
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPin, setNewPin] = useState("");

  const load = useCallback(async () => {
    try {
      setTeam((await api<{ team: Member[] }>("/api/staff/team")).team);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not load team");
    }
  }, []);
  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  async function add() {
    setMsg(null);
    try {
      await api("/api/staff/team", { method: "POST", body: JSON.stringify({ name, pin, role }) });
      setName("");
      setPin("");
      setMsg("Added. Give them their name and PIN.");
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not add");
    }
  }
  async function patch(id: string, body: object, done?: string) {
    setMsg(null);
    try {
      await api(`/api/staff/team/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      if (done) setMsg(done);
      setResetFor(null);
      setNewPin("");
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not save");
    }
  }

  return (
    <div>
      <p className="mb-3 text-sm text-ink/60">
        Everyone signs in at this page with their name and a 6-digit PIN. Switch someone off and they&rsquo;re signed out straight away.
      </p>
      {msg && <div className="mb-3 rounded-xl border border-ink/15 bg-white p-3 text-sm">{msg}</div>}

      {team.map((m) => (
        <div key={m.id} className="mb-2 rounded-xl border border-ink/10 bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-semibold">
                {m.name} {!m.active && <span className="text-xs font-normal text-jerk-red-dark">(switched off)</span>}
              </div>
              <div className="text-sm text-ink/60">
                {m.role}
                {m.locked ? " · locked after wrong PINs" : ""}
              </div>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className={btn} onClick={() => setResetFor(resetFor === m.id ? null : m.id)}>
              Reset PIN
            </button>
            {m.name !== myName && (
              <button className={btn} onClick={() => patch(m.id, { active: !m.active })}>
                {m.active ? "Switch off" : "Switch on"}
              </button>
            )}
            {m.name !== myName && (
              <button className={btn} onClick={() => patch(m.id, { role: m.role === "driver" ? "manager" : "driver" })}>
                Make {m.role === "driver" ? "manager" : "driver"}
              </button>
            )}
          </div>
          {resetFor === m.id && (
            <div className="mt-2 flex gap-2">
              <input
                inputMode="numeric"
                maxLength={6}
                placeholder="New 6-digit PIN"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                className={field}
              />
              <button className={btnPrimary} disabled={newPin.length !== 6} onClick={() => patch(m.id, { pin: newPin }, "PIN changed.")}>
                Save
              </button>
            </div>
          )}
        </div>
      ))}

      <div className="mt-5 rounded-xl border border-ink/10 bg-white p-3">
        <h3 className="mb-2 font-display font-bold">Add someone</h3>
        <input placeholder="Name (they sign in with this)" value={name} onChange={(e) => setName(e.target.value)} className={`${field} mb-2`} />
        <input
          inputMode="numeric"
          maxLength={6}
          placeholder="6-digit PIN"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          className={`${field} mb-2`}
        />
        <select value={role} onChange={(e) => setRole(e.target.value as "driver" | "manager")} className={`${field} mb-3`}>
          <option value="driver">Driver</option>
          <option value="manager">Manager</option>
        </select>
        <button className={btnPrimary} disabled={name.trim().length < 2 || pin.length !== 6} onClick={add}>
          Add
        </button>
      </div>
    </div>
  );
}
