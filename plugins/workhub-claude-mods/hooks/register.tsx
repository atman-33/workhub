import type { Register } from 'claude-code'

const PANE = 'workhub-tasks'
const REFRESH_MS = 15000
const FILTER_KEY = 'projectFilter'
const INBOX_KEY = 'showInbox'
const VIEW_KEY = 'viewMode'
const UNSCHED_KEY = 'showUnscheduled'
const FINISHED_KEY = 'showFinished'
const GAP_MIN_MINUTES = 15
const DEFAULT_WORK_HOURS: WorkHours = { startMin: 9 * 60, endMin: 18 * 60 }
const ALL = '__all__'
const NONE = '__none__' // tasks with no `project`

type ViewMode = 'status' | 'today'
export type WorkHours = { startMin: number; endMin: number }

type Task = {
  id: string
  title: string
  status: string
  blocked: boolean
  blockedNote: string
  blockedSince: string // YYYY-MM-DD, empty when unknown
  order: number | undefined // manual position within a status column; undefined = never ordered
  dependsOn: string[]
  waitingOn: string[] // predecessors not yet in review or done, filled in by load()
  scheduled: string // YYYY-MM-DD HH:MM (local time), empty when unscheduled
  duration: number | undefined // optional estimated minutes
  completed: string
  project: string
  backlog: string
  file: string // absolute path of the task note
  backlogFile?: string // absolute path of the backlog entry note, when found
}

export type ScheduleEvent = {
  startMin: number
  endMin: number
  start: string
  end: string
  title: string
  label?: string // the `[..]` in front of the title, when written
}

export type TimelineItem =
  | { kind: 'event'; startMin: number; endMin: number; time: string; title: string; label?: string }
  | { kind: 'task'; startMin: number; endMin: number; time: string; task: Task }
  | { kind: 'gap'; startMin: number; endMin: number; time: string; minutes: number }

// ---------------------------------------------------------------- icons
// Lucide-style line icons, 16px. SVG cannot inherit theme colors, so each
// carries a mid-tone stroke that reads on both light and dark.
const GRAY = '#8b8f98'
const ICON_BODY: Record<string, string> = {
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/>',
  backlog:
    '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
  doing: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  review: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  todo: '<circle cx="12" cy="12" r="9"/>',
  done: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  inbox:
    '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  folder:
    '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  branch:
    '<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  hourglass:
    '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
  list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>',
}

const NOW_LINE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="8" viewBox="0 0 260 8">' +
  '<circle cx="4" cy="4" r="3" fill="#ef4444"/>' +
  '<line x1="7" y1="4" x2="260" y2="4" stroke="#ef4444" stroke-width="1.5"/>' +
  '</svg>'

function svg(name: string, color: string): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" ' +
    `fill="none" stroke="${color}" color="${color}" stroke-width="1.75" ` +
    'stroke-linecap="round" stroke-linejoin="round">' +
    ICON_BODY[name] +
    '</svg>'
  )
}

// Sections in display order. Inbox holds what is parked, so the pane hides it
// until the person turns it on.
const SECTIONS = [
  { status: 'doing', icon: 'doing', color: '#3b82f6', emoji: '🔵', label: 'Doing' },
  { status: 'review', icon: 'review', color: '#a855f7', emoji: '🟣', label: 'Review' },
  { status: 'todo', icon: 'todo', color: GRAY, emoji: '⚪', label: 'ToDo' },
  { status: 'inbox', icon: 'inbox', color: '#a1a1aa', emoji: '📥', label: 'Inbox' },
  { status: 'done', icon: 'done', color: '#22c55e', emoji: '✅', label: 'Done' },
] as const

// A select makes a task row taller than a line of text. This invisible image
// gives the other timeline rows the same height (px).
const ROW_HEIGHT = 36
const ROW_SPACER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="${ROW_HEIGHT}"></svg>`

// Meetings stand out and breaks recede; any other label is one plain color.
function labelColor(label: string): string {
  if (label === 'MTG') return 'yellow'
  return label === '休憩' ? GRAY : 'blue'
}

// ---------------------------------------------------------------- tasks
function field(head: string, key: string): string {
  const m = head.match(new RegExp(`^${key}:[ \t]*(.*)$`, 'm'))
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : ''
}

const unquote = (v: string) => v.trim().replace(/^["']|["']$/g, '')

// A YAML list written inline (`[T-1, T-2]`) or as a block (`- T-1` lines).
function listField(head: string, key: string): string[] {
  const m = head.match(new RegExp(`^${key}:[ \t]*(.*)$`, 'm'))
  if (!m) return []
  const inline = m[1].trim()
  if (inline.startsWith('[')) {
    return inline.replace(/^\[|\]$/g, '').split(',').map(unquote).filter(Boolean)
  }
  if (inline) return [unquote(inline)]
  const out: string[] = []
  for (const line of head.slice((m.index ?? 0) + m[0].length).split('\n').slice(1)) {
    const item = line.match(/^\s*-\s*(.+)$/)
    if (!item) break
    out.push(unquote(item[1]))
  }
  return out
}

function orderOf(raw: string): number | undefined {
  const n = raw.trim() === '' ? NaN : Number(raw)
  return Number.isFinite(n) ? n : undefined
}

// The app's column order: manual `order` first (smallest on top), tasks that
// were never ordered after them, then by id.
function byOrder(a: Task, b: Task): number {
  const ao = a.order ?? Infinity
  const bo = b.order ?? Infinity
  if (ao !== bo) return ao < bo ? -1 : 1
  return a.id.localeCompare(b.id)
}

function durationOf(raw: string): number | undefined {
  const n = raw.trim() === '' ? NaN : Number(raw)
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : undefined
}

function formatHHMM(minutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, minutes))
  return `${pad(Math.floor(clamped / 60))}:${pad(clamped % 60)}`
}

function parseHHMM(raw: string): number | undefined {
  const m = raw.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return undefined
  const h = Number(m[1])
  const min = Number(m[2])
  if (h < 0 || h > 23 || min < 0 || min > 59) return undefined
  return h * 60 + min
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h}h${m}m` : `${h}h`
}

export function parseWorkHours(raw: string): WorkHours | undefined {
  const m = raw.trim().match(/^(\d{1,2}:\d{2})\s*[-–~]\s*(\d{1,2}:\d{2})$/)
  if (!m) return undefined
  const startMin = parseHHMM(m[1])
  const endMin = parseHHMM(m[2])
  if (startMin === undefined || endMin === undefined || endMin <= startMin) return undefined
  return { startMin, endMin }
}

// Optional per-day override (`hours: 09:00-15:00`) inside `<vault>/daily-schedule/YYYY-MM-DD.md`.
export function parseScheduleHours(text: string): WorkHours | undefined {
  const m = text.replace(/\r/g, '').match(/^\s*hours:[ \t]*(.+)$/im)
  return m ? parseWorkHours(m[1]) : undefined
}

export function remainingFreeMinutes(items: TimelineItem[], nowMin: number): number {
  let total = 0
  for (const it of items) {
    if (it.kind === 'gap' && it.endMin > nowMin) {
      total += it.endMin - Math.max(it.startMin, nowMin)
    }
  }
  return total
}

