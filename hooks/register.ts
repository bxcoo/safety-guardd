import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Block } from '../types'
import { checkBash, checkPath } from './rules'

const NAME = 'safety-guard'
const blocks = atom({ plugin: 'safety-guard', key: 'blocks' } as const, [], { shape: 'blocks-1' })

const FILE_TOOLS = new Set(['Read', 'Edit', 'Write', 'NotebookEdit'])

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'guard',
      description: 'Show what safety-guard blocked this session (/guard clear empties it)',
    })

    return next(e)
  })

  on('command.run', { command: 'guard' }, async ($, e) => {
    if (e.args.trim() === 'clear') {
      await update($, blocks, () => [])
      $.ui.status(undefined)

      return { text: 'safety-guard: block list cleared.' }
    }
    const list = await read($, blocks)
    if (list.length === 0) return { text: 'safety-guard: nothing blocked this session.' }
    const rows = list
      .slice(-20)
      .map(b => `• ${new Date(b.at).toISOString().slice(11, 19)}  ${b.tool}  [${b.rule}]  ${b.subject}`)

    return { text: `safety-guard: ${list.length} blocked\n${rows.join('\n')}` }
  })

  on('tool.call', async ($, e, next) => {
    let subject: string | undefined
    let rule: ReturnType<typeof checkBash>

    if (e.tool === 'Bash') {
      subject = e.command
      rule = checkBash(e.command)
    } else if (FILE_TOOLS.has(e.tool)) {
      const input = e as unknown as { file_path?: string; notebook_path?: string }
      subject = input.file_path ?? input.notebook_path
      rule = subject === undefined ? undefined : checkPath(subject)
    }
    if (rule === undefined || subject === undefined) return next(e)

    const block: Block = { at: await $.clock.now(), tool: e.tool, rule: rule.id, subject: subject.slice(0, 160) }
    await update($, blocks, list => [...list, block].slice(-100))
    $.ui.status(`🛡 blocked ${rule.id}`)
    $.ui.toast(`safety-guard blocked ${e.tool}: ${rule.why}`)

    return {
      deny:
        `${NAME}: blocked (${rule.id}) — ${rule.why}. ` +
        'If this is truly intended, explain why to the user and ask them to run it themselves.',
    }
  }).catch(($, e, next) =>
    // Fail closed: if the guard itself breaks before deciding, refuse rather than let it through.
    next.called ? next(e) : { deny: `${NAME}: its guard failed, so the call was refused.` },
  )
}
