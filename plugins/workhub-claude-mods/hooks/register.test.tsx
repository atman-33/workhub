import { expect, test } from 'claude-code/testing'
import {
  attachedContext,
  buildTimeline,
  parseDailySchedule,
  parseScheduleHours,
  parseWorkHours,
  remainingFreeMinutes,
  reopens,
  withAttached,
} from './register'

const PANE = {
  plugin: 'workhub-claude-mods',
  component: 'Pane',
  requestId: 'workhub-tasks',
  props: {
    title: 'タスク',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const VAULT = '/vault'
// The session runs inside the vault: tasks/ and _ai/ exist at its root.
const inVault = (on: any, cwd: string | (() => string) = VAULT) => {
  on('session.cwd', () => ({ value: typeof cwd === 'string' ? cwd : cwd() }))
  on('fs.exists', (_: any, e: any) => ({
    // the engine resolves the path (C:\vault\tasks on Windows), so match its tail
    value: ['/vault/tasks', '/vault/_ai'].some(p =>
      String(e.path).replaceAll(String.fromCharCode(92), '/').endsWith(p),
    ),
  }))
}

const file = (id: string, title: string, status: string, extra = '') =>
  `---\nid: ${id}\ntitle: ${title}\nstatus: ${status}\n${extra}---\n\n## Description\n`

test('inbox hidden, only todays done shown, blocked marked', async ($, on) => {
  const now = new Date(2026, 10, 26, 12, 0).getTime()
  const files: Record<string, string> = {
    'T-0001 a.md': file('T-0001', 'todo one', 'todo'),
    'T-0002 b.md': file('T-0002', 'parked', 'inbox'),
    'T-0003 c.md': file('T-0003', 'finished today', 'done', 'completed: 2026-11-26 09:00\n'),
    'T-0004 d.md': file('T-0004', 'finished long ago', 'done', 'completed: 2026-11-01 09:00\n'),
    'T-0005 e.md': file('T-0005', 'stuck', 'doing', 'blocked: true\n'),
  }
  inVault(on)
  on('clock.now', () => ({ value: now }))
  on('store.get', () => ({ value: undefined }))
  on('fs.read', (_, e: any) => { return { value: files[String(e.path).replaceAll(String.fromCharCode(92), '/').split('/').pop()!] } })
  on('fs.list', (_, e: any) => { return { value: Object.keys(files).map(name => ({ name, kind: 'file', size: 1, mtimeMs: 0, isLink: false })) } })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const texts = (await ui.findAll({ type: 'Text' })).map((t: any) => t.text)
  const buttons = (await ui.findAll({ type: 'Button' })).map((b: any) => b.text)
  const all = [...texts, ...buttons].join(' | ')

  expect(all).toContain('Done 1 / 3')
  expect(all).toContain('todo one')
  expect(all).toContain('finished today')
  expect(all).toContain('stuck')
  expect(all).toContain('blocked')
  expect(all).not.toContain('[blocked]')
  for (const id of ['T-0001', 'T-0003', 'T-0005']) expect(buttons).toContain(id)
  expect(all).not.toContain('T-0002')
  expect(all).not.toContain('parked')
  expect(all).not.toContain('long ago')
  await ui.unmount()
})

const filterFiles: Record<string, string> = {
  'T-0001 a.md': file('T-0001', 'garden one', 'todo', 'project: ever-garden\n'),
  'T-0002 b.md': file('T-0002', 'garden two', 'doing', 'project: ever-garden\n'),
  'T-0003 c.md': file('T-0003', 'blade one', 'todo', 'project: blade\n'),
  'T-0004 d.md': file('T-0004', 'loose one', 'todo'),
  'T-0005 e.md': file('T-0005', 'parked only', 'inbox', 'project: parked\n'),
}

const stub = (on: any, saved: unknown, cwd: string | (() => string) = VAULT) => {
  const now = new Date(2026, 10, 26, 12, 0).getTime()
  inVault(on, cwd)
  on('clock.now', () => ({ value: now }))
  on('store.get', () => ({ value: saved }))
  on('store.set', () => ({ value: undefined }))
  on('fs.read', (_: any, e: any) => ({
    value: filterFiles[String(e.path).replaceAll(String.fromCharCode(92), '/').split('/').pop()!],
  }))
  on('fs.list', () => ({
    value: Object.keys(filterFiles).map(name => ({ name, kind: 'file', size: 1, mtimeMs: 0, isLink: false })),
  }))
}

const textsOf = async (ui: any) =>
  (await ui.findAll({ type: 'Text' })).map((t: any) => t.text).join(' | ')

test('filter options skip projects with no shown task', async ($, on) => {
  stub(on, undefined)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const select: any = await ui.find({ type: 'Select' })
  const labels = select.props.options.map((o: any) => o.label)
  expect(labels).toEqual(['All (4)', 'blade (1)', 'ever-garden (2)', '(no project) (1)'])
  expect(await textsOf(ui)).toContain('Done 0 / 4')
  await ui.unmount()
})

test('a saved project narrows the pane and its count', async ($, on) => {
  stub(on, 'ever-garden')
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const t = await textsOf(ui)
  expect(t).toContain('Done 0 / 2')
  expect(t).toContain('garden one')
  expect(t).not.toContain('blade one')
  await ui.unmount()
})

test('a saved project with no option reads as All', async ($, on) => {
  stub(on, 'parked')
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await textsOf(ui)).toContain('Done 0 / 4')
  await ui.unmount()
})

test('a session started in a vault subfolder still finds the vault', async ($, on) => {
  stub(on, undefined, '/vault/projects/foo')
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await textsOf(ui)).toContain('Done 0 / 4')
  await ui.unmount()
})

