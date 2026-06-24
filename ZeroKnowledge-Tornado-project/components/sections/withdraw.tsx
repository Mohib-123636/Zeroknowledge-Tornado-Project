"use client"

import { useState } from "react"
import { ArrowUpFromLine, BadgeCheck, Ban, ShieldCheck } from "lucide-react"
import { useMixer } from "@/lib/store"
import {
  buildMerkleTree,
  computeNullifierHash,
  getMerkleProof,
  makeCommitment,
  shortHash,
  verifyMerkleProof,
  type MerkleProof,
} from "@/lib/zk"
import { CopyButton } from "@/components/copy-button"

type Status = "idle" | "ok" | "fail"

interface ProofResult {
  status: Status
  message: string
  proof?: MerkleProof
  computedRoot?: string
}

export function WithdrawSection({ onSuccess }: { onSuccess: () => void }) {
  const { deposits, root, isSpent, markSpent, addLog } = useMixer()
  const [secret, setSecret] = useState("")
  const [nullifier, setNullifier] = useState("")
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ProofResult | null>(null)

  async function handleWithdraw() {
    const s = secret.trim()
    const n = nullifier.trim()
    if (!s || !n) {
      setResult({ status: "fail", message: "Both the secret and nullifier are required." })
      addLog("error", "Withdraw failed: missing secret or nullifier.")
      return
    }

    setBusy(true)
    setResult(null)
    addLog("step", "Recomputing commitment from your secret + nullifier…")

    const { commitment, nullifierHash } = await makeCommitment(s, n)
    const index = deposits.findIndex((d) => d.commitment === commitment)

    if (index === -1) {
      setBusy(false)
      setResult({
        status: "fail",
        message: "No matching commitment in the pool. The secret/nullifier pair is not a member.",
      })
      addLog("error", "Verification failed: commitment not found in the anonymity set.")
      return
    }

    // Nullifier check — prevents double spending.
    if (isSpent(nullifierHash)) {
      setBusy(false)
      setResult({
        status: "fail",
        message: "Double-spend blocked: this nullifier has already been used to withdraw.",
      })
      addLog("error", `Double-spend blocked for nullifier ${shortHash(nullifierHash)}.`)
      return
    }

    addLog("step", `Commitment found at leaf #${index}. Building Merkle proof…`)
    const tree = await buildMerkleTree(deposits.map((d) => d.commitment))
    const proof = getMerkleProof(tree, index)
    const { computedRoot, valid } = await verifyMerkleProof(proof)

    addLog("step", "Verifier recomputing root from leaf + sibling path only…")

    if (!valid || computedRoot !== root) {
      setBusy(false)
      setResult({ status: "fail", message: "Merkle proof did not reconstruct the published root." })
      addLog("error", "Verification failed: proof root mismatch.")
      return
    }

    markSpent(nullifierHash)
    setResult({
      status: "ok",
      message: "Zero-knowledge withdrawal verified. The link to your deposit stays hidden.",
      proof,
      computedRoot,
    })
    addLog("success", `Withdrawal verified! Nullifier ${shortHash(nullifierHash)} marked as spent.`)
    setBusy(false)
    onSuccess()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <section className="lg:col-span-3 space-y-6">
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-2">
            <ArrowUpFromLine className="size-5 text-primary" />
            <h2 className="text-lg font-semibold">Withdraw (ZK Proof Phase)</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Provide your original secret and nullifier. We prove your commitment is in the Merkle tree
            and that the nullifier is unused — the verifier confirms validity without learning which
            deposit is yours.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="w-secret" className="mb-1.5 block text-sm font-medium">
                Secret
              </label>
              <input
                id="w-secret"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="paste your saved secret"
                className="w-full rounded-lg border border-input bg-input/40 px-3 py-2.5 font-mono text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>
            <div>
              <label htmlFor="w-nullifier" className="mb-1.5 block text-sm font-medium">
                Nullifier
              </label>
              <input
                id="w-nullifier"
                value={nullifier}
                onChange={(e) => setNullifier(e.target.value)}
                placeholder="paste your saved nullifier"
                className="w-full rounded-lg border border-input bg-input/40 px-3 py-2.5 font-mono text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>
            <button
              type="button"
              onClick={handleWithdraw}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 disabled:opacity-50"
            >
              <ShieldCheck className="size-4" />
              {busy ? "Generating proof…" : "Generate proof & withdraw"}
            </button>
          </div>
        </div>

        {result && (
          <div
            className={`rounded-xl border p-6 ${
              result.status === "ok"
                ? "border-primary/40 bg-primary/5"
                : "border-destructive/50 bg-destructive/5"
            }`}
          >
            <div
              className={`flex items-center gap-2 ${
                result.status === "ok" ? "text-primary" : "text-destructive"
              }`}
            >
              {result.status === "ok" ? <BadgeCheck className="size-5" /> : <Ban className="size-5" />}
              <h3 className="text-sm font-semibold">
                {result.status === "ok" ? "Withdrawal verified" : "Verification rejected"}
              </h3>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{result.message}</p>
          </div>
        )}
      </section>

      {/* Proof JSON */}
      <section className="lg:col-span-2">
        <div className="rounded-xl border border-border bg-card">
          <header className="flex items-center justify-between border-b border-border px-5 py-3">
            <h3 className="text-sm font-semibold">Merkle proof (JSON)</h3>
            {result?.proof && <CopyButton value={JSON.stringify(result.proof, null, 2)} />}
          </header>
          <div className="p-4">
            {result?.proof ? (
              <pre className="max-h-[28rem] overflow-auto rounded-lg border border-border bg-background p-4 font-mono text-[11px] leading-relaxed">
                {JSON.stringify(result.proof, null, 2)}
              </pre>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">
                Generate a proof to see the sibling path the verifier uses to rebuild the root.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
