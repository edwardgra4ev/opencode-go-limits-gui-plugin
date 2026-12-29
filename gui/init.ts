import plugin from "@opencode/plugin"
import ui from "@opencode/ui"

type Meter = {
  id: string
  percent: number
  limited: boolean
  resetsAt: number
}

type UsageLimits = {
  meters: Meter[]
  fetchedAt: number
  error?: string
}

type Tone = "status-danger" | "status-warning" | "text-weak"

const REFRESH_MS = 60_000
const RETRY_MS = 5_000
const MAX_BOOT_ATTEMPTS = 12

function duration(until: number, now: number): string {
  const left = until - now
  if (!Number.isFinite(left) || left <= 0) return "0m"
  const minutes = Math.floor(left / 60_000)
  const days = Math.floor(minutes / 1440)
  if (days > 0) return `${days}d ${Math.floor((minutes % 1440) / 60)}h`
  const hours = Math.floor(minutes / 60)
  if (hours > 0) return `${hours}h ${minutes % 60}m`
  return `${minutes}m`
}

function toneFor(meter: Meter): Tone {
  if (meter.limited || meter.percent >= 100) return "status-danger"
  if (meter.percent >= 80) return "status-warning"
  return "text-weak"
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isMeter(value: unknown): value is Meter {
  if (!isRecord(value)) return false
  return (
    typeof value.id === "string" &&
    typeof value.percent === "number" &&
    typeof value.limited === "boolean" &&
    typeof value.resetsAt === "number"
  )
}

function parseLimits(payload: unknown): UsageLimits | undefined {
  if (!isRecord(payload)) return undefined
  if ("output" in payload && payload.output) return parseLimits(payload.output)
  if (!("meters" in payload)) return undefined
  const raw: unknown = payload.meters
  if (!Array.isArray(raw)) return undefined
  const items: unknown[] = raw
  const meters: Meter[] = []
  for (const item of items) {
    if (!isMeter(item)) return undefined
    meters.push(item)
  }
  const fetchedAt = typeof payload.fetchedAt === "number" ? payload.fetchedAt : 0
  const error = typeof payload.error === "string" ? payload.error : undefined
  return { meters, fetchedAt, error }
}

export default plugin.defineWindow((ctx) => {
  const Server = ctx.GetService("Server")
  const I18n = ctx.GetService("I18n")
  const changed = ctx.CreateSignal<[]>()

  const state: {
    meters: Meter[]
    error: string | undefined
    available: boolean
    now: number
  } = {
    meters: [],
    error: undefined,
    available: false,
    now: Date.now(),
  }

  let timer: number | undefined
  let disposed = false
  let bootAttempts = 0
  let inflight = false
  let queued = false
  let command: Contribution | undefined

  const schedule = (ms: number) => {
    if (timer !== undefined) clearTimeout(timer)
    timer = setTimeout(run, ms)
  }

  const refresh = async () => {
    try {
      const res = await Server.RpcAsync<unknown>("go-limits", "usage", {})
      if (!res.ok) throw new Error(res.error ?? `HTTP ${res.status}`)
      const result = parseLimits(res.json)
      if (!result) throw new Error("unexpected usage response")
      state.meters = result.meters
      state.error = result.error
      const wasAvailable = state.available
      state.available = true
      bootAttempts = 0
      if (!wasAvailable) command?.Refresh()
    } catch (failure) {
      state.meters = []
      state.error = failure instanceof Error ? failure.message : String(failure)
      bootAttempts += 1
    } finally {
      if (!disposed) changed.Fire()
    }
  }

  const run = () => {
    if (disposed) return
    if (inflight) {
      queued = true
      return
    }
    inflight = true
    timer = undefined
    state.now = Date.now()
    task.spawn(async () => {
      await refresh()
      inflight = false
      if (disposed) return
      if (queued) {
        queued = false
        run()
        return
      }
      if (state.available) schedule(REFRESH_MS)
      // The server plugin may not be registered yet at startup; retry a bounded number of times
      // so a server without the RPC (no OpenCode Go key) does not poll forever.
      else if (bootAttempts < MAX_BOOT_ATTEMPTS) schedule(RETRY_MS)
    })
  }

  const kick = () => {
    if (disposed) return
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    run()
  }

  const registerCommand = () => {
    command?.Withdraw()
    command = ctx.AddCommand({
      id: "refresh",
      title: I18n.T("command.refresh"),
      enabled: () => state.available,
      run: () => kick(),
    })
  }

  const i18nConnection = I18n.Changed.Connect(() => {
    if (!disposed) registerCommand()
  })

  ctx.Disposing.Connect(() => {
    disposed = true
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    i18nConnection.Disconnect()
  })

  registerCommand()
  run()

  ctx.AddSlot({
    id: "bar",
    at: "window.bottom",
    render: (view) => {
      const locale = I18n.Locale().id
      return view.Memo("bar", `${changed.Version()}:${locale}`, () => {
        if (!state.available) return null

        const t = (key: string, args?: Record<string, string>): string => I18n.T(key, args)
        const now = state.now

        const meters = state.meters.map((meter) => {
          const tone = toneFor(meter)
          const reset = t("reset", { time: duration(meter.resetsAt, now) })
          return ui.row(
            {
              key: `meter-${meter.id}`,
              gap: 6,
              align: "center",
              help: `${meter.percent}% · ${reset}`,
            },
            [
              ui.progressCircle({
                percentage: meter.percent,
                size: 16,
                appearance: "compact",
                strokeWidth: 2,
                progress: tone,
                track: "border-base",
              }),
              ui.text(t(`meter.${meter.id}`), { size: 11, color: "text-base", noWrap: true }),
              ui.text(`${Math.round(meter.percent)}%`, {
                size: 11,
                color: tone,
                tabular: true,
                minW: 30,
                textAlign: "end",
              }),
              ui.text(reset, { size: 11, color: "text-faint", noWrap: true }),
            ],
          )
        })

        let content = meters
        if (content.length === 0) {
          content = [
            ui.text(t("state.error", { message: state.error ?? "" }), {
              size: 11,
              color: state.error ? "status-danger" : "text-faint",
              help: state.error,
              noWrap: true,
            }),
          ]
        }

        return ui.row(
          {
            w: "full",
            gap: 16,
            align: "center",
            justify: "end",
            px: 12,
            py: 4,
            role: "status",
            label: t("a11y.label"),
          },
          [
            ui.text("Go", { size: 11, weight: "semibold", color: "text-strong", noWrap: true }),
            ...content,
          ],
        )
      })
    },
  })
})