test('outside a vault the pane passes the draw on and shows nothing', async ($, on) => {
  stub(on, undefined, '/somewhere/else')
  // The hook hands ui.render to next(); with nothing beneath it, mounting fails.
  await expect($.ui.mount({ ...PANE, surface: 'desktop' })).rejects.toThrow('no implementation for ui.render')
})

// ---- status changes and the Inbox toggle
const actionFiles: Record<string, string> = {
  'T-0001 a.md': file('T-0001', 'to review', 'review'),
  'T-0002 b.md': file('T-0002', 'parked one', 'inbox'),
  'T-0003 c.md': file('T-0003', 'to start', 'todo'),
}

const stubActions = (on: any, store: Record<string, unknown>, calls: string[][]) => {
  const now = new Date(2026, 10, 26, 12, 0).getTime()
  const slash = (p: unknown) => String(p).replaceAll(String.fromCharCode(92), '/')
  on('session.cwd', () => ({ value: VAULT }))
  on('fs.exists', (_: any, e: any) => ({
    value: ['/vault/tasks', '/vault/_ai', '/scripts/task-cli.mjs'].some(p => slash(e.path).endsWith(p)),
  }))
  on('clock.now', () => ({ value: now }))
  on('store.get', (_: any, e: any) => ({ value: store[e.key] }))
  on('store.set', (_: any, e: any) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('fs.read', (_: any, e: any) => ({ value: actionFiles[slash(e.path).split('/').pop()!] }))
  on('fs.list', (_: any, e: any) => ({
    value: slash(e.path).endsWith('/workhub')
      ? [
          { name: '0.9.0', kind: 'dir', size: 0, mtimeMs: 0, isLink: false },
          { name: '0.54.0', kind: 'dir', size: 0, mtimeMs: 0, isLink: false },
        ]
      : Object.keys(actionFiles).map(name => ({ name, kind: 'file', size: 1, mtimeMs: 0, isLink: false })),
  }))
  on('process.run', (_: any, e: any) => {
    calls.push(e.argv)
    return { value: { exitCode: 0, stdout: '/home/me', stderr: '' } }
  })
}

const buttonsOf = async (ui: any) =>
  (await ui.findAll({ type: 'Button' })).map((b: any) => b.text)

test('inbox is hidden until the toggle turns it on, and that is remembered', async ($, on) => {
  const store: Record<string, unknown> = {}
  stubActions(on, store, [])
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await textsOf(ui)).not.toContain('parked one')
  expect(await buttonsOf(ui)).toContain('▸ Inbox (1)')
  await ui.press({ key: 'inbox-toggle' })
  expect(await textsOf(ui)).toContain('parked one')
  expect(store.showInbox).toBe(true)
  await ui.unmount()
})

const moveOf = (calls: string[][], verb: string) => calls.find(a => a.includes(verb))!.slice(2, -2)

test('Done runs on one pick with the newest installed task-cli', async ($, on) => {
  const calls: string[][] = []
  stubActions(on, {}, calls)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.select({ key: 'T-0001-move', value: 'done' })
  const run = calls.find(a => a.includes('update'))!
  expect(run.slice(2, 6)).toEqual(['update', 'T-0001', '--status', 'done'])
  expect(run[1].replaceAll(String.fromCharCode(92), '/')).toContain('/workhub/0.54.0/scripts/task-cli.mjs')
  await ui.unmount()
})

test('the dropdown lists the moves for the row, Review can go back to Doing', async ($, on) => {
  stubActions(on, {}, [])
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const select: any = await ui.find({ key: 'T-0001-move' })
  expect(select.props.options.map((o: any) => o.value)).toEqual(['', 'done', 'doing', 'inbox', 'block', 'archive'])
  await ui.unmount()
})

test('Doing goes back to ToDo, a blocked task offers Clear blocked, Archive uses archive', async ($, on) => {
  const calls: string[][] = []
  stubActions(on, {}, calls)
  actionFiles['T-0004 d.md'] = file('T-0004', 'in progress', 'doing', 'blocked: true' + String.fromCharCode(10))
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const select: any = await ui.find({ key: 'T-0004-move' })
  expect(select.props.options.map((o: any) => o.value)).toEqual(['', 'done', 'todo', 'inbox', 'unblock', 'archive'])
  await ui.select({ key: 'T-0004-move', value: 'unblock' })
  expect(moveOf(calls, 'update')).toEqual(['update', 'T-0004', '--blocked', 'false'])
  await ui.select({ key: 'T-0004-move', value: 'todo' })
  expect(calls.filter(a => a.includes('update')).at(-1)!.slice(2, 6)).toEqual(['update', 'T-0004', '--status', 'todo'])
  await ui.select({ key: 'T-0003-move', value: 'archive' })
  expect(moveOf(calls, 'archive')).toEqual(['archive', 'T-0003'])
  delete actionFiles['T-0004 d.md']
  await ui.unmount()
})

