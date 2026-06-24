"use client"

import { useState } from "react"
import { BookOpen, ShieldAlert, Target, Users } from "lucide-react"
import { useMixer } from "@/lib/store"

const CONCEPTS = [
  {
    term: "Commitment",
    def: "A hash that hides a secret while binding you to it: SHA-256(secret ‖ nullifier). You can later prove you made it without revealing the secret.",
  },
  {
    term: "Merkle Tree",
    def: "A binary tree of hashes whose single root commits to every leaf. Membership can be proven with just log₂(n) sibling hashes.",
  },
  {
    term: "Nullifier",
    def: "A one-time value revealed on withdrawal. Publishing its hash prevents the same deposit from being spent twice — without identifying the deposit.",
  },
  {
    term: "Anonymity Set",
    def: "The pool of indistinguishable deposits. The larger the set, the harder it is to link a withdrawal back to a specific deposit.",
  },
]

const COMPARISON = [
  { feature: "Hashing", sim: "Web Crypto SHA-256", real: "Pedersen / MiMC (ZK-friendly)" },
  { feature: "Membership proof", sim: "Merkle proof + recompute root", real: "zk-SNARK over Merkle path" },
  { feature: "Double-spend guard", sim: "Nullifier hash set", real: "On-chain nullifier mapping" },
  { feature: "Trust", sim: "Runs locally in your browser", real: "Ethereum smart contracts" },
  { feature: "Value moved", sim: "Educational, no real funds", real: "Real ETH / ERC-20" },
]

export function ResourcesSection() {
  const { deposits, addLog } = useMixer()
  const [attack, setAttack] = useState<{ guess: number; correct: boolean } | null>(null)

  function runAttack() {
    const n = deposits.length
    if (n === 0) return
    // The attacker only sees the root + a valid membership proof. The proof
    // proves "some leaf is in the tree" — it does NOT reveal which one. So the
    // best an attacker can do is guess uniformly at random.
    const guess = Math.floor(Math.random() * n)
    const correct = Math.random() < 1 / n
    setAttack({ guess, correct })
    addLog(
      "info",
      `Linkage attack: guessed deposit #${guess}. Success chance was 1/${n} ≈ ${(100 / n).toFixed(1)}%.`,
    )
  }

  const n = deposits.length

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <BookOpen className="size-5 text-primary" />
          <h2 className="text-lg font-semibold">Educational Resources</h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Key concepts, how this simulator maps onto the real Tornado Cash protocol, and a live
          demonstration of why an outsider cannot link a deposit to a withdrawal.
        </p>
      </div>

      {/* Concepts */}
      <section className="grid gap-4 sm:grid-cols-2">
        {CONCEPTS.map((c) => (
          <div key={c.term} className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-primary">{c.term}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{c.def}</p>
          </div>
        ))}
      </section>

      {/* Comparison */}
      <section className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-sm font-semibold">This simulator vs. real Tornado Cash</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Aspect</th>
                <th className="py-2 pr-4 font-medium">This demo</th>
                <th className="py-2 font-medium">Real protocol</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((row) => (
                <tr key={row.feature} className="border-b border-border/60">
                  <td className="py-2.5 pr-4 font-medium">{row.feature}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{row.sim}</td>
                  <td className="py-2.5 text-muted-foreground">{row.real}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Anonymity + attack */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Users className="size-4 text-primary" /> Why withdrawals stay unlinkable
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            An observer sees only the public Merkle root and a membership proof. The proof confirms
            that <em>some</em> commitment is in the tree, but the zero-knowledge property hides{" "}
            <em>which</em> one. With {n} indistinguishable deposits, any of them is equally likely to
            be the source.
          </p>
          <div className="mt-4 rounded-lg border border-border bg-background p-4 text-center">
            <p className="text-xs text-muted-foreground">Best-case linkage probability</p>
            <p className="mt-1 font-mono text-2xl font-bold text-primary">
              1 / {n} ≈ {n ? (100 / n).toFixed(1) : "0"}%
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Target className="size-4 text-primary" /> Simulate a linkage attack
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Play the attacker: try to point at the deposit behind a withdrawal using only public data.
          </p>
          <button
            type="button"
            onClick={runAttack}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
          >
            <ShieldAlert className="size-4" />
            Run attack
          </button>
          {attack && (
            <div
              className={`mt-4 rounded-lg border p-4 text-sm ${
                attack.correct
                  ? "border-destructive/50 bg-destructive/5 text-destructive"
                  : "border-primary/40 bg-primary/5 text-primary"
              }`}
            >
              Attacker guessed deposit #{attack.guess}.{" "}
              {attack.correct
                ? "Lucky correct guess — but only a 1-in-N coincidence, not a real link."
                : "Wrong. The proof leaked nothing; the attacker could only guess."}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
