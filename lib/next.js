// The next line, said (the module's README.md, "The next line"):
//   nextOf({ list, w })   a walked list's next line, where the walk
//                         stands, judging nothing: { line, value, said },
//                         line null when there is none to run; value as
//                         attached, said a sentence, the position's state:
//                         a sign-off step done, its sign-off awaited; a
//                         failure, no evaluation after it, its evaluation to
//                         add (EVALUATE_COMMAND, printing it), not the next
//                         line; a halt, halted, nothing to run until a new
//                         evaluation is added after it; else the next line
//                         and its action (an evaluation's, its outcome to
//                         log), or the list's end; an evaluation the
//                         position's naming no line above it, that
//                         problem, nothing to run; a line said by its
//                         label with its pointer, its attached step the
//                         log's step for it; the route action it names
//                         cpi's, cpi/list/route (EVALUATE_COMMAND)
//   nextIn(read, route)   the same, the route action it names a protocol's,
//                         route its target (cpi-task/route)
//   taskOf(at, label)     a task in progress, its layer's list and log read
//                         from its remote branch as fetched,
//                         origin/task/<label>, in the repository at at:
//                         { label, ref, commit, date, said, next }, its
//                         said naming the ref's commit as fetched, its short
//                         hash and date; or { label, problem } when it
//                         cannot be read (a list or a log not of the format,
//                         an entry the walk cannot place); its next line
//                         nextOf's
//   taskIn(at, label, route)  the same, its next line nextIn's
//   unplacedOf(w)         a walkOver's entries it cannot place, out of
//                         order, as reported: [{ entry, event, step, note
//                         }], entry its line in the log, from 1
//   taskOver(at, label, route)  taskIn's, its list and log read through
//                         readFromOver: the entries not checked again, an
//                         entry the walk cannot place not a problem, its
//                         next line said from the placed ones, unplaced
//                         beside it (unplacedOf), [] when none
import { named, isEvaluation, failedOf, OUTCOMES } from './steps.js'
import { readFrom, readFromOver, shown, commitOf, LIST, LOG } from './layer.js'

// The route action cpi's; a failure's evaluation printed by it, --evaluate,
// for the task leader to add.
const ROUTE = 'cpi/list/route'
export const EVALUATE_COMMAND = `${ROUTE} --evaluate`

export const nextOf = read => nextIn(read, ROUTE)

export function nextIn ({ list, w }, route) {
  const command = `${route} --evaluate`
  const line = w.next
  // the last entry, by its step, the line it names (the researcher's run
  // names plan before plan is the position)
  const last = w.last ? { event: w.last.event, step: w.last.step, ...(w.last.outcome ? { outcome: w.last.outcome } : {}), note: w.last.note } : null
  // a failure, or a halt, the position's state and no evaluation after it
  // yet: no line to run, its evaluation to add
  if ((w.failed || w.halted) && !(line && isEvaluation(line))) {
    const failed = failedOf(list, w.index)
    // an evaluation naming no line above it: that problem, nothing to run
    if (!failed) {
      const at = list[w.index]
      return { line: null, value: { unnamed: named(at), last }, said: `Nothing to evaluate: ${named(at)} names no line above it; nothing to run, the list the task leader's.` }
    }
    if (w.failed) {
      return { line: null, value: { evaluate: named(failed), command, last }, said: `Evaluate the failure of ${named(failed)} (${w.last.note}): its evaluation to add, ${command}; then resume, route or halt, the task leader with the collaborator.` }
    }
    return { line: null, value: { halted: named(failed), command, last }, said: `Halted at ${named(failed)}: nothing to run; the halt lifted by a new evaluation added after it, ${command}, its outcome then resume, route or halt.` }
  }
  if (!line) {
    return { line: null, value: { line: null, last }, said: `The list's end: ${w.position ? `${named(w.position)}, the last line logged` : 'no line in it'}.` }
  }
  const value = { position: line.position, step: named(line), directive: line.directive, side: line.side, label: line.label, what: line.what, action: line.action, awaiting: w.open ? 'signed-off' : null, last }
  if (w.open) return { line, value, said: `Awaiting: ${named(line)}, done, its sign-off awaited (the reviewer).` }
  const routed = w.last?.outcome === 'route' ? ` Its evaluation's outcome route: the route's lines, added before it, next.` : ''
  const outcome = isEvaluation(line) ? ` Its entry done with its outcome, ${OUTCOMES.join(', ')}; on route, the route's lines added after it first (${route}), then its done logged.` : ''
  return { line, value, said: `Next: ${named(line)} [${line.directive} ${line.side}]: ${line.what}; its action ${line.action}.${outcome}${routed}` }
}

export const taskOf = (at, label) => taskIn(at, label, ROUTE)

export const taskIn = (at, label, route) => taskBy(at, label, route, readFrom)

export const unplacedOf = w => w.unplaced.map(({ n, entry }) => ({ entry: n, event: entry.event, step: entry.step, note: entry.note }))

export const taskOver = (at, label, route) => taskBy(at, label, route, readFromOver, read => ({ unplaced: unplacedOf(read.w) }))

function taskBy (at, label, route, reader, more = () => ({})) {
  const ref = `origin/task/${label}`
  try {
    const { commit, date } = commitOf(at, ref)
    const read = reader(shown(at, ref, LIST), shown(at, ref, LOG), `${ref}:${LOG}`)
    const n = nextIn(read, route)
    return { label, ref, commit, date, said: `${ref} as fetched, ${commit} of ${date}: ${n.said}`, next: n.value, ...more(read) }
  } catch (err) {
    // catch: a task's layer that cannot be read (no remote branch, a list
    // or a log not of the format, an entry the walk cannot place): said for
    // that task, the others read
    return { label, problem: err.message }
  }
}