// ---- Done from any open status
test('ToDo and Doing offer Done first, and Done can be taken back', async ($, on) => {
  stubActions(on, {}, [])
  actionFiles['T-0004 d.md'] = file('T-0004', 'in progress', 'doing')
  actionFiles['T-0005 e.md'] = file('T-0005', 'finished', 'done', 'completed: 2026-11-26 09:00' + String.fromCharCode(10))
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const values = async (key: string) =>
    ((await ui.find({ key })) as any).props.options.map((o: any) => o.value)
  expect(await values('T-0003-move')).toEqual(['', 'done', 'doing', 'inbox', 'block', 'archive'])
  expect(await values('T-0004-move')).toEqual(['', 'done', 'todo', 'inbox', 'block', 'archive'])
  expect(await values('T-0005-move')).toEqual(['', 'review', 'doing', 'todo', 'archive'])
  delete actionFiles['T-0004 d.md']
  delete actionFiles['T-0005 e.md']
  await ui.unmount()
})

// ---- attach a task to the next prompt
test('attachedContext summarises each task, and withAttached keeps one entry per task', () => {
  const t = { id: 'T-0003', title: 'to start', status: 'todo', project: '', file: '/vault/tasks/T-0003 to start.md' }
  const one = withAttached([], t)
  expect(withAttached(one, t)).toEqual(one)
  expect(attachedContext(one)).toBe(
    'Referenced task T-0003: to start\nStatus: todo\nProject: none\nFile: /vault/tasks/T-0003 to start.md',
  )
})

test('the 📎 button attaches a task to the next prompt only, once', async ($, on) => {
  const calls: string[][] = []
  const toasts: string[] = []
  stubActions(on, {}, calls)
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('session.messages', () => ({ value: [] }))
  on('command.register', () => ({ value: undefined }))
  on('clock.every', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.panes', () => ({
    value: [{ id: 'workhub-tasks', title: 'Tasks', isShown: true, isFocused: false, isPlaced: true }],
  }))
  on('ui.toast', (_: any, e: any) => {
    toasts.push(e.text)
    return { value: undefined }
  })
  const seen: any[] = []
  on('prompt.submit', (_: any, e: any) => {
    seen.push(e)
    return { text: e.text, context: e.context }
  })
  await $.session.start({ cwd: VAULT, surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  await ui.press({ key: 'T-0003-attach' })
  expect(await textsOf(ui)).toContain('Attached: T-0003')
  expect(toasts).toContain('Attached T-0003')
  // A second press does not attach the same task twice.
  await ui.press({ key: 'T-0003-attach' })
  expect((await textsOf(ui)).match(/Attached: T-0003/g)).toHaveLength(1)

  const first: any = await $.prompt.submit({ text: 'hello' })
  expect(first.context).toEqual([
    'Referenced task T-0003: to start\nStatus: todo\nProject: none\nFile: /vault/tasks/T-0003 c.md',
  ])
  expect(seen[0].text).toBe('hello')

  // Consumed: the next prompt carries no attached context.
  expect(await textsOf(ui)).not.toContain('Attached: T-0003')
  const second: any = await $.prompt.submit({ text: 'again' })
  expect(second.context).toBeUndefined()
  await ui.unmount()
})

// ---- the row above the prompt
const BAND = {
  plugin: 'workhub-claude-mods',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 9 },
    view: {},
  },
} as const

type Git = { branch?: string; sha?: string }

// What `$.session.messages()` answers in the band tests.
let transcript: any[] = []
const wrote = (tool: string, file_path: string, isError?: true) => ({
  role: 'assistant',
  text: '',
  toolUses: [{ tool_use_id: file_path, tool, input: { file_path }, isError }],
})

const mountBand = async (
  $: any,
  on: any,
  surface: 'terminal' | 'desktop',
  git: Git | 'none' = { branch: 'feature/x' },
  cwd = VAULT,
  columns = 80,
) => {
  stub(on, undefined, cwd)
  on('process.run', (_: any, e: any) => {
    const a: string[] = e.argv
    const reply = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, stderr: '' } })
    if (git === 'none') return reply('', 128)
    if (a.includes('--show-current')) return reply(git.branch ? git.branch + String.fromCharCode(10) : '')
    if (a.includes('--short')) return reply(git.sha ? git.sha + String.fromCharCode(10) : '', git.sha ? 0 : 128)
    return reply('')
  })
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('clock.every', () => ({ value: undefined }))
  on('session.messages', () => ({ value: transcript }))
  on('tool.call', () => ({ result: {} }))
  await $.session.start({ cwd: VAULT, surface: 'terminal', isInteractive: true })
  return $.ui.mount({ ...BAND, props: { ...BAND.props, bodyColumns: columns }, surface })
}

