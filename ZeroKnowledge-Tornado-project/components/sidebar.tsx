"use client"

import { useState } from "react"
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  ChevronsUpDown,
  Home,
  Network,
  RotateCcw,
  Search,
  Shield,
  ShieldQuestion,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useMixer } from "@/lib/store"

export type SectionId =
  | "home"
  | "deposit"
  | "withdraw"
  | "merkle"
  | "zkp"
  | "resources"

interface NavItem {
  id: SectionId
  label: string
  icon: typeof Home
  hint: string
}

export const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", icon: Home, hint: "Overview" },
  { id: "deposit", label: "Deposit", icon: ArrowDownToLine, hint: "Commit a secret" },
  { id: "withdraw", label: "Withdraw", icon: ArrowUpFromLine, hint: "Prove & exit" },
  { id: "merkle", label: "Merkle Explorer", icon: Network, hint: "Tree & proofs" },
  { id: "zkp", label: "ZKP Simulator", icon: ShieldQuestion, hint: "Color-blind friend" },
  { id: "resources", label: "Resources", icon: BookOpen, hint: "Learn the theory" },
]

export function Sidebar({
  active,
  onSelect,
  open,
  onClose,
}: {
  active: SectionId
  onSelect: (id: SectionId) => void
  open: boolean
  onClose: () => void
}) {
  const { deposits, reset, addLog } = useMixer()
  const [query, setQuery] = useState("")

  const filtered = NAV_ITEMS.filter(
    (i) =>
      i.label.toLowerCase().includes(query.toLowerCase()) ||
      i.hint.toLowerCase().includes(query.toLowerCase()),
  )

  function handleReset() {
    reset()
    addLog("info", "Pool reset — re-seeded with fresh anonymous deposits.")
  }

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-300 md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Workspace header */}
        <div className="flex items-center gap-3 border-b border-sidebar-border p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_18px_oklch(0.58_0.22_25/45%)]">
            <Shield className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">ZK Mixer</p>
            <p className="truncate text-xs text-muted-foreground">Privacy Lab</p>
          </div>
          <ChevronsUpDown className="size-4 text-muted-foreground" />
          <button
            type="button"
            onClick={onClose}
            className="ml-1 rounded-md p-1 text-muted-foreground hover:bg-sidebar-accent md:hidden"
            aria-label="Close menu"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* New session / hero action */}
        <div className="p-3">
          <button
            type="button"
            onClick={() => onSelect("deposit")}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
          >
            <ArrowDownToLine className="size-4" />
            New Deposit
          </button>
        </div>

        {/* Search */}
        <div className="px-3 pb-2">
          <div className="flex items-center gap-2 rounded-lg border border-sidebar-border bg-input/40 px-3 py-2">
            <Search className="size-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search menu"
              className="w-full bg-transparent text-sm text-sidebar-foreground placeholder:text-muted-foreground focus:outline-none"
              aria-label="Search menu"
            />
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          <p className="px-2 pb-1 pt-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Menu
          </p>
          {filtered.map((item) => {
            const Icon = item.icon
            const isActive = item.id === active
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                  isActive
                    ? "bg-primary/15 font-semibold text-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent",
                )}
              >
                <Icon className={cn("size-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
                <span className="flex-1">{item.label}</span>
                {isActive && <span className="size-1.5 rounded-full bg-primary" />}
              </button>
            )
          })}
          {filtered.length === 0 && (
            <p className="px-3 py-4 text-sm text-muted-foreground">No matching options.</p>
          )}
        </nav>

        {/* Footer */}
        <div className="space-y-2 border-t border-sidebar-border p-3">
          <div className="flex items-center justify-between rounded-lg bg-sidebar-accent px-3 py-2 text-xs">
            <span className="text-muted-foreground">Anonymity set</span>
            <span className="font-mono font-semibold text-primary">{deposits.length}</span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-sidebar-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            Reset pool & logs
          </button>
        </div>
      </aside>
    </>
  )
}