// What the "相談" button puts on the next prompt: what is left of today, so a
// task can be placed into a free slot.
export function scheduleContext(
  items: TimelineItem[],
  today: string,
  nowMin: number,
  workHours: WorkHours,
): string {
  const lines = items
    .filter(it => it.endMin > nowMin)
    .map(it => {
      if (it.kind === 'event') return `${it.time} ${it.label ? `[${it.label}] ` : ''}${it.title}`
      if (it.kind === 'task') return `${it.time} ${it.task.id} ${it.task.title}`
      const from = Math.max(it.startMin, nowMin)
      return `${formatHHMM(from)}-${formatHHMM(it.endMin)} free (${formatDuration(it.endMin - from)})`
    })
  return [
    `Today's schedule: ${today}, now ${formatHHMM(nowMin)}, working hours ${formatHHMM(workHours.startMin)}-${formatHHMM(workHours.endMin)}`,
    ...(lines.length > 0 ? lines : ['Nothing is left in the working hours.']),
    'Other entries live in daily-schedule/YYYY-MM-DD.md as `- HH:MM-HH:MM [MTG|作業|休憩|...] Title`; tag only real meetings [MTG].',
    'Once the owner agrees on a slot, record it with task-cli: update <id> --scheduled "YYYY-MM-DD HH:MM" --duration <minutes>',
  ].join('\n')
}

// Parses `- HH:MM-HH:MM [Label] Title` lines (label optional) from `<vault>/daily-schedule/YYYY-MM-DD.md`.
export function parseDailySchedule(text: string): ScheduleEvent[] {
  const out: ScheduleEvent[] = []
  for (const rawLine of text.replace(/\r/g, '').split('\n')) {
    const m = rawLine.match(/^\s*-\s+(\d{1,2}:\d{2})\s*[-–~]\s*(\d{1,2}:\d{2})\s+(.+?)\s*$/)
    if (!m) continue
    const startMin = parseHHMM(m[1])
    const endMin = parseHHMM(m[2])
    if (startMin === undefined || endMin === undefined || endMin <= startMin) continue
    // A markdown link (`[name](url)`) is part of the title, not a label.
    const tagged = m[3].match(/^\[([^\[\]]+)\](?![(\]])\s*(.+)$/)
    out.push({
      startMin,
      endMin,
      start: formatHHMM(startMin),
      end: formatHHMM(endMin),
      title: tagged ? tagged[2] : m[3],
      ...(tagged ? { label: tagged[1].trim() } : {}),
    })
  }
  return out.sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin)
}

// Merges today's scheduled tasks with daily schedule events in chronological order
// and inserts free-slot guides (15+ min) across the configured working hours.
export function buildTimeline(
  tasks: Task[],
  events: ScheduleEvent[],
  today: string,
  workHours: WorkHours = DEFAULT_WORK_HOURS,
): { items: TimelineItem[]; unscheduled: Task[] } {
  const entries: (
    | { kind: 'event'; startMin: number; endMin: number; time: string; title: string; label?: string }
    | { kind: 'task'; startMin: number; endMin: number; time: string; task: Task }
  )[] = events.map(ev => ({
    kind: 'event',
    startMin: ev.startMin,
    endMin: ev.endMin,
    time: `${ev.start}-${ev.end}`,
    title: ev.title,
    label: ev.label,
  }))

  const unscheduled: Task[] = []
  for (const t of tasks) {
    const m = t.scheduled.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})$/)
    if (m && m[1] === today) {
      const startMin = parseHHMM(m[2])
      if (startMin !== undefined) {
        const endMin = t.duration ? startMin + t.duration : startMin + 30
        const start = formatHHMM(startMin)
        const time = t.duration ? `${start}-${formatHHMM(endMin)}` : start
        entries.push({ kind: 'task', startMin, endMin, time, task: t })
        continue
      }
    }
    if (t.status === 'doing' || t.status === 'review' || t.status === 'todo') {
      unscheduled.push(t)
    }
  }

  entries.sort((a, b) => {
    if (a.startMin !== b.startMin) return a.startMin - b.startMin
    if (a.kind !== b.kind) return a.kind === 'event' ? -1 : 1
    if (a.kind === 'task' && b.kind === 'task') return byOrder(a.task, b.task)
    return a.endMin - b.endMin
  })

  const items: TimelineItem[] = []
  let cursor = workHours.startMin
  for (const entry of entries) {
    if (entry.startMin - cursor >= GAP_MIN_MINUTES) {
      items.push({
        kind: 'gap',
        startMin: cursor,
        endMin: entry.startMin,
        time: `${formatHHMM(cursor)}-${formatHHMM(entry.startMin)}`,
        minutes: entry.startMin - cursor,
      })
    }
    items.push(entry)
    cursor = Math.max(cursor, entry.endMin)
  }
  if (workHours.endMin - cursor >= GAP_MIN_MINUTES) {
    items.push({
      kind: 'gap',
      startMin: cursor,
      endMin: workHours.endMin,
      time: `${formatHHMM(cursor)}-${formatHHMM(workHours.endMin)}`,
      minutes: workHours.endMin - cursor,
    })
  }

  unscheduled.sort(byOrder)
  return { items, unscheduled }
}

