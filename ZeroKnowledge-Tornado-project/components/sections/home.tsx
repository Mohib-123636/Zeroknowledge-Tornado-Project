"use client"

import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  Lock,
  Network,
  ShieldCheck,
  ShieldQuestion,
  Sparkles,
} from "lucide-react"
import { useMixer } from "@/lib/store"
import { shortHash } from "@/lib/zk"
import type { SectionId } from "@/components/sidebar"

const FLOW = [
  {
    icon: ArrowDownToLine,
    title: "1 · Deposit",
    body: "You commit a secret. We store only SHA-256(secret‖nullifier) — never the secret itself.",
  },
  {
    icon: Network,
    title: "2 · Merkle Tree",
    body: "All commitments become leaves of a Merkle tree. The single root summarises the whole pool.",
  },
  {
    icon: ShieldQuestion,
    title: "3 · ZK Proof",
    body: "On exit you prove your commitment is in the tree — without revealing which leaf is yours.",
  },
  {
    icon: ArrowUpFromLine,
    title: "4 · Withdraw",
    body: "A nullifier is published to block double-spends. The link to your deposit is broken.",
  },
]

export function HomeSection({ onNavigate }: { onNavigate: (id: SectionId) => void }) {
  const { deposits, root, spentNullifiers } = useMixer()

  const stats = [
    { label: "Anonymity set", value: deposits.length, icon: ShieldCheck },
    { label: "Spent nullifiers", value: spentNullifiers.length, icon: Lock },
    { label: "Merkle root", value: shortHash(root, 6, 4), icon: Network, mono: true },
  ]

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 md:p-10">
        <div className="absolute -right-16 -top-16 size-56 rounded-full bg-primary/10 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            Educational ZKP & Merkle Tree Simulator
          </span>
          <h1 className="mt-4 text-pretty text-3xl font-bold tracking-tight md:text-4xl">
            A privacy mixer that proves membership without revealing identity.
          </h1>
          <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
            This interactive lab recreates the core ideas behind Tornado Cash: cryptographic
            commitments, Merkle proofs, nullifiers, and zero-knowledge verification. Everything runs
            locally in your browser using the real Web Crypto SHA-256 API — no servers, no fees.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate("deposit")}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
            >
              <ArrowDownToLine className="size-4" />
              Make a deposit
            </button>
            <button
              type="button"
              onClick={() => onNavigate("resources")}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-secondary"
            >
              <BookOpen className="size-4" />
              Read the theory
            </button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <Icon className="size-4 text-primary" />
              </div>
              <p className={`mt-2 text-2xl font-bold ${s.mono ? "font-mono text-xl" : ""}`}>
                {s.value}
              </p>
            </div>
          )
        })}
      </section>

      {/* How it works */}
      <section>
        <h2 className="text-lg font-semibold">How the mixer works</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FLOW.map((step) => {
            const Icon = step.icon
            return (
              <div key={step.title} className="rounded-xl border border-border bg-card p-5">
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Icon className="size-5" />
                </div>
                <h3 className="mt-3 text-sm font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
