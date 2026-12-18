# test/backlog/

The tests of `lib/backlog.js`, and of `lib/wip.js`'s edits on validated pages.

## Tests

- **checkPages**: valid pages, their lines, each with the labels it pulls in; the backlog's its top-level lines.
- **checkPages**: a label twice, across the two pages; a line pulling itself in; a pulled-in label missing; a clause not of the form: each said, by page and line, all at once.
- **readPages**: a checkout's two pages read through the validator; a page not there thrown.
- **takenFrom, pulledFrom**: a task taken and a line pulled, on pages validated.
- **takenFrom, pulledFrom**: the arguments' own checks kept: a label's form, where it is.
- **takenFrom, pulledFrom**: a line another backlog line pulls in refused, that line named; the pages left valid.
- **added**: the line at the backlog's top, or before a backlog line; into an empty backlog; again, nothing.
- **added**: refused: a label not of the form, a text not one line, its clause not of the form, pulling itself in, a label it pulls in not a backlog line, before not a backlog line.
