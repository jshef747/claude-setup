# Team workflow

Jonathan asked to work this way. To turn it off, delete this file and `.claude/agents/team-reviewer.md`.

The main session works alone by default: no plan file, no reviewer, no other agents. For an easy task, doing it costs less than writing a brief and checking what comes back. When an orchestrator runs, it is the main session and always delegates (`orchestrator` skill).

## Risky changes

Money, data, security or sync:

1. **Plan.** Write `docs/plans/<feature>.md` in at most 40 lines: goal, out of scope, approach, risks, and numbered acceptance criteria, each with its proof. Ask Jonathan only about open product decisions.
2. **Plan review.** One pass of `team-reviewer` on the plan file. Fix what is right, drop what is wrong with a reason.
3. **Build and test** alone. Code review only if the approach changed during the build: send the same reviewer the diff with `SendMessage`, once.
4. **Report.** What changed, and the result of each criterion.

Keep the stage and open items at the top of the plan file, so a new session resumes instead of repeating work.