test('files the session wrote in the vault are listed, newest first, deliverables only', async ($, on) => {
  transcript = [
    wrote('Write', '/vault/projects/0010-workhub/backlog/B-066-x/report.md'),
    wrote('Edit', '/vault/tasks/T-1 task.md'),
    wrote('Write', '/vault/_ai/logs/raw.md'),
    wrote('Write', '/elsewhere/other.md'),
    wrote('Write', '/vault/knowledge/failed.md', true),
    wrote('Write', '/vault/knowledge/note.md'),
    wrote('Edit', '/vault/projects/0010-workhub/backlog/B-066-x/report.md'),
  ]
  const ui = await mountBand($, on, 'desktop')
  const select: any = await ui.find({ type: 'Select' })
  transcript = []
  expect(select.props.options.map((o: any) => o.label)).toEqual(['Files (2)', 'report.md', 'note.md'])
  expect(select.props.options[1].value).toBe('/vault/projects/0010-workhub/backlog/B-066-x/report.md')
  await ui.unmount()
})

test('no files written, no dropdown', async ($, on) => {
  transcript = []
  const ui = await mountBand($, on, 'desktop')
  expect(await ui.find({ type: 'Select' })).toBeUndefined()
  await ui.unmount()
})

test('a file written during the session joins the list', async ($, on) => {
  transcript = []
  const ui = await mountBand($, on, 'desktop')
  await $.tool.call({ tool: 'Write', file_path: '/vault/knowledge/new.md', content: 'x' })
  const select: any = await ui.find({ type: 'Select' })
  expect(select.props.options.map((o: any) => o.label)).toEqual(['Files (1)', 'new.md'])
  await ui.unmount()
})

test('a row names the folder, its parent and the branch', async ($, on) => {
  const ui = await mountBand($, on, 'terminal', { branch: 'main' }, 'C:/repos/vault')
  const text = (await ui.findAll({ type: 'Text' })).map((t: any) => t.text).join('')
  expect(text).toContain('vault')
  expect(text).toContain('C:' + String.fromCharCode(92) + 'repos')
  expect(text).toContain('main')
  await ui.unmount()
})

test('a detached HEAD shows the short commit id', async ($, on) => {
  const ui = await mountBand($, on, 'terminal', { sha: 'abc1234' })
  expect((await ui.findAll({ type: 'Text' })).map((t: any) => t.text).join('')).toContain('abc1234')
  await ui.unmount()
})

test('outside git the folder shows and the branch does not', async ($, on) => {
  const ui = await mountBand($, on, 'terminal', 'none')
  const text = (await ui.findAll({ type: 'Text' })).map((t: any) => t.text).join('')
  expect(text).toContain('vault')
  expect(text).not.toContain('⑂')
  await ui.unmount()
})

// ---- blocked and dependencies
const NL = String.fromCharCode(10)
const depFiles: Record<string, string> = {
  'T-0001 a.md': file('T-0001', 'waits on two', 'todo', 'depends_on: [T-0002, T-0003, T-0009]' + NL),
  'T-0002 b.md': file('T-0002', 'running', 'doing'),
  'T-0003 c.md': file('T-0003', 'finished', 'done', 'completed: 2026-11-26 09:00' + NL),
  'T-0004 d.md': file('T-0004', 'waits on one open', 'todo', 'depends_on: [T-0002, T-0005]' + NL),
  'T-0005 e.md': file('T-0005', 'also open', 'todo'),
  'T-0006 f.md': file('T-0006', 'block list form', 'todo', 'depends_on:' + NL + '  - T-0002' + NL),
  'T-0007 g.md': file('T-0007', 'all predecessors done', 'todo', 'depends_on: [T-0003]' + NL),
  'T-0008 h.md': file(
    'T-0008',
    'stuck',
    'doing',
    'blocked: true' + NL + 'blocked_note: vendor quote' + NL + 'blocked_since: 2026-11-23' + NL,
  ),
}

