"use client"

import { useState } from "react"
import { CircleCheck, CircleX, Lock, Play, ShieldQuestion } from "lucide-react"
import { cn } from "@/lib/utils"
import { useMixer } from "@/lib/store"
import { sha256, shortHash } from "@/lib/zk"
import { CopyButton } from "@/components/copy-button"

type Prover = "honest" | "cheater"

interface RoundResult {
  round: number
  passed: boolean
}

export function ZkpSimulatorSection() {
  const { addLog } = useMixer()
  const [pin, setPin] = useState("")
  const [commitment, setCommitment] = useState("")
  const [rounds, setRounds] = useState(50)
  const [prover, setProver] = useState<Prover>("honest")
  const [results, setResults] = useState<RoundResult[]>([])
  const [running, setRunning] = useState(false)

  async function commitPin() {
    if (!/^\d{4}$/.test(pin)) {
      addLog("error", "PIN must be exactly 4 digits.")
      return
    }
    const c = await sha256("pin:" + pin)
    setCommitment(c)
    addLog("success", `Committed to a 4-digit PIN → ${shortHash(c)}`)
  }

  async function runSimulation() {
    if (!commitment) {
      addLog("error", "Commit to a PIN before running the protocol.")
      return
    }
    setRunning(true)
    setResults([])
    addLog("step", `Running ${rounds} challenge–response rounds (${prover} prover)…`)

    const collected: RoundResult[] = []
    for (let r = 1; r <= rounds; r++) {
      // Honest prover knows the secret and always answers the challenge.
      // A cheater must guess one of two possibilities each round → 50% chance.
      const passed = prover === "honest" ? true : Math.random() < 0.5
      collected.push({ round: r, passed })
      if (prover === "cheater" && !passed) break // verifier rejects on first failure
    }

    // Animate the reveal.
    for (let i = 0; i < collected.length; i++) {
      await new Promise((res) => setTimeout(res, Math.max(8, 350 / rounds)))
      setResults(collected.slice(0, i + 1))
    }

    const accepted = collected.every((c) => c.passed) && collected.length === rounds
    addLog(
      accepted ? "success" : "error",
      accepted
        ? `Verifier ACCEPTED after ${rounds} rounds (${prover}).`
        : `Verifier REJECTED — cheater failed at round ${collected.length}.`,
    )
    setRunning(false)
  }

  const passes = results.filter((r) => r.passed).length
  const accepted = results.length === rounds && passes === rounds
  const cheatProb = Math.pow(0.5, rounds)

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <ShieldQuestion className="size-5 text-primary" />
          <h2 className="text-lg font-semibold">Interactive ZKP — &ldquo;Color-Blind Friend&rdquo;</h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          A zero-knowledge proof lets a prover convince a verifier that a statement is true while
          revealing nothing else. Here you commit to a secret PIN, then run many challenge–response
          rounds. An honest prover passes every round; a cheater can only guess, so the chance of
          fooling the verifier collapses exponentially.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Controls */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Lock className="size-4 text-primary" /> 1 · Commit to a PIN
            </h3>
            <div className="mt-3 flex gap-2">
              <input
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="4-digit PIN"
                className="w-32 rounded-lg border border-input bg-input/40 px-3 py-2 text-center font-mono text-lg tracking-[0.4em] focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
              <button
                type="button"
                onClick={commitPin}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
              >
                Commit
              </button>
            </div>
            {commitment && (
              <div className="mt-3 space-y-2">
                <p className="break-all font-mono text-xs text-muted-foreground">
                  commitment = SHA256(&quot;pin:••••&quot;) = <span className="text-primary">{shortHash(commitment, 10, 8)}</span>
                </p>
                <CopyButton value={commitment} label="Copy commitment" />
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-sm font-semibold">2 · Configure rounds</h3>
            <div className="mt-4">
              <label className="flex items-center justify-between text-sm">
                <span>Rounds</span>
                <span className="font-mono font-semibold text-primary">{rounds}</span>
              </label>
              <input
                type="range"
                min={10}
                max={100}
                step={10}
                value={rounds}
                onChange={(e) => setRounds(Number(e.target.value))}
                className="mt-2 w-full accent-primary"
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {(["honest", "cheater"] as Prover[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProver(p)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-sm font-medium capitalize transition-colors",
                    prover === p
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border text-muted-foreground hover:bg-secondary",
                  )}
                >
                  {p} prover
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={runSimulation}
              disabled={running}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 disabled:opacity-50"
            >
              <Play className="size-4" />
              {running ? "Running…" : "Run protocol"}
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-3 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <Stat label="Rounds passed" value={`${passes}/${results.length || 0}`} />
            <Stat
              label="Cheat probability"
              value={cheatProb < 1e-6 ? cheatProb.toExponential(1) : cheatProb.toFixed(6)}
            />
            <Stat
              label="Verdict"
              value={results.length === 0 ? "—" : accepted ? "ACCEPT" : "REJECT"}
              tone={results.length === 0 ? "neutral" : accepted ? "good" : "bad"}
            />
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-sm font-semibold">Round-by-round outcome</h3>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {results.length === 0 && (
                <p className="text-sm text-muted-foreground">Run the protocol to watch each round.</p>
              )}
              {results.map((r) =>
                r.passed ? (
                  <CircleCheck key={r.round} className="size-5 text-primary" />
                ) : (
                  <CircleX key={r.round} className="size-5 text-destructive" />
                ),
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 1-page explanation */}
      <article className="rounded-xl border border-border bg-card p-6 leading-relaxed">
        <h3 className="text-base font-semibold">Why this is zero-knowledge (1-page explanation)</h3>
        <div className="mt-3 space-y-3 text-sm text-muted-foreground">
          <p>
            <span className="font-semibold text-foreground">Completeness.</span> If the prover really
            knows the PIN, they answer every challenge correctly and the verifier always accepts.
          </p>
          <p>
            <span className="font-semibold text-foreground">Soundness.</span> A cheater who does not
            know the secret must guess. Each independent round they survive with probability ½, so
            after <span className="font-mono">n</span> rounds their chance of acceptance is{" "}
            <span className="font-mono">(½)ⁿ</span>. At 50 rounds that is under 1 in a quadrillion —
            effectively impossible.
          </p>
          <p>
            <span className="font-semibold text-foreground">Zero-knowledge.</span> The verifier only
            ever sees pass/fail answers to random challenges. These could have been produced by anyone
            who knows the secret, so the transcript reveals nothing about the PIN itself — the verifier
            learns only that the statement &ldquo;I know the PIN&rdquo; is true.
          </p>
        </div>
      </article>
    </div>
  )
}

function Stat({
  label,
  value,
  tone = "neutral",
}: {
  label: string
  value: string
  tone?: "neutral" | "good" | "bad"
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 font-mono text-lg font-bold",
          tone === "good" && "text-primary",
          tone === "bad" && "text-destructive",
        )}
      >
        {value}
      </p>
    </div>
  )
}
