# lib/

What the actions share: a task's list and log, its maintenance, where they read, its next line, its measure, wip/.

## Parts

- `steps.js`: a task's list and log, their format checked at each read and at `append`, walked: each entry placed, none judged (`parseList`, `readLog`, `append`, `walk`, `closing`).
- `list.js`: the list's maintenance, lines put in after the position: commit lines, routes (`commitsDue`, `routeOf`, `routeLines`, `insert`).
- `layer.js`: where the actions read, a task's layer or CPI's main (`whereOf`, `readLayer`, `wipTasks`, `backlogFirst`, `pagesOf`).
- `next.js`: the next line of a walked list, said; a task in progress read from its remote branch (`nextOf`, `taskOf`).
- `measure.js`: a task's steps measured from its logs: per step its time, its tool runs, its failures (`parseToolLog`, `runsOf`, `measureOf`).
- `wip.js`: `wip/` and the backlog edited, on their texts: a task and the lines it pulls in taken, a line pulled in, a task's block closed (`pullsIn`, `taken`, `pulled`, `closed`).