const stubDeps = (on: any) => {
  const now = new Date(2026, 10, 26, 12, 0).getTime()
  inVault(on)
  on('clock.now', () => ({ value: now }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('fs.read', (_: any, e: any) => ({
    value: depFiles[String(e.path).replaceAll(String.fromCharCode(92), '/').split('/').pop()!],
  }))
  on('fs.list', () => ({
    value: Object.keys(depFiles).map(name => ({ name, kind: 'file', size: 1, mtimeMs: 0, isLink: false })),
  }))
}

const textList = async (ui: any) => (await ui.findAll({ type: 'Text' })).map((t: any) => String(t.text).trim())

test('a task with open predecessors shows the first one and how many more', async ($, on) => {
  stubDeps(on)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const texts = await textList(ui)
  // T-0001: T-0003 is done and T-0009 does not exist, so only T-0002 holds it.
  // T-0004 has two open ones; T-0006 uses the block list form.
  expect(texts).toContain('T-0002+1')
  // the marks on T-0001 and T-0006 (ids are Buttons, not Text)
  expect(texts.filter((t: string) => t === 'T-0002').length).toBe(2)
  await ui.unmount()
})

test('predecessors that are all done leave no mark', async ($, on) => {
  stubDeps(on)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const texts = await textList(ui)
  // T-0007 depends only on T-0003, which is done: no T-0003 mark beside its row
  expect(texts.filter((t: string) => t.startsWith('T-0003')).length).toBe(0)
  await ui.unmount()
})

test('a predecessor in review leaves no mark', async ($, on) => {
  stubDeps(on)
  depFiles['T-0012 l.md'] = file('T-0012', 'handed over', 'review')
  depFiles['T-0013 m.md'] = file('T-0013', 'waits on review', 'todo', 'depends_on: [T-0012]' + NL)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const texts = await textList(ui)
  delete depFiles['T-0012 l.md']
  delete depFiles['T-0013 m.md']
  expect(texts.filter((t: string) => t.startsWith('T-0012')).length).toBe(0)
  await ui.unmount()
})

test('a blocked task shows the days and its note after the title', async ($, on) => {
  stubDeps(on)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const texts = await textList(ui)
  expect(texts).toContain('3d')
  expect(texts).toContain('stuck — vendor quote')
  await ui.unmount()
})

test('row text is one step smaller where the engine can draw it', async ($, on) => {
  stubDeps(on)
  try {
    on('session.version', () => ({ value: { version: '2.1.330' } }))
  } catch {
    return // an engine too old to know the op is the case the mod leaves alone
  }
  // The test runner on the PATH can be older than the version this test claims,
  // and refuses the prop itself; only the app's engine can show it drawn.
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' }).catch((err: any) => {
    if (String(err).includes('not allowed')) return undefined
    throw err
  })
  if (!ui) return
  const title: any = (await ui.findAll({ type: 'Text' })).find((t: any) => String(t.text).includes('stuck'))
  expect(title.props.size).toBe('footnote')
  await ui.unmount()
})

// ---- one row, and what it gives up when it is narrow
const LONG = 'C:/some/very/long/path/here/vault'
const rowText = async ($: any, on: any, columns: number) => {
  const ui = await mountBand($, on, 'desktop', { branch: 'main' }, LONG, columns)
  const text = (await ui.findAll({ type: 'Text' })).map((t: any) => t.text).join('')
  await ui.unmount()
  return text
}

test('a wide row holds the folder with its parent and the branch, and no context figure', async ($, on) => {
  const text = await rowText($, on, 200)
  for (const part of ['vault', 'some', 'main']) expect(text).toContain(part)
  expect(text).not.toContain('%')
})

test('a row too narrow for the parent folder drops it and keeps the name and branch', async ($, on) => {
  const text = await rowText($, on, 30)
  expect(text).not.toContain('some')
  expect(text).toContain('vault')
  expect(text).toContain('main')
})

test('a waiting task cannot be moved to Doing', async ($, on) => {
  stubDeps(on)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const options = async (key: string) =>
    ((await ui.find({ key })) as any).props.options.map((o: any) => o.value)
  expect(await options('T-0001-move')).toEqual(['', 'done', 'inbox', 'block', 'archive'])
  expect(await options('T-0007-move')).toContain('doing')
  await ui.unmount()
})


// ---- a pane the engine left waiting
const submitIn = async ($: any, on: any, panes: object[], cwd = VAULT) => {
  const opened: string[] = []
  stub(on, undefined, cwd)
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: undefined }))
  on('clock.every', () => ({ value: undefined }))
  on('ui.open', (_: any, e: any) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('ui.panes', () => ({ value: panes }))
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }))
  await $.session.start({ cwd, surface: 'terminal', isInteractive: true })
  opened.length = 0 // the open at session start is not what these tests count
  return opened
}

// the engine fills the rest of a prompt's input; a test gives the text alone
const submit = ($: any) => $.prompt.submit({ text: 'hello' })

const waiting = { id: 'workhub-tasks', title: 'Tasks', isShown: false, isFocused: false, isPlaced: false }

test('a prompt opens a waiting pane again and still enters', async ($, on) => {
  const opened = await submitIn($, on, [waiting])
  const result: any = await submit($)
  expect(opened).toEqual(['workhub-tasks'])
  expect(result.text).toBe('hello')
})

test('a prompt leaves a placed pane alone', async ($, on) => {
  const opened = await submitIn($, on, [{ ...waiting, isShown: true, isPlaced: true }])
  await submit($)
  expect(opened).toEqual([])
})

test('a prompt opens the pane when it is not in the list', async ($, on) => {
  const opened = await submitIn($, on, [])
  await submit($)
  expect(opened).toEqual(['workhub-tasks'])
})

// The kit cannot raise a person's close (its `$` has no ui.close), so the
// condition the prompt hook applies is checked on its own.
test('a pane the person closed by hand is not opened by a prompt', () => {
  expect(reopens([], true)).toBe(false)
  expect(reopens([waiting], true)).toBe(false)
  expect(reopens([], false)).toBe(true)
  expect(reopens([waiting], false)).toBe(true)
  const placed = { ...waiting, isShown: true, isPlaced: true }
  expect(reopens([placed], false)).toBe(false)
})