function parse(text: string, file: string): Task | undefined {
  const m = text.replace(/\r/g, '').match(/^---\n([\s\S]*?)\n---/)
  if (!m) return undefined
  const head = m[1]
  const id = field(head, 'id')
  if (!id) return undefined
  return {
    id,
    title: field(head, 'title'),
    status: field(head, 'status'),
    blocked: field(head, 'blocked') === 'true',
    blockedNote: field(head, 'blocked_note'),
    blockedSince: field(head, 'blocked_since'),
    order: orderOf(field(head, 'order')),
    dependsOn: listField(head, 'depends_on'),
    waitingOn: [],
    scheduled: field(head, 'scheduled'),
    duration: durationOf(field(head, 'duration')),
    completed: field(head, 'completed'),
    project: field(head, 'project'),
    backlog: field(head, 'backlog'),
    file,
  }
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

// "projects/NNNN-<slug>/backlog/B-NNN-*/B-NNN-*.md": the entry note keeps the
// folder's exact name. Only hits are cached; a miss is looked up again.
const backlogCache = new Map<string, string>()

async function findBacklog(
  $: any,
  vault: string,
  project: string,
  backlog: string,
): Promise<string | undefined> {
  if (!project || !backlog) return undefined
  const key = `${vault}|${project}/${backlog}`
  const hit = backlogCache.get(key)
  if (hit) return hit
  try {
    const projectsDir = `${vault}/projects`
    const projects = await $.fs.list(projectsDir)
    const dir = projects.find((p: any) => p.kind === 'dir' && p.name.endsWith(`-${project}`))
    if (!dir) return undefined
    const root = `${projectsDir}/${dir.name}/backlog`
    const items = await $.fs.list(root)
    const item = items.find((i: any) => i.kind === 'dir' && i.name.startsWith(`${backlog}-`))
    if (!item) return undefined
    const path = `${root}/${item.name}/${item.name}.md`
    if (!(await $.fs.exists(path))) return undefined
    backlogCache.set(key, path)
    return path
  } catch {
    return undefined
  }
}

async function load(
  $: any,
  vault: string,
): Promise<{
  tasks: Task[]
  events: ScheduleEvent[]
  workHours: WorkHours
  today: string
  nowMin: number
  error?: string
}> {
  const d = new Date(await $.clock.now())
  const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const nowMin = d.getHours() * 60 + d.getMinutes()
  let workHours: WorkHours = DEFAULT_WORK_HOURS
  try {
    const settingsPath = `${vault}/.workhub/settings.json`
    if (await $.fs.exists(settingsPath)) {
      const parsed = JSON.parse(await $.fs.read(settingsPath))
      const rawHours = parsed?.settings?.work_hours ?? parsed?.work_hours
      if (typeof rawHours === 'string') {
        workHours = parseWorkHours(rawHours) ?? workHours
      }
    }
  } catch {
    // missing or malformed vault settings: keep default working hours
  }
  let events: ScheduleEvent[] = []
  try {
    const schedulePath = `${vault}/daily-schedule/${today}.md`
    if (await $.fs.exists(schedulePath)) {
      const rawSchedule = await $.fs.read(schedulePath)
      events = parseDailySchedule(rawSchedule)
      workHours = parseScheduleHours(rawSchedule) ?? workHours
    }
  } catch {
    // missing or unreadable daily schedule: show no MTG events
  }
  try {
    const entries = await $.fs.list(`${vault}/tasks`)
    const files = entries.filter((f: any) => f.kind === 'file' && f.name.endsWith('.md'))
    const tasks = (
      await Promise.all(
        files.map(async (f: any) => {
          try {
            const path = `${vault}/tasks/${f.name}`
            const task = parse(await $.fs.read(path), path)
            if (task) task.backlogFile = await findBacklog($, vault, task.project, task.backlog)
            return task
          } catch {
            return undefined
          }
        }),
      )
    ).filter((t): t is Task => t !== undefined)
    // Waiting is derived, never stored: a predecessor not yet in review or done
    // holds the task. An id that matches no task (archived, deleted) is
    // ignored.
    // Same rule as satisfies_dependency (tasks.rs), isDependencySatisfied (task-dependencies.ts) and satisfiesDependency (workhub lib/task-deps.mjs).
    const byId = new Map(tasks.map(t => [t.id, t]))
    for (const t of tasks) {
      t.waitingOn = t.dependsOn.filter(id => {
        const dep = byId.get(id)
        return dep !== undefined && dep.status !== 'review' && dep.status !== 'done'
      })
    }
    return { tasks, events, workHours, today, nowMin }
  } catch (err) {
    return { tasks: [], events, workHours, today, nowMin, error: String(err) }
  }
}

// ---------------------------------------------------------------- vault
// A workhub vault has `tasks/` and `_ai/` at its root (the same test the
// workhub plugin's hooks use). The session's directory may be anywhere inside
// it, so walk up. Outside a vault this is undefined and the mod stays silent.
const norm = (p: string) => p.split(String.fromCharCode(92)).join('/').replace(/[/]+$/, '')

async function findVault($: any): Promise<string | undefined> {
  try {
    let dir = norm(await $.session.cwd())
    for (let i = 0; i < 64 && dir; i++) {
      if ((await $.fs.exists(`${dir}/tasks`)) && (await $.fs.exists(`${dir}/_ai`))) return dir
      const parent = dir.replace(/[/][^/]*$/, '')
      if (parent === dir) break
      dir = parent
    }
  } catch {
    // no session directory to read: not in a vault
  }
  return undefined
}

// ---------------------------------------------------------------- obsidian
function obsidianUri(path: string, windows: boolean): string {
  const p = windows ? path.split('/').join(String.fromCharCode(92)) : path
  return `obsidian://open?path=${encodeURIComponent(p).split("'").join('%27')}`
}

// The URI goes straight to the registered handler, with no shell in between to
// re-read the % escapes. On Windows that is rundll32 url.dll,FileProtocolHandler
// (explorer.exe exits quietly without opening it: checked against Obsidian
// 1.15.1); macOS has `open`, Linux `xdg-open`.
async function openInObsidian($: any, path: string) {
  try {
    // A drive letter or a backslash means Windows; otherwise `uname -s` tells
    // macOS (Darwin) from Linux.
    const windows = /^[A-Za-z]:/.test(path) || path.includes(String.fromCharCode(92))
    const mac = !windows && (await $.process.run(['uname', '-s'])).stdout.trim() === 'Darwin'
    const uri = obsidianUri(path, windows)
    const argv = windows
      ? ['rundll32.exe', 'url.dll,FileProtocolHandler', uri]
      : mac
        ? ['open', uri]
        : ['xdg-open', uri]
    await $.process.run(argv)
  } catch (err) {
    $.ui.toast(`Could not open Obsidian: ${String(err)}`)
  }
}

// ---------------------------------------------------------------- status changes
// The status is changed by the workhub plugin's own task-cli, which owns the
// frontmatter rules (the completion stamp, the archive move, the index). Its
// folder is versioned, so take the newest installed one.
let cliPath: string | undefined

async function findCli($: any): Promise<string | undefined> {
  if (cliPath && (await $.fs.exists(cliPath))) return cliPath
  try {
    const home = norm(
      (await $.process.run(['node', '-p', "require('os').homedir()"])).stdout.trim(),
    )
    const root = `${home}/.claude/plugins/cache/workhub-marketplace/workhub`
    const versions = (await $.fs.list(root))
      .filter((d: any) => d.kind === 'dir')
      .map((d: any) => d.name)
      .sort((a: string, b: string) => {
        const x = a.split('.').map(Number)
        const y = b.split('.').map(Number)
        for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (y[i] || 0) - (x[i] || 0)
        return 0
      })
    for (const v of versions) {
      const path = `${root}/${v}/scripts/task-cli.mjs`
      if (await $.fs.exists(path)) return (cliPath = path)
    }
  } catch {
    // fall through: no CLI found
  }
  return undefined
}

type Action = { key: string; label: string; args: (id: string) => string[] }

const ACTIONS: Record<string, Action> = {
  doing: { key: 'doing', label: 'Doing', args: id => ['update', id, '--status', 'doing'] },
  todo: { key: 'todo', label: 'ToDo', args: id => ['update', id, '--status', 'todo'] },
  inbox: { key: 'inbox', label: 'Inbox', args: id => ['update', id, '--status', 'inbox'] },
  done: { key: 'done', label: 'Done', args: id => ['update', id, '--status', 'done'] },
  review: { key: 'review', label: 'Review', args: id => ['update', id, '--status', 'review'] },
  archive: { key: 'archive', label: 'Archive', args: id => ['archive', id] },
  block: { key: 'block', label: 'Mark blocked', args: id => ['update', id, '--blocked', 'true'] },
  unblock: { key: 'unblock', label: 'Clear blocked', args: id => ['update', id, '--blocked', 'false'] },
}

// What each status can move to. One press does it: the app moves a task back.
const MOVES: Record<string, string[]> = {
  inbox: ['todo', 'archive'],
  todo: ['done', 'doing', 'inbox', 'archive'],
  doing: ['done', 'todo', 'inbox', 'archive'],
  review: ['done', 'doing', 'inbox', 'archive'],
  done: ['review', 'doing', 'todo', 'archive'],
}

// The menu does not offer to block a finished or parked task.
const canBlock = (status: string) => status === 'todo' || status === 'doing' || status === 'review'

// One dropdown per open row, so any number of moves fits the pane's width.
function movesFor(t: Task): Action[] {
  const keys = [...(MOVES[t.status] ?? [])].filter(k => !(k === 'doing' && t.waitingOn.length > 0))
  if (canBlock(t.status)) keys.splice(keys.length - 1, 0, t.blocked ? 'unblock' : 'block')
  return keys.map(k => ACTIONS[k])
}

// ---------------------------------------------------------------- attach
// Tasks the 📎 button picked. They ride the next prompt as hidden context
// (`prompt.submit` adds them to `e.context`), the way the Antigravity pane's
// `updateModelContext` attaches a task to the next message.
type AttachedTask = Pick<Task, 'id' | 'title' | 'status' | 'project' | 'file'>

// One entry per task, in the order picked.
export function withAttached(list: AttachedTask[], t: AttachedTask): AttachedTask[] {
  return list.some(p => p.id === t.id) ? list : [...list, t]
}

// The text the next prompt carries: the same summary the Antigravity pane
// attaches, so Claude reads the id, title, status, project and note path.
export function attachedContext(list: AttachedTask[]): string {
  return list
    .map(
      t =>
        `Referenced task ${t.id}: ${t.title}\nStatus: ${t.status}\nProject: ${t.project || 'none'}\nFile: ${t.file}`,
    )
    .join('\n\n')
}

async function runAction($: any, vault: string, id: string, action: Action): Promise<boolean> {
  const cli = await findCli($)
  if (!cli) {
    $.ui.toast('workhub plugin (task-cli) not found; enable the workhub plugin')
    return false
  }
  try {
    const r = await $.process.run(['node', cli, ...action.args(id), '--vault', vault])
    if (r.exitCode !== 0) {
      $.ui.toast(`${action.label} failed: ${String(r.stderr || r.stdout).trim().split('\n')[0]}`)
      return false
    }
    return true
  } catch (err) {
    $.ui.toast(`${action.label} failed: ${String(err)}`)
    return false
  }
}

// ---------------------------------------------------------------- text size
// `Text size` is drawn from 2.1.330; an older engine refuses the prop and the
// whole pane with it, so the size is asked for only where the engine is known to
// take it. A version that cannot be read counts as too old.
const SIZE_FROM = [2, 1, 330]
let smallText = false // only a yes is kept; a no is asked again

async function takesSize($: any): Promise<boolean> {
  if (smallText) return true
  try {
    const m = String((await $.session.version()).version).match(/^(\d+)[.](\d+)[.](\d+)/)
    const v = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0]
    smallText = v[0] !== SIZE_FROM[0] ? v[0] > SIZE_FROM[0] : v[1] !== SIZE_FROM[1] ? v[1] > SIZE_FROM[1] : v[2] >= SIZE_FROM[2]
  } catch {
    // no readable version: too old
  }
  return smallText
}

