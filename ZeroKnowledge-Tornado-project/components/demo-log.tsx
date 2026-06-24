"use client"

import { useEffect, useRef } from "react"
import { Terminal, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useMixer } from "@/lib/store"

const KIND_STYLES: Record<string, string> = {
  info: "text-muted-foreground",
  step: "text-foreground",
  success: "text-primary",
  error: "text-destructive",
}

const KIND_PREFIX: Record<string, string> = {
  info: "·",
  step: "›",
  success: "✓",
  error: "✕",
}

export function DemoLog() {
  const { log, clearLog } = useMixer()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [log])

  return (
    <section className="flex h-full flex-col rounded-xl border border-border bg-card">
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <Terminal className="size-4 text-primary" />
          <h2 className="text-sm font-semibold">Demo Console</h2>
        </div>
        <button
          type="button"
          onClick={clearLog}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <Trash2 className="size-3.5" />
          Clear
        </button>
      </header>
      <div className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed">
        {log.length === 0 ? (
          <p className="text-muted-foreground">
            Console ready. Actions you take across the app will be logged here for your professor to follow.
          </p>
        ) : (
          log.map((entry) => (
            <div key={entry.id} className={cn("flex gap-2 py-0.5", KIND_STYLES[entry.kind])}>
              <span className="shrink-0 text-muted-foreground/60">
                {new Date(entry.time).toLocaleTimeString()}
              </span>
              <span className="shrink-0">{KIND_PREFIX[entry.kind]}</span>
              <span className="break-all">{entry.message}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </section>
  )
}