test('a vault missed at session.start is set up by the first prompt', async ($, on) => {
  // session.start sees a folder outside the vault; by the first prompt the
  // vault is there to find.
  let cwd = '/somewhere/else'
  const opened: string[] = []
  const commands: string[] = []
  let timers = 0
  stub(on, undefined, () => cwd)
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('session.messages', () => ({ value: [] }))
  on('command.register', (_: any, e: any) => {
    commands.push(e.name)
    return { value: undefined }
  })
  on('clock.every', () => {
    timers++
    return { value: undefined }
  })
  on('ui.open', (_: any, e: any) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('ui.panes', () => ({ value: [] }))
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }))
  await $.session.start({ cwd, surface: 'desktop', isInteractive: true })
  expect(opened).toEqual([])
  expect(commands).toEqual([])

  cwd = VAULT
  const result: any = await submit($)
  expect(result.text).toBe('hello')
  expect(opened).toEqual(['workhub-tasks'])
  expect(commands).toEqual(['workhub-tasks'])
  expect(timers).toBe(1)

  // The setup runs once: a second prompt registers nothing more.
  await submit($)
  expect(commands).toEqual(['workhub-tasks'])
  expect(timers).toBe(1)
})

test('a prompt outside a vault opens nothing', async ($, on) => {
  const opened = await submitIn($, on, [waiting], '/somewhere/else')
  await submit($)
  expect(opened).toEqual([])
})

test('the row above the prompt draws before session.start has run', async ($, on) => {
  stub(on, undefined)
  on('process.run', () => ({
    value: { exitCode: 0, stdout: 'main', stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
  }))
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const text = (await ui.findAll({ type: 'Text' })).map((t: any) => t.text).join('')
  expect(text).toContain('vault')
  expect(text).toContain('main')
  await ui.unmount()
})

test('inbox rows show blocked and open predecessors', async ($, on) => {
  stubDeps(on)
  depFiles['T-0010 j.md'] = file(
    'T-0010',
    'parked and stuck',
    'inbox',
    'blocked: true' + NL + 'blocked_note: spec open' + NL + 'blocked_since: 2026-11-21' + NL,
  )
  depFiles['T-0011 k.md'] = file('T-0011', 'parked and waiting', 'inbox', 'depends_on: [T-0005]' + NL)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'inbox-toggle' })
  const texts = await textList(ui)
  delete depFiles['T-0010 j.md']
  delete depFiles['T-0011 k.md']
  expect(texts).toContain('5d')
  expect(texts).toContain('parked and stuck — spec open')
  expect(texts).toContain('T-0005')
  await ui.unmount()
})

test('open columns follow `order`; unordered tasks come last, by id', async ($, on) => {
  const now = new Date(2026, 10, 26, 12, 0).getTime()
  const files: Record<string, string> = {
    'T-0001 a.md': file('T-0001', 'never ordered', 'todo'),
    'T-0002 b.md': file('T-0002', 'second', 'todo', 'order: 2\n'),
    'T-0003 c.md': file('T-0003', 'first', 'todo', 'order: 0.5\n'),
    'T-0004 d.md': file('T-0004', 'never ordered too', 'todo'),
    'T-0005 e.md': file('T-0005', 'review a', 'review', 'order: 2\n'),
    'T-0006 f.md': file('T-0006', 'review b', 'review', 'order: 1\n'),
  }
  inVault(on)
  on('clock.now', () => ({ value: now }))
  on('store.get', () => ({ value: undefined }))
  on('fs.read', (_, e: any) => { return { value: files[String(e.path).replaceAll(String.fromCharCode(92), '/').split('/').pop()!] } })
  on('fs.list', () => ({ value: Object.keys(files).map(name => ({ name, kind: 'file', size: 1, mtimeMs: 0, isLink: false })) }))

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const ids = (await ui.findAll({ type: 'Button' }))
    .map((b: any) => b.text)
    .filter((t: string) => /^T-\d+$/.test(t))
  // Review is drawn above ToDo; inside each, `order` decides.
  expect(ids).toEqual(['T-0006', 'T-0005', 'T-0003', 'T-0002', 'T-0001', 'T-0004'])
  await ui.unmount()
})

test('the row above the prompt lists attached tasks and takes one off', async ($, on) => {
  stubActions(on, {}, [])
  on('ui.toast', () => ({ value: undefined }))
  const seen: any[] = []
  on('prompt.submit', (_: any, e: any) => {
    seen.push(e)
    return { text: e.text, context: e.context }
  })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await textsOf(band)).not.toContain('Attached')

  await pane.press({ key: 'T-0003-attach' })
  expect(await textsOf(band)).toContain('📎 Attached')
  await band.press({ key: 'detach-T-0003' })
  expect(await textsOf(band)).not.toContain('Attached')

  await $.prompt.submit({ text: 'hello' })
  expect(seen[0].context).toBeUndefined()
  await band.unmount()
  await pane.unmount()
})

test('parseDailySchedule parses time ranges and ignores malformed lines', () => {
  const md = [
    '# 2026-12-24',
    '- 13:00-14:00 設計レビュー MTG',
    '- 09:30–10:00 朝会',
    '- 16:00~16:30 1on1',
    '- 18:00-17:00 invalid reversed',
    'plain text line',
  ].join('\n')
  const events = parseDailySchedule(md)
  expect(events.map(e => `${e.start}-${e.end} ${e.title}`)).toEqual([
    '09:30-10:00 朝会',
    '13:00-14:00 設計レビュー MTG',
    '16:00-16:30 1on1',
  ])
})