// ---------------------------------------------------------------- row marks
const RED = '#ef4444'
const YELLOW = '#eab308'

// Whole days since a YYYY-MM-DD date, from the pane's own "today".
function daysSince(since: string, today: string): number | undefined {
  const a = since.match(/^(\d{4})-(\d{2})-(\d{2})/)
  const b = today.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!a || !b) return undefined
  const ms = Date.UTC(+b[1], +b[2] - 1, +b[3]) - Date.UTC(+a[1], +a[2] - 1, +a[3])
  return Math.max(0, Math.round(ms / 86400000))
}

// A parked task shows the flag too, so the inbox tells what can start now.
const showsBlocked = (t: Task) => t.blocked && t.status !== 'done'

// What a row says about being held: red for a wait someone set, yellow for a
// wait the dependencies make. Both can hold; blocked comes first.
function marks(t: Task, today: string) {
  const list: { icon: 'ban' | 'hourglass'; color: string; text: string; glyph: string; label: string }[] = []
  if (showsBlocked(t)) {
    const days = t.blockedSince ? daysSince(t.blockedSince, today) : undefined
    list.push({
      icon: 'ban',
      color: RED,
      text: 'red',
      glyph: '⊘',
      label: days === undefined ? 'blocked' : `${days}d`,
    })
  }
  if (t.waitingOn.length > 0 && t.status !== 'done') {
    const more = t.waitingOn.length > 1 ? `+${t.waitingOn.length - 1}` : ''
    list.push({
      icon: 'hourglass',
      color: YELLOW,
      text: 'yellow',
      glyph: '⧖',
      label: `${t.waitingOn[0]}${more}`,
    })
  }
  return list
}

// ---------------------------------------------------------------- location
type Location = { name: string; parent: string; branch?: string }

// The session's folder as "name" and its parent, and the checked-out branch. The
// branch is read on every draw: another session can switch it in a shared tree.
async function readLocation($: any): Promise<Location | undefined> {
  try {
    const cwd = norm(await $.session.cwd())
    if (!cwd) return undefined
    const cut = cwd.lastIndexOf('/')
    const name = cwd.slice(cut + 1) || cwd
    const windows = /^[A-Za-z]:/.test(cwd)
    const parentRaw = cut > 0 ? cwd.slice(0, cut) : cut === 0 ? '/' : ''
    // "C:" alone is a drive-relative path; keep the root's slash.
    const parent = windows && /^[A-Za-z]:$/.test(parentRaw) ? `${parentRaw}/` : parentRaw
    const shownParent = windows ? parent.split('/').join(String.fromCharCode(92)) : parent
    const git = async (args: string[]) => {
      const r = await $.process.run(['git', ...args], { cwd })
      return r.exitCode === 0 ? String(r.stdout).trim() : ''
    }
    let branch: string | undefined
    try {
      branch = (await git(['branch', '--show-current'])) || (await git(['rev-parse', '--short', 'HEAD'])) || undefined
    } catch {
      // not a git folder: no branch to show
    }
    return { name, parent: shownParent, branch }
  } catch {
    return undefined
  }
}

// "folder name · parent   branch". The parent is what shortens when the row is
// too narrow; the name and the branch stay whole.
function locationRow({ Box, Text, Svg }: any, loc: Location | undefined, showParent = true) {
  if (!loc) return null
  return (
    <Box alignItems="center" overflow="hidden">
      <Box flexShrink={1} minWidth={0} overflow="hidden" alignItems="center">
        {Svg ? <Svg source={svg('folder', GRAY)} alt="" width={14} height={14} /> : <Text dimColor>⌂</Text>}
        <Text bold wrap="truncate-end">
          {' '}
          {loc.name}
        </Text>
      </Box>
      {showParent && loc.parent && (
        <Box flexShrink={1} minWidth={0} overflow="hidden">
          <Text wrap="truncate-start" dimColor>
            {' · '}
            {loc.parent}
          </Text>
        </Box>
      )}
      {loc.branch && (
        <Box flexShrink={0} marginLeft={3} alignItems="center">
          {Svg ? <Svg source={svg('branch', GRAY)} alt="" width={14} height={14} /> : <Text dimColor>⑂</Text>}
          <Text> {loc.branch}</Text>
        </Box>
      )}
    </Box>
  )
}

