"use client"

import { useState } from "react"
import { ArrowDownToLine, Dices, KeyRound, TriangleAlert } from "lucide-react"
import { useMixer } from "@/lib/store"
import { makeCommitment, randomHex, shortHash } from "@/lib/zk"
import { CopyButton } from "@/components/copy-button"

interface Note {
  secret: string
  nullifier: string
  commitment: string
}

export function DepositSection() {
  const { deposits, addDeposit, addLog } = useMixer()
  const [secret, setSecret] = useState("")
  const [nullifier, setNullifier] = useState("")
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<Note | null>(null)

  function autoGenerate() {
    setSecret(randomHex(16))
    setNullifier(randomHex(16))
  }

  async function handleDeposit() {
    const s = secret.trim()
    const n = nullifier.trim() || randomHex(16)
    if (!s) {
      addLog("error", "Deposit failed: a secret is required.")
      return
    }
    setBusy(true)
    addLog("step", "Computing commitment = SHA-256(secret ‖ nullifier)…")
    const { commitment, nullifierHash } = await makeCommitment(s, n)
    addDeposit({ commitment, secret: s, nullifier: n, label: "You", isUser: true })
    addLog("success", `Deposit added. Commitment ${shortHash(commitment)} joined the pool.`)
    addLog("info", `Nullifier hash (revealed only on withdraw): ${shortHash(nullifierHash)}`)
    setNote({ secret: s, nullifier: n, commitment })
    setSecret("")
    setNullifier("")
    setBusy(false)
  }

  const noteString = note ? JSON.stringify(note, null, 2) : ""

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Form */}
      <section className="lg:col-span-3 space-y-6">
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-2">
            <ArrowDownToLine className="size-5 text-primary" />
            <h2 className="text-lg font-semibold">Deposit (Commitment Phase)</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Enter any secret, or auto-generate one. We compute a SHA-256 commitment and add it to the
            shared mixing pool. The secret never leaves this step — only its hash is stored.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="secret" className="mb-1.5 block text-sm font-medium">
                Secret
              </label>
              <input
                id="secret"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="e.g. my-super-secret-42"
                className="w-full rounded-lg border border-input bg-input/40 px-3 py-2.5 font-mono text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>
            <div>
              <label htmlFor="nullifier" className="mb-1.5 block text-sm font-medium">
                Nullifier <span className="text-muted-foreground">(optional — auto if blank)</span>
              </label>
              <input
                id="nullifier"
                value={nullifier}
                onChange={(e) => setNullifier(e.target.value)}
                placeholder="prevents double-spending"
                className="w-full rounded-lg border border-input bg-input/40 px-3 py-2.5 font-mono text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={autoGenerate}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-secondary"
              >
                <Dices className="size-4" />
                Auto-generate
              </button>
              <button
                type="button"
                onClick={handleDeposit}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 disabled:opacity-50"
              >
                <ArrowDownToLine className="size-4" />
                {busy ? "Hashing…" : "Deposit into pool"}
              </button>
            </div>
          </div>
        </div>

        {note && (
          <div className="rounded-xl border border-primary/40 bg-primary/5 p-6">
            <div className="flex items-center gap-2 text-primary">
              <KeyRound className="size-5" />
              <h3 className="text-sm font-semibold">Save your secret note</h3>
            </div>
            <div className="mt-3 flex items-start gap-3 rounded-lg border border-primary/30 bg-card p-3 text-sm">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-muted-foreground">
                You need this exact secret &amp; nullifier to withdraw. If you lose it, your funds are
                locked forever — just like the real protocol.
              </p>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-background p-4 font-mono text-xs text-foreground">
              {noteString}
            </pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyButton value={note.secret} label="Copy secret" />
              <CopyButton value={note.nullifier} label="Copy nullifier" />
              <CopyButton value={noteString} label="Copy full note" />
            </div>
          </div>
        )}
      </section>

      {/* Pool */}
      <section className="lg:col-span-2">
        <div className="rounded-xl border border-border bg-card">
          <header className="flex items-center justify-between border-b border-border px-5 py-3">
            <h3 className="text-sm font-semibold">Mixing pool</h3>
            <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">
              {deposits.length} commitments
            </span>
          </header>
          <ul className="max-h-[28rem] divide-y divide-border overflow-y-auto">
            {deposits.map((d, i) => (
              <li key={d.id} className="flex items-center gap-3 px-5 py-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary font-mono text-xs text-muted-foreground">
                  {i}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-xs">{shortHash(d.commitment, 10, 8)}</p>
                  <p className="text-xs text-muted-foreground">{d.label}</p>
                </div>
                {d.isUser && (
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    YOURS
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
