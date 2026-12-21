# test/steps/

The tests of `lib/steps.js`.

## Tests

- **the list**: its lines by label, numbered or not, each its position, the notes not the list's; the sign-off lines from their action.
- **the list**: a malformed line refused, named by its position.
- **the walk**: lines by their label, commit lines too.
- **the walk**: a failure's route, after its evaluation, walked as any other.
- **the walk**: after a failure, or a halt, the next entry placed as any, the state the position's.
- **the walk**: each entry placed at the first line naming it from the position down; one naming none there at the nearest line above, the position kept.
- **the walk**: an entry whose label is no line placed with the step under way, its state unchanged.
- **the walk**: its limit, a line repeated directly below the position not reached, each entry naming it on the position.
- **the entries read as written**: parseEntries, readEntries, their shape not checked again; a line not JSON, or unended, thrown.
- **the log's entries**: each of the shape, its step a label with its pointer, a bad one refused.
- **the evaluation**: evaluate and its pointer, the failed line's label; the line it names the nearest above it with that label.
- **the walk**: a failure's evaluation, its done with its outcome; one without, or an outcome on another line, placed as any.
- **the log**: appended to only, an existing line never rewritten.
- **forward only**: the former format refused, its titles not labels, its numbers not steps.
- **the headline log's entries**: with on any entry, checkpoint, researcher of the shape accepted, a malformed one refused; an old entry's signedOff accepted and ignored on read, one appended with it refused; who signs off, who checkpoints and the researcher's step not judged.
- **the walk**: a signed-off with the collaborator placed as any, on any line.
- **the walk**: a checkpoint placed by its label on its line, its state unchanged.
- **closedBy**: a commit line closes each line before it, back to the commit line above, or the list's start.
- **closing**: the commit line next, the lines it closes and the last one's ending entry from the walk, never refused.
- **the walk**: a sign-off line with a `done` before or after its `signed-off` never reopened; one with no `signed-off` its sign-off awaited.
- **the report**: each case of the list and the log detected, a line each; none where there is none.
- **the walk**: the researcher's run, the one entry not placed, wherever it is.