// ---------------------------------------------------------------- status row
// The folder, the branch and the written files share one row. When `columns`
// cannot hold them all, the parent folder goes; the folder name and the branch
// are kept. Widths are cell counts.
function fitsParent(columns: number, loc: Location | undefined, extra = 0) {
  if (!loc) return true
  const folder = 3 + loc.name.length + 2
  const parent = loc.parent ? 3 + loc.parent.length : 0
  const branch = loc.branch ? 3 + 2 + loc.branch.length : 0
  return folder + parent + branch + extra <= columns
}

// Undefined when there is neither a folder nor a file to show.
function statusRow(
  ui: any,
  columns: number,
  loc: Location | undefined,
  artifacts?: { paths: string[]; open: (path: string) => void },
) {
  const { Box, Select } = ui
  const list = Select && artifacts?.paths.length ? artifactOptions(artifacts.paths) : undefined
  if (!loc && !list) return undefined
  // "Files (N)" and the arrow the dropdown draws, plus the gap before it.
  const extra = list ? 3 + 9 + String(artifacts!.paths.length).length : 0
  const where = locationRow(ui, loc, fitsParent(columns, loc, extra))
  return (
    <Box alignItems="center" overflow="hidden">
      {where && (
        <Box flexShrink={1} minWidth={0} overflow="hidden">
          {where}
        </Box>
      )}
      {list && (
        <Box marginLeft={where ? 3 : 0} flexShrink={0}>
          <Select
            key="artifacts"
            options={[{ value: '', label: `Files (${artifacts!.paths.length})` }, ...list]}
            value=""
            onSelect={(value: string) => {
              if (value) artifacts!.open(value)
            }}
          />
        </Box>
      )}
    </Box>
  )
}

// ---------------------------------------------------------------- artifacts
// Files the session wrote inside the vault. A dropdown stands in for an
// accordion: it is closed until opened, the engine scrolls a long list, and it
// takes one line. Newest first.
const ARTIFACT_MAX = 30
const ARTIFACT_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit'])
// Written by the agents as a matter of course, not deliverables.
const ARTIFACT_SKIP = /^(tasks|_ai|[.]claude|[.]workhub)[/]/

// The file a tool call wrote, as a vault-relative-checked absolute path with
// forward slashes, or undefined when it is not a deliverable of this vault.
function artifactPath(vault: string, tool: string, input: Record<string, unknown>): string | undefined {
  if (!ARTIFACT_TOOLS.has(tool)) return undefined
  const raw = input.file_path ?? input.notebook_path
  if (typeof raw !== 'string') return undefined
  const path = norm(raw)
  if (!path.startsWith(`${vault}/`)) return undefined
  if (ARTIFACT_SKIP.test(path.slice(vault.length + 1))) return undefined

  return path
}

// Newest first, each file once, the list capped.
function withArtifact(list: string[], path: string): string[] {
  return [path, ...list.filter(p => p !== path)].slice(0, ARTIFACT_MAX)
}

// A resumed session, or a reload of this mod, still has the transcript.
async function readArtifacts($: any, vault: string): Promise<string[]> {
  let list: string[] = []
  try {
    for (const m of await $.session.messages()) {
      for (const use of m.toolUses ?? []) {
        if (use.isError) continue
        const path = artifactPath(vault, use.tool, use.input ?? {})
        if (path) list = withArtifact(list, path)
      }
    }
  } catch {
    // no transcript to read: the list fills as files are written
  }

  return list
}

// A file name, with its folder when another file shares the name.
function artifactOptions(paths: string[]): { value: string; label: string }[] {
  const name = (p: string) => p.slice(p.lastIndexOf('/') + 1)
  return paths.map(p => {
    const dup = paths.some(q => q !== p && name(q) === name(p))
    const parts = p.split('/')

    return { value: p, label: dup ? parts.slice(-2).join('/') : name(p) }
  })
}

// ---------------------------------------------------------------- reopen
// Whether a prompt opens the pane again: when it is missing from the open panes
// or waits there undrawn, never once the person closed it by hand.
export function reopens(panes: { id: string; isPlaced: boolean }[], isClosed: boolean): boolean {
  if (isClosed) return false
  const pane = panes.find(p => p.id === PANE)

  return !pane || !pane.isPlaced
}

// ---------------------------------------------------------------- setup
type Boot = { started: boolean; starting?: Promise<Started> }
// 'fresh' when this call did the setup, 'ready' when it was done before,
// 'none' when there is no vault to set up for.
type Started = { state: 'fresh' | 'ready' | 'none'; vault?: string; artifacts?: string[] }

// Find the vault, read the files the session wrote, register /workhub-tasks,
// open the pane and start the periodic redraw, once per session. session.start
// runs it first; a vault not found there leaves it undone, and prompt.submit
// runs it again. `known` is a vault found already. `awaitOpen` holds the caller
// until the open is made: session.start does not wait, as an unasked open can
// stay undrawn. Two events arriving together share one run.
function ensureStarted(
  $: any,
  boot: Boot,
  known: string | undefined,
  open: boolean,
  awaitOpen: boolean,
): Promise<Started> {
  if (boot.started) return Promise.resolve({ state: 'ready' })
  if (boot.starting) return boot.starting
  boot.starting = (async (): Promise<Started> => {
    const vault = known ?? (await findVault($))
    if (!vault) return { state: 'none' }
    const artifacts = await readArtifacts($, vault)
    await $.command.register({
      name: 'workhub-tasks',
      description: "Show today's workhub tasks in a pane",
    })
    const opening = open ? $.ui.open({ id: PANE, title: 'Tasks' }) : undefined
    $.clock.every(REFRESH_MS, () => $.ui.invalidate('ui.render'))
    boot.started = true
    if (opening && awaitOpen) await opening

    return { state: 'fresh', vault, artifacts }
  })().finally(() => {
    boot.starting = undefined
  })

  return boot.starting
}

