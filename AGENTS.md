# Contact Light working agreement

## First action on every user message

Append **every user-authored message verbatim** to [docs/PROMPTS.md](docs/PROMPTS.md) before other project work, including questions, corrections, feedback, confirmations and messages received during a task. Check the tail first. Resume after an interruption without logging the same delivery twice. Preserve separately submitted repeats. Backfill any missed messages in order.

- Use the next sequential number and a separate timestamp with time zone (Europe/Athens). Use known precision only. If using receipt time, label it accordingly.
- Put the untouched body in a text fence longer than any run of backticks in it. Preserve all characters, whitespace, typos, code and formatting. Never summarize, translate or silently edit. Keep metadata outside the body.
- Exclude automatically injected environment context, assistant and agent replies, tools and internal instructions. The log is public. Flag credentials or private content to the owner before committing or pushing affected entries. If writing is blocked, report and backfill at the first opportunity.

## Run one daily task

Read the short root STATE.md when present, the relevant section of [docs/PLAN.md](docs/PLAN.md) and applicable decisions in [docs/BRIEF.md](docs/BRIEF.md). Apply current user feedback first. Day 1 creates the missing project files. Leave docs/grilling.md as a document. Do not install it as a skill.

Astra handles engineering. Only when a specific unanswered question blocks the task, use a **Sol** subagent for targeted online research. Request primary links, locators and concise findings. No Astra browsing or other delegation without explicit instructions. Work offline from owner downloads. Inspect metadata and small windows, avoid dumping large files or repeated screenshot playthroughs. Prefer deterministic tests and geometric checks. Use targeted visual checks when needed. Respect the owner's Plus budget and report any known risks without guessing remaining quota.

## Preserve the evidence

Protect all four essentials in the brief. Enter each physical value, historical datum and asset in root SOURCES.md with units, reference frame or event definition where relevant, source URL, page or product ID, credit, rights and uncertainty. Separate measurements, reconstruction and simulation choices. Mark unverified items TODO with the needed check. Never present invented constants as sourced values. Credit sources in game. Follow the audio and imagery restrictions in the brief.

Keep raw downloads and intermediates out of Git. Record checksums and repeatable conversion steps. Commit small browser assets, original source, tests, licenses and documentation. No external runtime dependencies.

## Finish every task

- Keep a working build. Test the changed behavior and check for regressions. Use the fixed replay when available. Clearly identify untested hardware and pending checks.
- Keep STATE.md short. Replace obsolete information with current build, latest checks, outstanding blockers, next task and any pending Git operations. Keep detailed evidence in SOURCES.md.
- Make meaningful local commits as soon as coherent changes work. Check staged files for secrets, unrelated edits and raw data. Push completed tested work to main when access permits. Never force-push, rewrite history or discard owner changes. If blocked, record the reason and provide exact recovery commands for the actual checkout. Never claim an unavailable commit or deployment.
- End with a short summary, commit and deployment status, limitations and a 10–15 minute owner checklist. Briefly explain graphics choices that change what to inspect. The owner handles public announcements and contest submission.
