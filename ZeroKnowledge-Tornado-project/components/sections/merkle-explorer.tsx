"use client"

import { useMemo, useState } from "react"
import { Network } from "lucide-react"
import { cn } from "@/lib/utils"
import { useMixer } from "@/lib/store"
import { getMerkleProof, shortHash } from "@/lib/zk"
import { CopyButton } from "@/components/copy-button"

export function MerkleExplorerSection() {
  const { tree, deposits, root } = useMixer()
  const [selected, setSelected] = useState<number | null>(null)

  const proof = useMemo(() => {
    if (tree && selected !== null && selected < deposits.length) {
      return getMerkleProof(tree, selected)
    }
    return null
  }, [tree, selected, deposits.length])

  // Which node index lies on the proof path at each level (for highlighting).
  const pathByLevel = useMemo(() => {
    const map: Record<number, number> = {}
    if (selected === null) return map
    let idx = selected
    const levels = tree?.levels.length ?? 0
    for (let l = 0; l < levels; l++) {
      map[l] = idx
      idx = Math.floor(idx / 2)
    }
    return map
  }, [selected, tree])

  if (!tree) {
    return <p className="text-sm text-muted-foreground">Building tree…</p>
  }

  // Display from root (top) down to leaves (bottom).
  const displayLevels = [...tree.levels].reverse()

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <Network className="size-5 text-primary" />
          <h2 className="text-lg font-semibold">Merkle Tree Explorer</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Every commitment is a leaf. Pairs are hashed up the tree until a single root remains. Click
          any leaf to highlight its authentication path and generate a Merkle proof.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded bg-primary" /> Root
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded bg-primary/40 ring-1 ring-primary" /> On path
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded bg-chart-2/50" /> Sibling used
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded bg-secondary" /> Other node
          </span>
        </div>
      </div>

      {/* Tree visualization */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card p-6">
        <div className="flex min-w-max flex-col gap-6">
          {displayLevels.map((nodes, displayIdx) => {
            const level = tree.levels.length - 1 - displayIdx
            const isLeafLevel = level === 0
            const isRoot = level === tree.levels.length - 1
            return (
              <div key={level} className="flex flex-col items-center gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {isRoot ? "Root" : isLeafLevel ? "Leaves" : `Level ${level}`}
                </span>
                <div className="flex flex-wrap justify-center gap-3">
                  {nodes.map((node, i) => {
                    const onPath = pathByLevel[level] === i && selected !== null
                    const isSibling =
                      selected !== null &&
                      !onPath &&
                      pathByLevel[level] !== undefined &&
                      Math.floor(i / 2) === Math.floor(pathByLevel[level] / 2)
                    const clickable = isLeafLevel && i < deposits.length
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={!clickable}
                        onClick={() => clickable && setSelected(i === selected ? null : i)}
                        className={cn(
                          "rounded-lg border px-3 py-2 font-mono text-[11px] transition-colors",
                          isRoot && "border-primary bg-primary text-primary-foreground",
                          !isRoot && onPath && "border-primary bg-primary/40 text-foreground",
                          !isRoot && isSibling && "border-chart-2/60 bg-chart-2/30 text-foreground",
                          !isRoot && !onPath && !isSibling && "border-border bg-secondary text-muted-foreground",
                          clickable && "cursor-pointer hover:border-primary",
                        )}
                        title={node}
                      >
                        {shortHash(node, 5, 4)}
                        {isLeafLevel && i < deposits.length && (
                          <span className="ml-1 text-[9px] opacity-70">#{i}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Proof output */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-sm font-semibold">Root</h3>
          <p className="mt-2 break-all font-mono text-xs text-primary">{root}</p>
          <div className="mt-3">
            <CopyButton value={root} label="Copy root" />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card">
          <header className="flex items-center justify-between border-b border-border px-5 py-3">
            <h3 className="text-sm font-semibold">
              {proof ? `Merkle proof for leaf #${proof.leafIndex}` : "Merkle proof"}
            </h3>
            {proof && <CopyButton value={JSON.stringify(proof, null, 2)} />}
          </header>
          <div className="p-4">
            {proof ? (
              <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-background p-4 font-mono text-[11px] leading-relaxed">
                {JSON.stringify(proof, null, 2)}
              </pre>
            ) : (
              <p className="p-2 text-sm text-muted-foreground">
                Select a leaf above to generate its proof.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
