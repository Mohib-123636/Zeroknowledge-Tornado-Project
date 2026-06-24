"use client"

import { useState } from "react"
import { Menu } from "lucide-react"
import { MixerProvider } from "@/lib/store"
import { Sidebar, NAV_ITEMS, type SectionId } from "@/components/sidebar"
import { DemoLog } from "@/components/demo-log"
import { Confetti } from "@/components/confetti"
import { HomeSection } from "@/components/sections/home"
import { DepositSection } from "@/components/sections/deposit"
import { WithdrawSection } from "@/components/sections/withdraw"
import { MerkleExplorerSection } from "@/components/sections/merkle-explorer"
import { ZkpSimulatorSection } from "@/components/sections/zkp-simulator"
import { ResourcesSection } from "@/components/sections/resources"

export default function Page() {
  return (
    <MixerProvider>
      <App />
    </MixerProvider>
  )
}

function App() {
  const [active, setActive] = useState<SectionId>("home")
  const [menuOpen, setMenuOpen] = useState(false)
  const [confetti, setConfetti] = useState(0)

  const current = NAV_ITEMS.find((i) => i.id === active)

  function select(id: SectionId) {
    setActive(id)
    setMenuOpen(false)
  }

  return (
    <div className="min-h-svh bg-background">
      <Confetti fire={confetti} />
      <Sidebar active={active} onSelect={select} open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="md:pl-72">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background/80 px-4 py-3 backdrop-blur md:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="rounded-md border border-border p-2 text-muted-foreground hover:bg-secondary md:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-4" />
          </button>
          <div>
            <h1 className="text-base font-semibold leading-tight">{current?.label}</h1>
            <p className="text-xs text-muted-foreground">{current?.hint}</p>
          </div>
        </header>

        {/* Content + console */}
        <main className="grid gap-6 p-4 md:p-8 xl:grid-cols-[1fr_360px]">
          <div className="min-w-0">
            {active === "home" && <HomeSection onNavigate={select} />}
            {active === "deposit" && <DepositSection />}
            {active === "withdraw" && <WithdrawSection onSuccess={() => setConfetti((c) => c + 1)} />}
            {active === "merkle" && <MerkleExplorerSection />}
            {active === "zkp" && <ZkpSimulatorSection />}
            {active === "resources" && <ResourcesSection />}
          </div>

          <aside className="hidden xl:block">
            <div className="sticky top-24 h-[calc(100svh-8rem)]">
              <DemoLog />
            </div>
          </aside>
        </main>
      </div>
    </div>
  )
}
