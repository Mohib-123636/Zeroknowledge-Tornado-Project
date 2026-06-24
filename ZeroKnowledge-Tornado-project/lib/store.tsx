"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  buildMerkleTree,
  makeCommitment,
  randomHex,
  type MerkleTree,
} from "@/lib/zk"

export interface Deposit {
  id: string
  commitment: string
  /** Only known for the user's own deposits (the fake ones stay anonymous). */
  secret?: string
  nullifier?: string
  label: string
  isUser: boolean
  timestamp: number
}

export interface LogEntry {
  id: string
  time: number
  kind: "info" | "success" | "error" | "step"
  message: string
}

interface MixerState {
  deposits: Deposit[]
  spentNullifiers: string[]
}

interface MixerContextValue extends MixerState {
  ready: boolean
  tree: MerkleTree | null
  root: string
  log: LogEntry[]
  addDeposit: (d: Omit<Deposit, "id" | "timestamp">) => void
  markSpent: (nullifierHash: string) => void
  isSpent: (nullifierHash: string) => boolean
  reset: () => void
  addLog: (kind: LogEntry["kind"], message: string) => void
  clearLog: () => void
}

const STORAGE_KEY = "zk-mixer-state-v1"

const MixerContext = createContext<MixerContextValue | null>(null)

function uid() {
  return Math.random().toString(36).slice(2, 10)
}

export function MixerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<MixerState>({ deposits: [], spentNullifiers: [] })
  const [tree, setTree] = useState<MerkleTree | null>(null)
  const [log, setLog] = useState<LogEntry[]>([])
  const [ready, setReady] = useState(false)
  const seeded = useRef(false)

  const addLog = useCallback((kind: LogEntry["kind"], message: string) => {
    setLog((prev) => [...prev, { id: uid(), time: Date.now(), kind, message }].slice(-200))
  }, [])

  const clearLog = useCallback(() => setLog([]), [])

  // ---- Load from localStorage, or seed with simulated deposits -------------
  useEffect(() => {
    if (seeded.current) return
    seeded.current = true

    const stored = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as MixerState
        setState(parsed)
        setReady(true)
        return
      } catch {
        // fall through to seeding
      }
    }

    // Seed 9 anonymous "other user" deposits so the anonymity set isn't empty.
    ;(async () => {
      const fakes: Deposit[] = []
      for (let i = 0; i < 9; i++) {
        const secret = randomHex(16)
        const nullifier = randomHex(16)
        const { commitment } = await makeCommitment(secret, nullifier)
        fakes.push({
          id: uid(),
          commitment,
          label: `Anonymous #${i + 1}`,
          isUser: false,
          timestamp: Date.now() - (9 - i) * 60000,
        })
      }
      setState({ deposits: fakes, spentNullifiers: [] })
      setReady(true)
    })()
  }, [])

  // ---- Persist to localStorage --------------------------------------------
  useEffect(() => {
    if (!ready) return
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state, ready])

  // ---- Rebuild the Merkle tree whenever the pool changes -------------------
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const leaves = state.deposits.map((d) => d.commitment)
      const built = await buildMerkleTree(leaves)
      if (!cancelled) setTree(built)
    })()
    return () => {
      cancelled = true
    }
  }, [state.deposits])

  const addDeposit = useCallback<MixerContextValue["addDeposit"]>((d) => {
    setState((prev) => ({
      ...prev,
      deposits: [...prev.deposits, { ...d, id: uid(), timestamp: Date.now() }],
    }))
  }, [])

  const markSpent = useCallback((nullifierHash: string) => {
    setState((prev) =>
      prev.spentNullifiers.includes(nullifierHash)
        ? prev
        : { ...prev, spentNullifiers: [...prev.spentNullifiers, nullifierHash] },
    )
  }, [])

  const isSpent = useCallback(
    (nullifierHash: string) => state.spentNullifiers.includes(nullifierHash),
    [state.spentNullifiers],
  )

  const reset = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY)
    seeded.current = false
    setState({ deposits: [], spentNullifiers: [] })
    setLog([])
    // Re-seed on next tick.
    ;(async () => {
      const fakes: Deposit[] = []
      for (let i = 0; i < 9; i++) {
        const secret = randomHex(16)
        const nullifier = randomHex(16)
        const { commitment } = await makeCommitment(secret, nullifier)
        fakes.push({
          id: uid(),
          commitment,
          label: `Anonymous #${i + 1}`,
          isUser: false,
          timestamp: Date.now() - (9 - i) * 60000,
        })
      }
      setState({ deposits: fakes, spentNullifiers: [] })
      seeded.current = true
    })()
  }, [])

  const value = useMemo<MixerContextValue>(
    () => ({
      ...state,
      ready,
      tree,
      root: tree?.root ?? "",
      log,
      addDeposit,
      markSpent,
      isSpent,
      reset,
      addLog,
      clearLog,
    }),
    [state, ready, tree, log, addDeposit, markSpent, isSpent, reset, addLog, clearLog],
  )

  return <MixerContext.Provider value={value}>{children}</MixerContext.Provider>
}

export function useMixer() {
  const ctx = useContext(MixerContext)
  if (!ctx) throw new Error("useMixer must be used within a MixerProvider")
  return ctx
}
