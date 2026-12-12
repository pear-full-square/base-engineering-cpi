// The next line, said (the module's README.md, "The next line"):
//   nextOf({ list, w })   a walked list's next line, where the walk
//                         stands, judging nothing: { line, value, said },
//                         line null when there is none to run; value as
//                         attached, said a sentence, the position's state:
//                         a sign-off step done, its sign-off awaited; a
//                         failure, no evaluation after it, its evaluation to
//                         put in (EVALUATE_COMMAND), not the next line; a
//                         halt, halted, nothing to run until a new
//                         evaluation is put in after it; else the next line
//                         and its action (an evaluation's, its outcome to
//                         log), or the list's end
//   taskOf(at, label)     a task in progress, its layer's list and log read
//                         from its remote branch as fetched,
//                         origin/task/<label>, in the repository at at:
//                         { label, ref, commit, date, said, next }, its
//                         said naming the ref's commit as fetched, its short
//                         hash and date; or { label, problem } when it
//                         cannot be read (a list or a log not of the format,
//                         an entry the walk cannot place)
import { named, isEvaluation, failedOf, OUTCOMES } from './steps.js'
import { readFrom, shown, commitOf, LIST, LOG } from './layer.js'

// The command that puts a failure's evaluation in.
export const EVALUATE_COMMAND = 'cpi/list/route --evaluate'

export function nextOf ({ list, w }) {
  const line = w.next
  // the last entry, by the line it names (the researcher's run names 4 before
  // 4 is the position)
  const last = w.last ? { event: w.last.event, line: w.last.step ?? `line ${w.last.line}`, ...(w.last.outcome ? { outcome: w.last.outcome } : {}), note: w.last.note } : null
  // a failure, or a halt, the position's state and no evaluation after it
  // yet: no line to run, its evaluation to put in
  if ((w.failed || w.halted) && !(line && isEvaluation(line))) {
    const failed = failedOf(list, w.index)
    if (w.failed) {
      return { line: null, value: { evaluate: named(failed), command: EVALUATE_COMMAND, last }, said: `Evaluate the failure of ${named(failed)}, ${failed.title} (${w.last.note}): its evaluation put in, ${EVALUATE_COMMAND}; then resume, route or halt, the task leader with the collaborator.` }
    }
    return { line: null, value: { halted: named(failed), command: EVALUATE_COMMAND, last }, said: `Halted at ${named(failed)}, ${failed.title}: nothing to run; the halt lifted by a new evaluation put in after it, ${EVALUATE_COMMAND}, its outcome then resume, route or halt.` }
  }
  if (!line) {
    return { line: null, value: { line: null, last }, said: `The list's end: ${w.position ? `${named(w.position)}, ${w.position.title}, the last line logged` : 'no line in it'}.` }
  }
  const value = { position: line.position, step: line.id, directive: line.directive, side: line.side, title: line.title, what: line.what, action: line.action, awaiting: w.open ? 'signed-off' : null, last }
  if (w.open) return { line, value, said: `Awaiting: ${named(line)}, ${line.title}, done, its sign-off awaited (the reviewer).` }
  const routed = w.last?.outcome === 'route' ? ` Its evaluation's outcome route: the route's lines, put in before it, next.` : ''
  const outcome = isEvaluation(line) ? ` Its entry done with its outcome, ${OUTCOMES.join(', ')}; on route, the route's lines put in after it first (cpi/list/route), then its done logged.` : ''
  return { line, value, said: `Next: ${named(line)}, ${line.title} [${line.directive} ${line.side}]: ${line.what}; its action ${line.action}.${outcome}${routed}` }
}

export function taskOf (at, label) {
  const ref = `origin/task/${label}`
  try {
    const { commit, date } = commitOf(at, ref)
    const n = nextOf(readFrom(shown(at, ref, LIST), shown(at, ref, LOG), `${ref}:${LOG}`))
    return { label, ref, commit, date, said: `${ref} as fetched, ${commit} of ${date}: ${n.said}`, next: n.value }
  } catch (err) {
    // catch: a task's layer that cannot be read (no remote branch, a list
    // or a log not of the format, an entry the walk cannot place): said for
    // that task, the others read
    return { label, problem: err.message }
  }
}