// ---------------------------------------------------------------- mod
export const register: Register = on => {
  // True once the person closed the pane; the band below then offers it back.
  let isClosed = false
  // The project picked in the filter; read from $.store on the first draw.
  let filter: string | undefined
  // The vault the session runs in; undefined means the mod does nothing.
  let vault: string | undefined
  // Whether the Inbox section is shown; read from $.store on the first draw.
  let showInbox: boolean | undefined
  // Active pane view ('status' or 'today'); read from $.store on the first draw.
  let viewMode: ViewMode | undefined
  // Whether the unscheduled section in Today view is expanded.
  let showUnscheduled: boolean | undefined
  // Whether Today also lists what is over; folded until asked for.
  let showFinished: boolean | undefined

  // The files this session wrote in the vault, newest first.
  let artifacts: string[] = []

  // Tasks picked with 📎 in the pane; the next prompt carries them as context.
  let pending: AttachedTask[] = []
  // Today's schedule picked with 相談, carried by the same prompt.
  let consult: string | undefined

  // A written file joins the list once the call has gone through.
  on('tool.call', async ($, e: any, next) => {
    const ran = await next(e)
    if (vault && ran.deny === undefined && ran.isError !== true) {
      const path = artifactPath(vault, e.tool, e)
      if (path) {
        artifacts = withArtifact(artifacts, path)
        $.ui.invalidate('ui.render')
      }
    }

    return ran
  })

  // Whether the session's setup has run; see ensureStarted.
  const boot: Boot = { started: false }

  // The setup's answer, taken in by whichever hook ran it.
  const took = (r: Started) => {
    if (r.vault) vault = r.vault
    if (r.artifacts) artifacts = r.artifacts
    return r.state
  }

  on('session.start', async ($, e, next) => {
    took(await ensureStarted($, boot, await findVault($), !isClosed, false))

    return next(e)
  })

  on('command.run', { command: 'workhub-tasks' }, async $ => {
    vault = vault ?? (await findVault($))
    if (!vault) return { text: 'Not in a workhub vault.' }
    await $.ui.open({ id: PANE, title: 'Tasks' })
    isClosed = false
    $.ui.invalidate('ui.render')

    return { text: 'Tasks pane opened.' }
  })

  on('ui.close', async ($, e, next) => {
    if (e.id === PANE && e.origin.kind === 'person') {
      isClosed = true
      $.ui.invalidate('ui.render')
    }

    return next(e)
  })

  // The open at session start is unasked, so a narrow terminal leaves the pane
  // waiting undrawn, and a vault not found then leaves no pane at all. An open
  // made while the person's prompt is being submitted counts as asked and is
  // placed at any width. A pane the person closed by hand stays closed.
  on('prompt.submit', async ($, e, next) => {
    try {
      const state = took(await ensureStarted($, boot, vault, !isClosed, true))
      if (state === 'ready' && vault && reopens(await $.ui.panes(), isClosed)) {
        await $.ui.open({ id: PANE, title: 'Tasks' })
      }
    } catch {
      // the pane is not worth holding a prompt back for
    }
    // Attached tasks ride this prompt as context Claude reads but the
    // transcript does not show, exactly once. A command prompt keeps them
    // for the next plain prompt.
    if ((pending.length > 0 || consult) && !(e as any).command) {
      const texts = [...(consult ? [consult] : []), ...(pending.length > 0 ? [attachedContext(pending)] : [])]
      pending = []
      consult = undefined
      $.ui.invalidate('ui.render')
      return next({ ...(e as any), context: [...(((e as any).context) ?? []), ...texts] })
    }

    return next(e)
  })

  // Quiet rows above the prompt: the way back to the pane while it is closed,
  // and one row with the session's folder and its branch.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // The first draw can come before session.start has found the vault.
    vault = vault ?? (await findVault($))
    if (!vault || e.props.hasSurvey) return next(e)
    const ui = $.ui.resolve(e) as any
    const { Box, Text, Button, Svg } = ui
    const status = statusRow(ui, e.props.bodyColumns, await readLocation($), {
      paths: artifacts,
      open: path => void openInObsidian($, path),
    })
    // What the next prompt will carry, on the line nearest the prompt box. A
    // press on a task takes it off again.
    const attached = (pending.length > 0 || consult !== undefined) && (
      <Box flexWrap="wrap" alignItems="center">
        <Text dimColor>📎 Attached</Text>
        {consult !== undefined && (
          <Box marginLeft={2}>
            <Button
              key="detach-schedule"
              label="予定 ✕"
              plain
              onPress={() => {
                consult = undefined
                $.ui.invalidate('ui.render')
              }}
            />
          </Box>
        )}
        {pending.map(p => (
          <Box key={p.id} marginLeft={2}>
            <Button
              key={`detach-${p.id}`}
              label={`${p.id} ✕`}
              plain
              onPress={() => {
                pending = pending.filter(q => q.id !== p.id)
                $.ui.invalidate('ui.render')
              }}
            />
          </Box>
        ))}
      </Box>
    )
    if (!isClosed) {
      if (!attached) return status ?? next(e)

      return (
        <Box flexDirection="column">
          {status}
          {attached}
        </Box>
      )
    }
    const { tasks } = await load($, vault)
    // What is in flight, not what is finished: one icon and count per status.
    const live = SECTIONS.filter(s => s.status !== 'done' && s.status !== 'inbox')
      .map(s => ({ s, n: tasks.filter(t => t.status === s.status).length }))
      .filter(x => x.n > 0)

    return (
      <Box flexDirection="column">
      <Box flexDirection="row" justifyContent="flex-start" alignItems="center">
        {Svg && <Svg source={svg('list', GRAY)} alt="" width={14} height={14} />}
        <Button
          key="reopen"
          label=" Tasks"
          plain
          onPress={async () => {
            await $.ui.open({ id: PANE, title: 'Tasks' })
            isClosed = false
            $.ui.invalidate('ui.render')
          }}
        />
        {live.map(({ s, n }) => (
          <Box key={s.status} marginLeft={2} alignItems="center">
            {Svg ? (
              <Svg source={svg(s.icon, s.color)} alt={s.label} width={14} height={14} />
            ) : (
              <Text>{s.emoji}</Text>
            )}
            <Text dimColor> {n}</Text>
          </Box>
        ))}
      </Box>
      {status}
      {attached}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e, next) => {
    vault = vault ?? (await findVault($))
    if (!vault) return next(e)
    const { Box, Text, Button, Svg, Select } = $.ui.resolve(e) as any
    const { tasks, events, workHours, today, nowMin, error } = await load($, vault)
    // One step below the section headings, where the engine can draw it.
    const small: { size?: 'footnote' } = (await takesSize($)) ? { size: 'footnote' } : {}

    if (filter === undefined) {
      const saved = await $.store.get(FILTER_KEY)
      filter = typeof saved === 'string' ? saved : ALL
    }
    if (showInbox === undefined) showInbox = (await $.store.get(INBOX_KEY)) === true
    if (viewMode === undefined) {
      const savedView = await $.store.get(VIEW_KEY)
      viewMode = savedView === 'today' ? 'today' : 'status'
    }
    if (showUnscheduled === undefined) {
      showUnscheduled = (await $.store.get(UNSCHED_KEY)) !== false
    }
    if (showFinished === undefined) {
      showFinished = (await $.store.get(FINISHED_KEY)) === true
    }

    // Done is a log of today's finish, so it stays in id order; the open
    // columns follow `order`, which an agent sets with `task-cli reorder`.
    const byId = (a: Task, b: Task) => a.id.localeCompare(b.id)
    // What the pane shows at all: inbox only when switched on, a done task only
    // when it was finished today.
    const inboxCount = tasks.filter(t => t.status === 'inbox').length
    const shown = tasks.filter(
      t =>
        t.status === 'doing' ||
        t.status === 'review' ||
        t.status === 'todo' ||
        (t.status === 'inbox' && showInbox) ||
        (t.status === 'done' && t.completed.startsWith(today)),
    )

    // One option per project that has a shown task, so an empty project never
    // appears. A saved choice that no longer has an option reads as All.
    const counts = new Map<string, number>()
    for (const t of shown) {
      const key = t.project || NONE
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const projects = [...counts.keys()].filter(k => k !== NONE).sort()
    const options = [
      { value: ALL, label: `All (${shown.length})` },
      ...projects.map(p => ({ value: p, label: `${p} (${counts.get(p)})` })),
      ...(counts.has(NONE)
        ? [{ value: NONE, label: `(no project) (${counts.get(NONE)})` }]
        : []),
    ]
    const current = options.some(o => o.value === filter) ? filter : ALL

    const inScope = shown.filter(t => current === ALL || (t.project || NONE) === current)
    const rows = {
      doing: inScope.filter(t => t.status === 'doing').sort(byOrder),
      review: inScope.filter(t => t.status === 'review').sort(byOrder),
      todo: inScope.filter(t => t.status === 'todo').sort(byOrder),
      inbox: inScope.filter(t => t.status === 'inbox').sort(byOrder),
      done: inScope.filter(t => t.status === 'done').sort(byId),
    }
    const total = inScope.filter(t => t.status !== 'inbox').length

    // A Button takes only a label or Text, never an Svg, and a Link takes only
    // https. So the openers are plain text buttons: the task id opens the task
    // note, one quiet glyph at the row's end opens the backlog entry note.
    const BACKLOG_GLYPH = '▤'
    const sectionByStatus = new Map(SECTIONS.map(s => [s.status, s]))
    // A task given a time today is on the timeline even while the inbox is off.
    const timedInbox = tasks.filter(
      t =>
        !showInbox &&
        t.status === 'inbox' &&
        t.scheduled.startsWith(`${today} `) &&
        (current === ALL || (t.project || NONE) === current),
    )
    const timeline =
      viewMode === 'today' ? buildTimeline([...inScope, ...timedInbox], events, today, workHours) : undefined
    const onTimeline = new Set(timeline?.items.flatMap(i => (i.kind === 'task' ? [i.task.id] : [])))
    const unplacedInbox = rows.inbox.filter(t => !onTimeline.has(t.id))
    const rowSpacer = Svg && Select ? <Svg source={ROW_SPACER_SVG} alt="" width={1} height={ROW_HEIGHT} /> : null
    const freeLeft = timeline ? remainingFreeMinutes(timeline.items, nowMin) : 0
    // Over: a done task, or an event or gap whose end has passed. A task past
    // its time and not done stays in view, so nothing left over gets lost.
    const isOver = (i: TimelineItem) =>
      i.kind === 'task' ? i.task.status === 'done' : i.endMin <= nowMin
    const finishedCount = timeline?.items.filter(i => i.kind !== 'gap' && isOver(i)).length ?? 0
    const visibleItems = timeline?.items.filter(i => showFinished || !isOver(i)) ?? []
    const workHoursLabel = `${formatHHMM(workHours.startMin)}-${formatHHMM(workHours.endMin)}`
    const nowTimeLabel = formatHHMM(nowMin)
    const renderNowLine = (key: string) => (
      <Box key={key} alignItems="center">
        <Text>{'  '}</Text>
        {Svg ? (
          <Svg source={NOW_LINE_SVG} alt={`NOW ${nowTimeLabel}`} width={220} height={8} />
        ) : (
          <Text color="red" {...small}>
            ●──────────
          </Text>
        )}
        <Text color="red" bold {...small}>
          {' '}
          {nowTimeLabel}
        </Text>
      </Box>
    )

    // A real Box, not a fragment: the desktop app stacks a fragment's children.
    const renderTaskControls = (t: Task) => (
      <Box key={`${t.id}-controls`} flexShrink={0} alignItems="center">
        {t.backlogFile && (
          <Box flexShrink={0} marginLeft={1}>
            <Button
              key={`${t.id}-backlog`}
              label={BACKLOG_GLYPH}
              plain
              dimColor
              onPress={() => openInObsidian($, t.backlogFile)}
            />
          </Box>
        )}
        <Box flexShrink={0} marginLeft={1}>
          <Button
            key={`${t.id}-attach`}
            label="📎"
            plain
            dimColor
            onPress={async () => {
              if (pending.some(p => p.id === t.id)) {
                $.ui.toast(`${t.id} already attached`)
              } else {
                pending = withAttached(pending, t)
                $.ui.toast(`Attached ${t.id}`)
              }
              $.ui.invalidate('ui.render')
            }}
          />
        </Box>
        {Select && (
          <Box flexShrink={0} marginLeft={1}>
            <Select
              key={`${t.id}-move`}
              options={[
                { value: '', label: '⋯' },
                ...movesFor(t).map(a => ({ value: a.key, label: a.label })),
              ]}
              value=""
              onSelect={async (value: string) => {
                const a = ACTIONS[value]
                if (!a) return
                await runAction($, vault!, t.id, a)
                $.ui.invalidate('ui.render')
              }}
            />
          </Box>
        )}
      </Box>
    )

    // A task with no time today: the Unscheduled and Inbox lists of Today.
    const renderLooseRow = (t: Task) => {
      const sec = sectionByStatus.get(t.status as any)
      return (
        <Box key={`uns-${t.id}`}>
          <Box flexShrink={0} alignItems="center">
            <Text>{'  '}</Text>
            {sec &&
              (Svg ? (
                <Svg source={svg(sec.icon, sec.color)} alt={sec.label} width={12} height={12} />
              ) : (
                <Text>{sec.emoji}</Text>
              ))}
            <Text> </Text>
            <Button key={`${t.id}-note`} label={t.id} plain onPress={() => openInObsidian($, t.file)} />
          </Box>
          <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
            <Text wrap="truncate-end" {...small} color={marks(t, today)[0]?.text}>
              {' '}
              {t.title}
            </Text>
          </Box>
          {renderTaskControls(t)}
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
        {error && <Text color="red">Failed to read tasks: {error}</Text>}
        {Select && (
          <Select
            key="project-filter"
            label="Project "
            options={options}
            value={current}
            onSelect={async (value: string) => {
              filter = value
              await $.store.set(FILTER_KEY, value)
              $.ui.invalidate('ui.render')
            }}
          />
        )}
        <Box>
          <Text bold>
            Done {rows.done.length} / {total}
          </Text>
          {(inboxCount > 0 || showInbox) && (
            <Box marginLeft={2}>
              <Button
                key="inbox-toggle"
                label={`${showInbox ? '▾' : '▸'} Inbox (${inboxCount})`}
                plain
                dimColor
                onPress={async () => {
                  showInbox = !showInbox
                  await $.store.set(INBOX_KEY, showInbox)
                  $.ui.invalidate('ui.render')
                }}
              />
            </Box>
          )}
          <Box marginLeft={2}>
            <Button
              key="view-status"
              label={viewMode === 'status' ? '[Status]' : 'Status'}
              plain
              dimColor={viewMode !== 'status'}
              onPress={async () => {
                viewMode = 'status'
                await $.store.set(VIEW_KEY, 'status')
                $.ui.invalidate('ui.render')
              }}
            />
            <Text dimColor> | </Text>
            <Button
              key="view-today"
              label={viewMode === 'today' ? '[Today]' : 'Today'}
              plain
              dimColor={viewMode !== 'today'}
              onPress={async () => {
                viewMode = 'today'
                await $.store.set(VIEW_KEY, 'today')
                $.ui.invalidate('ui.render')
              }}
            />
          </Box>
        </Box>
        {(pending.length > 0 || consult !== undefined) && (
          <Text dimColor>
            Attached: {[...(consult !== undefined ? ['予定'] : []), ...pending.map(p => p.id)].join(', ')}
          </Text>
        )}
        {viewMode === 'today' && timeline ? (
          <Box flexDirection="column" marginTop={1}>
            <Box>
              {Svg ? (
                <Svg source={svg('clock', '#3b82f6')} alt="Today" width={16} height={16} />
              ) : (
                <Text>◷</Text>
              )}
              <Text bold>
                {' '}
                Today · {today}
              </Text>
              <Text dimColor {...small}>
                {' '}
                ({workHoursLabel})
              </Text>
              <Text color="green" {...small}>
                {' '}
                残空き {formatDuration(freeLeft)}
              </Text>
              <Box marginLeft={2}>
                <Button
                  key="consult"
                  label="相談"
                  plain
                  onPress={() => {
                    // Every project: a slot another project holds is not free.
                    const all = buildTimeline(tasks, events, today, workHours)
                    consult = scheduleContext(all.items, today, nowMin, workHours)
                    $.ui.toast('Attached today\'s schedule')
                    $.ui.invalidate('ui.render')
                  }}
                />
              </Box>
            </Box>
            {finishedCount > 0 && (
              <Button
                key="finished-toggle"
                label={`${showFinished ? '▾' : '▸'} 終了 (${finishedCount})`}
                plain
                dimColor
                onPress={async () => {
                  showFinished = !showFinished
                  await $.store.set(FINISHED_KEY, showFinished)
                  $.ui.invalidate('ui.render')
                }}
              />
            )}
            {(() => {
              const out: any[] = []
              let nowDrawn = false
              visibleItems.forEach((item, idx) => {
                if (!nowDrawn && nowMin < item.startMin) {
                  out.push(renderNowLine(`now-before-${idx}`))
                  nowDrawn = true
                }
                const past = item.endMin <= nowMin
                const active = item.startMin <= nowMin && nowMin < item.endMin
                if (item.kind === 'gap') {
                  out.push(
                    <Box key={`gap-${idx}`} alignItems="center">
                      {rowSpacer}
                      <Text color={past ? undefined : 'green'} dimColor={past} {...small}>
                        {'  '}
                        {item.time} ── 空き {formatDuration(item.minutes)}
                      </Text>
                    </Box>,
                  )
                } else if (item.kind === 'event') {
                  out.push(
                    <Box key={`event-${idx}-${item.startMin}`} alignItems="center">
                      {rowSpacer}
                      <Box flexShrink={0}>
                        <Text color={active ? 'yellow' : undefined} dimColor={!active} {...small}>
                          {'  '}
                          {item.time}{' '}
                        </Text>
                        {item.label && (
                          <Text color={labelColor(item.label)} bold={!past} dimColor={past} {...small}>
                            {item.label}{' '}
                          </Text>
                        )}
                      </Box>
                      <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
                        <Text wrap="truncate-end" bold={active} dimColor={past} {...small}>
                          {item.title}
                        </Text>
                      </Box>
                    </Box>,
                  )
                } else {
                  const t = item.task
                  const sec = sectionByStatus.get(t.status as any)
                  out.push(
                    <Box key={`tl-${t.id}`}>
                      <Box flexShrink={0} alignItems="center">
                        <Text color={active ? 'cyan' : undefined} dimColor={!active} {...small}>
                          {'  '}
                          {item.time}{' '}
                        </Text>
                        {sec &&
                          (Svg ? (
                            <Svg source={svg(sec.icon, sec.color)} alt={sec.label} width={12} height={12} />
                          ) : (
                            <Text>{sec.emoji}</Text>
                          ))}
                        <Text> </Text>
                        <Button
                          key={`${t.id}-note`}
                          label={t.id}
                          plain
                          dimColor={past || t.status === 'done'}
                          onPress={() => openInObsidian($, t.file)}
                        />
                      </Box>
                      <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
                        <Text
                          wrap="truncate-end"
                          {...small}
                          bold={active}
                          dimColor={past || t.status === 'done'}
                          color={marks(t, today)[0]?.text}
                        >
                          {' '}
                          {t.title}
                        </Text>
                      </Box>
                      {renderTaskControls(t)}
                    </Box>,
                  )
                }
                if (!nowDrawn && active) {
                  out.push(renderNowLine(`now-after-${idx}`))
                  nowDrawn = true
                }
              })
              if (!nowDrawn) out.push(renderNowLine('now-end'))
              return out
            })()}
            {timeline.unscheduled.length > 0 && (
              <Box flexDirection="column" marginTop={1}>
                <Button
                  key="unscheduled-toggle"
                  label={`${showUnscheduled ? '▾' : '▸'} Unscheduled (${timeline.unscheduled.length})`}
                  plain
                  dimColor
                  onPress={async () => {
                    showUnscheduled = !showUnscheduled
                    await $.store.set(UNSCHED_KEY, showUnscheduled)
                    $.ui.invalidate('ui.render')
                  }}
                />
                {showUnscheduled && timeline.unscheduled.map(renderLooseRow)}
              </Box>
            )}
            {showInbox && unplacedInbox.length > 0 && (
              <Box flexDirection="column" marginTop={1}>
                <Text bold>Inbox ({unplacedInbox.length})</Text>
                {unplacedInbox.map(renderLooseRow)}
              </Box>
            )}
          </Box>
        ) : (
          SECTIONS.map(s => {
            const list = rows[s.status]
            if (list.length === 0) return null
            return (
              <Box flexDirection="column" marginTop={1}>
                <Box>
                  {Svg ? (
                    <Svg source={svg(s.icon, s.color)} alt={s.label} width={16} height={16} />
                  ) : (
                    <Text>{s.emoji}</Text>
                  )}
                  <Text bold>
                    {' '}
                    {s.label} ({list.length})
                  </Text>
                </Box>
                {list.map(t => {
                  const schedTime = t.scheduled.startsWith(`${today} `)
                    ? t.scheduled.slice(today.length + 1)
                    : ''
                  return (
                    <Box key={t.id} flexDirection="column">
                      <Box>
                        <Box flexShrink={0}>
                          <Text>{'  '}</Text>
                          <Button
                            key={`${t.id}-note`}
                            label={t.id}
                            plain
                            dimColor={s.status === 'done'}
                            onPress={() => openInObsidian($, t.file)}
                          />
                        </Box>
                        {schedTime && (
                          <Box flexShrink={0} marginLeft={1}>
                            <Text color="cyan" {...small}>
                              {schedTime}
                            </Text>
                          </Box>
                        )}
                        {marks(t, today).map(m => (
                          <Box key={`${t.id}-${m.icon}`} flexShrink={0} marginLeft={1} alignItems="center">
                            {Svg ? (
                              <Svg source={svg(m.icon, m.color)} alt={m.icon} width={12} height={12} />
                            ) : (
                              <Text color={m.text}>{m.glyph}</Text>
                            )}
                            <Text {...small} color={m.text}>
                              {' '}
                              {m.label}
                            </Text>
                          </Box>
                        ))}
                        <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
                          <Text
                            wrap="truncate-end"
                            {...small}
                            dimColor={s.status === 'done'}
                            color={marks(t, today)[0]?.text}
                          >
                            {' '}
                            {t.title}
                            {showsBlocked(t) && t.blockedNote ? ` — ${t.blockedNote}` : ''}
                          </Text>
                        </Box>
                        {renderTaskControls(t)}
                      </Box>
                    </Box>
                  )
                })}
              </Box>
            )
          })
        )}
      </Box>
    )
  })
}