test('Today view merges scheduled tasks, MTG events, gaps, and unscheduled tasks', async ($, on) => {
  const now = new Date(2026, 11, 24, 10, 15).getTime()
  const slash = (p: unknown) => String(p).replaceAll(String.fromCharCode(92), '/')
  const taskFiles: Record<string, string> = {
    'T-0001 a.md': file('T-0001', 'morning work', 'doing', 'scheduled: 2026-12-24 10:00\nduration: 90\n'),
    'T-0002 b.md': file('T-0002', 'afternoon work', 'todo', 'scheduled: 2026-12-24 14:00\nduration: 60\n'),
    'T-0003 c.md': file('T-0003', 'unscheduled review', 'review'),
  }
  const scheduleMd = '# 2026-12-24\n- 09:30-10:00 朝会\n- 13:00-14:00 設計レビュー\n'
  const store: Record<string, unknown> = {}

  on('session.cwd', () => ({ value: VAULT }))
  on('fs.exists', (_: any, e: any) => ({
    value: ['/vault/tasks', '/vault/_ai', '/vault/daily-schedule/2026-12-24.md'].some(p =>
      slash(e.path).endsWith(p),
    ),
  }))
  on('clock.now', () => ({ value: now }))
  on('store.get', (_: any, e: any) => ({ value: store[e.key] }))
  on('store.set', (_: any, e: any) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('fs.read', (_: any, e: any) => {
    const p = slash(e.path)
    if (p.endsWith('/daily-schedule/2026-12-24.md')) return { value: scheduleMd }
    return { value: taskFiles[p.split('/').pop()!] }
  })
  on('fs.list', () => ({
    value: Object.keys(taskFiles).map(name => ({ name, kind: 'file', size: 1, mtimeMs: 0, isLink: false })),
  }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // Default view is Status, showing today's scheduled time badge next to T-0001.
  expect(await textsOf(ui)).toContain('10:00')
  expect(await textsOf(ui)).toContain('Doing (1)')

  // Switch to Today timeline view.
  await ui.press({ key: 'view-today' })
  expect(store.viewMode).toBe('today')
  const t = await textsOf(ui)
  expect(t).toContain('Today · 2026-12-24')
  expect(t).toContain('(09:00-18:00)')
  expect(t).toContain('Free 4h30m')
  // What is over is folded until the toggle opens it, and that is remembered.
  expect(t).not.toContain('朝会')
  await ui.press({ key: 'finished-toggle' })
  expect(store.showFinished).toBe(true)
  const opened = await textsOf(ui)
  expect(opened).toContain('09:00-09:30 ── Free 30m')
  expect(opened).toContain('朝会')
  expect(t).toContain('10:00-11:30')
  expect(t).toContain('10:15')
  expect(t).toContain('11:30-13:00 ── Free 1h30m')
  expect(t).toContain('設計レビュー')
  expect(t).toContain('14:00-15:00')
  expect(t).toContain('15:00-18:00 ── Free 3h')
  expect(t).toContain('unscheduled review')

  // Collapse unscheduled section.
  await ui.press({ key: 'unscheduled-toggle' })
  expect(store.showUnscheduled).toBe(false)
  expect(await textsOf(ui)).not.toContain('unscheduled review')

  await ui.unmount()
})

test('Today view reads work_hours from vault settings and allows per-day override', async ($, on) => {
  const now = new Date(2026, 11, 24, 9, 10).getTime()
  const slash = (p: unknown) => String(p).replaceAll(String.fromCharCode(92), '/')
  const store: Record<string, unknown> = { viewMode: 'today' }
  let scheduleMd = '# 2026-12-24\n- 10:00-11:00 定例\n'

  on('session.cwd', () => ({ value: VAULT }))
  on('fs.exists', (_: any, e: any) => ({
    value: [
      '/vault/tasks',
      '/vault/_ai',
      '/vault/.workhub/settings.json',
      '/vault/daily-schedule/2026-12-24.md',
    ].some(p => slash(e.path).endsWith(p)),
  }))
  on('clock.now', () => ({ value: now }))
  on('store.get', (_: any, e: any) => ({ value: store[e.key] }))
  on('store.set', (_: any, e: any) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('fs.read', (_: any, e: any) => {
    const p = slash(e.path)
    if (p.endsWith('/.workhub/settings.json')) {
      return { value: JSON.stringify({ settings: { work_hours: '08:30-17:30' } }) }
    }
    if (p.endsWith('/daily-schedule/2026-12-24.md')) return { value: scheduleMd }
    return { value: '' }
  })
  on('fs.list', () => ({ value: [] }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const t1 = await textsOf(ui)
  expect(t1).toContain('(08:30-17:30)')
  expect(t1).toContain('08:30-10:00 ── Free 1h30m')
  expect(t1).toContain('11:00-17:30 ── Free 6h30m')
  expect(t1).toContain('Free 7h20m')
  await ui.unmount()

  // Per-day override via `hours:` line in daily-schedule/YYYY-MM-DD.md wins.
  scheduleMd = 'hours: 09:00-15:00\n- 10:00-11:00 定例\n'
  expect(parseScheduleHours(scheduleMd)).toEqual({ startMin: 540, endMin: 900 })
  expect(parseWorkHours('08:30-17:30')).toEqual({ startMin: 510, endMin: 1050 })
  const tl = buildTimeline([], parseDailySchedule(scheduleMd), '2026-12-24', { startMin: 540, endMin: 900 })
  expect(remainingFreeMinutes(tl.items, 9 * 60 + 10)).toBe(50 + 240)
})

for (const view of ['status', 'today']) {
  test(`row controls share one row box in the ${view} view`, async ($, on) => {
    stub(on, view)
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    const box: any = await ui.find({ key: 'T-0001-controls' })
    expect(box.type).toBe('Box')
    expect(box.props.flexDirection).not.toBe('column')
    await ui.unmount()
  })
}

const dayFiles: Record<string, string> = {
  'T-0001 a.md': file('T-0001', 'open one', 'todo'),
  'T-0002 b.md': file('T-0002', 'parked idea', 'inbox'),
  'T-0003 c.md': file('T-0003', 'parked but timed', 'inbox', 'scheduled: 2026-12-24 14:00\nduration: 60\n'),
}

const stubDay = (on: any, store: Record<string, unknown>) => {
  const now = new Date(2026, 11, 24, 10, 15).getTime()
  const slash = (p: unknown) => String(p).replaceAll(String.fromCharCode(92), '/')
  inVault(on)
  on('clock.now', () => ({ value: now }))
  on('store.get', (_: any, e: any) => ({ value: store[e.key] }))
  on('store.set', (_: any, e: any) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('fs.read', (_: any, e: any) => ({ value: dayFiles[slash(e.path).split('/').pop()!] }))
  on('fs.list', () => ({
    value: Object.keys(dayFiles).map(name => ({ name, kind: 'file', size: 1, mtimeMs: 0, isLink: false })),
  }))
}

test('Today lists the inbox once switched on, and always places a timed inbox task', async ($, on) => {
  stubDay(on, { viewMode: 'today' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const off = await textsOf(ui)
  expect(off).toContain('parked but timed')
  expect(off).not.toContain('parked idea')

  await ui.press({ key: 'inbox-toggle' })
  const on_ = await textsOf(ui)
  expect(on_).toContain('parked idea')
  expect(on_).toContain('Inbox (')
  // once on the timeline, not listed again
  expect((await ui.findAll({ type: 'Button' })).filter((b: any) => b.text === 'T-0003').length).toBe(1)
  await ui.unmount()
})

test('a task past its time stays in view until it is done', async ($, on) => {
  const late = {
    'T-0004 d.md': file('T-0004', 'left over', 'todo', 'scheduled: 2026-12-24 09:00\nduration: 30\n'),
    'T-0005 e.md': file(
      'T-0005',
      'already finished',
      'done',
      'scheduled: 2026-12-24 09:30\nduration: 30\ncompleted: 2026-12-24\n',
    ),
  }
  Object.assign(dayFiles, late)
  try {
    stubDay(on, { viewMode: 'today' })
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    const text = await textsOf(ui)
    expect(text).toContain('left over')
    expect(text).not.toContain('already finished')
    const toggle: any = await ui.find({ key: 'finished-toggle' })
    expect(toggle.props.label).toBe('▸ Finished (1)')
    await ui.unmount()
  } finally {
    for (const name of Object.keys(late)) delete dayFiles[name]
  }
})

test('Ask Claude attaches what is left of today to the next prompt, once', async ($, on) => {
  stubDay(on, { viewMode: 'today' })
  on('ui.toast', () => ({ value: undefined }))
  const seen: any[] = []
  on('prompt.submit', (_: any, e: any) => {
    seen.push(e)
    return { text: e.text, context: e.context }
  })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await pane.press({ key: 'consult' })
  expect(await textsOf(pane)).toContain('Schedule')

  await $.prompt.submit({ text: 'where does T-0001 fit?' })
  const context = seen[0].context.join('\n')
  expect(context).toContain('10:15-14:00 free (3h45m)')
  expect(context).toContain('14:00-15:00 T-0003 parked but timed')
  await $.prompt.submit({ text: 'again' })
  expect(seen[1].context).toBeUndefined()
  await pane.unmount()
})

test('a schedule line carries its label only when one is written', () => {
  const events = parseDailySchedule(
    ['- 11:30-12:00 [MTG] 昼会', '- 12:00-13:00 [休憩] 昼食', '- 16:00-16:30 ビルド待ち', '- 17:00-17:30 [spec](https://example.com) を読む'].join('\n'),
  )
  expect(events.map(e => [e.label, e.title])).toEqual([
    ['MTG', '昼会'],
    ['休憩', '昼食'],
    [undefined, 'ビルド待ち'],
    [undefined, '[spec](https://example.com) を読む'],
  ])
})
