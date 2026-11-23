# Team workflow (experimental)

Jonathan asked to work this way, as a trial. This file is their standing request to use the agents below. To turn it off, delete this file and `.claude/agents/team-*.md`.

The main session is the senior developer and team lead. It plans and writes the hard parts itself, hands easy work to cheap agents ("Usage and models" in `AGENTS.md`) and runs the tests. A change gets more agents only for its risk.

## Risky changes

Money, data, security, sync, or a new feature:

1. **Plan (lead).** Write `docs/plans/<feature>.md`: goal, out of scope, approach, risks, and numbered acceptance criteria, each with its proof. Ask Jonathan only about open product decisions.
2. **Plan review (`team-reviewer`).** Give it the plan file.
3. **Build (lead).** Delegate only the easy parts.
4. **Code review.** Send the same reviewer the diff with `SendMessage`, so it keeps the plan in mind and doesn't read it again.
5. **QA (`team-qa`).** Only for a user flow in the UI that the lead can't cheaply run itself.
6. **Fix loop.** Drop findings that are wrong or out of scope, with a reason, and fix the rest. The reviewer checks only the fix diff. At most 2 rounds, then show Jonathan what is open and the options.
7. **Report.** What changed, and the result of each criterion.

Other changes get no reviewer: the lead verifies them by running them.

## Done

- Every criterion passed with evidence.
- No open blocker. Suggestions don't block and don't restart the loop.

Keep the stage, round and open findings at the top of the plan file, so a new session resumes instead of repeating work.

## Trial

For the first 3 risky changes, add to the plan file: rounds, real bugs the reviewer and QA caught, delegated tasks that had to be redone, and what Jonathan still had to fix. Then recommend keeping, trimming or deleting each role.
