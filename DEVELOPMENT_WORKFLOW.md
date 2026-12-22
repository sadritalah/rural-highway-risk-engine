# AI-Assisted Development Workflow

## 1. Ground rules for OpenCode CLI and Antigravity CLI

Treat the repository documentation as the source of truth. The AI coding tool must inspect existing files before changing them. Do not paste only a short project description and ask the agent to “build everything”.

For every task:
1. State the exact task and acceptance criteria.
2. Ask the agent to inspect relevant files first.
3. Ask for a brief plan before large edits.
4. Keep changes scoped.
5. Require tests or a manual verification checklist.
6. Review the diff.
7. Run the app/tests yourself.
8. Update documentation when contracts or assumptions change.

## 2. Suggested agent workflow

- Use one AI coding session per developer branch.
- Keep backend and frontend tasks separate.
- Share the same blueprint and API contract.
- Do not let both agents edit the same contract simultaneously.
- Ask the agent to list assumptions rather than inventing data.
- Never provide secrets or private user data to the agent.
- Avoid “rewrite the whole app” prompts after a working baseline exists.

## 3. First prompt to either tool

“Read README.md, PROJECT_BLUEPRINT.md, ARCHITECTURE.md, TASK_SPLIT_AND_INTEGRATION.md, API_CONTRACT.md, RISK_MODEL.md, and SAFETY_AND_PRIVACY.md before coding. Summarize the architecture, your assigned ownership, the interfaces you must preserve, and the safety constraints. Do not modify files yet. Then propose the smallest implementation plan for your first milestone.”

## 4. Coding task prompt template

```text
Task:
[One narrowly defined feature]

Context:
Follow PROJECT_BLUEPRINT.md and the relevant architecture/API docs.

Constraints:
- Preserve the API contract.
- Do not invent live data or data provenance.
- Keep simulated data labelled.
- Handle missing data explicitly.
- Do not claim physical blind-spot detection.
- Do not add unnecessary infrastructure.

Acceptance criteria:
[Observable conditions]

Before editing:
1. Inspect the relevant files.
2. State your implementation plan.
3. Identify files to create/change.

After editing:
1. Run relevant tests.
2. Report exact commands and results.
3. Summarize changed files.
4. List remaining limitations.
```

## 5. Pull request checklist

- Is the change within the developer's ownership?
- Does it preserve shared contracts?
- Are units and timestamps correct?
- Are missing/stale values handled?
- Are tests included?
- Are errors understandable?
- Is the UI safe and non-distracting?
- Is demo data labelled?
- Are docs updated?
- Does the app still start?

## 6. Do not let AI invent

- Crash statistics or official blackspots.
- Legal speed limits.
- Real-time weather or traffic integration.
- Road geometry measurements.
- Validation results or accuracy percentages.
- Regulatory approval or safety certification.

If a value is not known, use null, unknown, or a clearly labelled demo fixture.
