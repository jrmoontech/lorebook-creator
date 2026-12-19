# Prompted Additions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Instructions box for one-click actions, "Add from a prompt" (plan → review → batched write), and book-wide LLM Edit (select → batched edit → review).

**Architecture:** Two pure helpers go in a new `lib/text.js` (Node-tested). Everything else is UI and SillyTavern glue in `index.js`, reusing `lbcGen`, `parseBlocks`, `blocksToEntries`, `lbcRetag`, `lbcContextOf`, `lbcBlockFields`, `lbcApplyFields` and the `#lbc-cv-modal` look. E2E scenarios in `tests/e2e/run.py` drive the UI against the fake model.

**Tech Stack:** as the 1.17.0 plan (vanilla JS ES modules, `node:test`, Python Playwright + real SillyTavern 1.19.1).

**Spec:** `docs/superpowers/specs/2026-12-19-prompted-additions-design.md`

## Global Constraints

- Version stays 1.17.0 (unreleased); README history extends the 1.17.0 entry.
- Instruction block text: `USER INSTRUCTIONS (follow these; the format rules still apply):`
- Add from a prompt: plan cap **60**, write batches of **8**; blank count = as many as needed, number = exactly that many.
- Book-wide edit: batches of **6**; scope = current category filter; snippets **150** chars, tag-free.
- Nothing from these features is applied without a review step, except Expand / per-category add / Improve (direct today).
- `index.js` and `style.css` keep CRLF line endings in commits (edit in LF, convert back, commit with `.git/info/attributes` `-text`, then remove it).
- Commits on `feature/authoring-standards`, author `Claude <noreply@anthropic.com>`.

## Review Focus

1. Planned name that already exists as an entry title → dropped from the plan (Task 3 e2e `add-from-prompt` asserts the duplicate is absent).
2. The model returns a different name/category than planned → planned name and category win (Task 3 e2e asserts retagged content).
3. A write batch fails → earlier and later batches still land, failure counted (Task 3 e2e queues `__HTTP500__` for one batch).
4. Instructions typed, then the user clicks an unrelated action (Audit, export) → instructions remain for the next LLM action, not consumed (Task 2 e2e).
5. Book-wide edit where the model omits unchanged entries or returns an identical copy → not listed for review (Task 4 e2e).

---

### Task 1: Text helpers (`lib/text.js`)

**Files:** Create `lib/text.js`, `tests/text.test.mjs`

**Interfaces — Produces:** `quotedPhrases(s: string) -> string[]` (contents of "…" and “…”, trimmed, non-empty, de-duplicated); `stripTags(s: string) -> string` (removes `<…>` tags, collapses whitespace).

- [ ] **Step 1:** tests `quotedPhrases finds straight and curly quotes` (`'rename "Ashen Cult" to “Ashen Choir”'` → `['Ashen Cult','Ashen Choir']`; `'no quotes'` → `[]`; `'"" and "a" "a"'` → `['a']`), `stripTags removes block tags` (`'<lore name="A" type="B">\n*x*  y\n</lore>'` → `'*x* y'`).
- [ ] **Step 2:** `npm test` → FAIL (module missing).
- [ ] **Step 3:** implement.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** commit "Add text helpers for quoted phrases and tag stripping".

### Task 2: Instructions box

**Files:** Modify `index.js` (state, `lbcRenderInstructions()`, `lbcTakeInstructions()`, calls in `doExpandEntries`, `doGenerateSingleEntry`, `doImproveEntry`, `doConvertEntries`, `doFillFields`; render in `renderSimple` (entries present), `renderOverview`, `renderEntries`), `style.css`, `tests/e2e/run.py`

**Interfaces — Produces:** `lbcTakeInstructions() -> string` (block + `\n\n`, or `''`; clears `lbcData.instructions` unless `lbcData.instructionsPinned`); DOM `#lbc-instr` textarea, `#lbc-instr-pin` checkbox.

- [ ] **Step 1:** e2e `instructions-once`: type "Make them all smugglers" in `#lbc-instr`, click Audit (instructions still present), Expand → request contains `USER INSTRUCTIONS` + text; box empty afterwards; second Expand request lacks it. `instructions-pinned`: pin, Improve then Expand → both requests contain it; box keeps text.
- [ ] **Step 2:** run both → FAIL.
- [ ] **Step 3:** implement; take once per action (Convert takes before its batch loop).
- [ ] **Step 4:** both PASS; `npm test` PASS.
- [ ] **Step 5:** commit "Add an Instructions box for one-click actions".

### Task 3: Add from a prompt

**Files:** Modify `index.js` (`PROMPTS.planAdditions`, `PROMPTS.writePlanned`, `doPlanAdditions(request, count) -> [{name, category, purpose}]`, `doWritePlanned(request, plan, onProgress) -> {added: Entry[], failed: number}`, `lbcShowAddPromptModal()`, button `.lbc-addprompt-btn` on Entries tab and Simple mode with entries), `style.css` (`#lbc-ap-modal` shares the `#lbc-cv-modal` rules), `tests/e2e/run.py`

**Interfaces — Consumes:** `lbcGen`, `parseJSON`, `parseBlocks`, `blocksToEntries`, `lbcRetag`, `getExistingEntriesBlock`, `gatherWorldParams`, `canonicalizeCategory`, `translateEntriesIfNeeded`.

- [ ] **Step 1:** e2e `add-from-prompt`: book with entry "Brine Compact"; open, type request, count blank, Plan → (plan reply lists 10 items incl. "Brine Compact") → checklist shows 9; untick one, rename one to "Gull Rock"; Write → replies: batch 1 = 8 blocks with refs 0–7 (one with a different name and `type="Location"` for a planned Faction), batch 2 = 1 block. Assert 9 entries added (by planned names, incl. "Gull Rock"; the retagged one has the planned category and `<lore … type="Faction">`), second write request contains batch-1 titles, plan request says "as many as the request needs". `add-from-prompt-count`: count 3 → plan request contains "exactly 3". `add-from-prompt-failed-batch`: 9 planned, batch 1 `__HTTP500__`, batch 2 OK → 1 added, status mentions 8 failed.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** implement. Plan uses DATA_GUIDE; writing uses `lbcLoreSystem()`; per batch try/catch; planned name/category override block via `lbcRetag`; drop plan items whose name (case-insensitive) matches an existing title or an earlier plan item.
- [ ] **Step 4:** PASS + `npm test`.
- [ ] **Step 5:** commit "Add from a prompt: plan, review, write in batches".

### Task 4: Book-wide LLM Edit

**Files:** Modify `index.js` (`PROMPTS.bookEditSelect`, `PROMPTS.bookEditApply`, `doBookEditSelect(instruction, scopeIdxs) -> number[]`, `doBookEditApply(instruction, idxs) -> {results: [{entry, before, after}], failed}`, `lbcShowBookEditModal()`, button `.lbc-bookedit-btn` on Entries tab), `style.css`, `tests/e2e/run.py`

**Interfaces — Consumes:** `quotedPhrases`, `stripTags` (Task 1); `lbcContextOf`, `lbcBlockFields`, `lbcApplyFields`.

- [ ] **Step 1:** e2e `book-edit`: 4 entries; entry 2 mentions "Ashen Cult" only after char 300; instruction `rename "Ashen Cult" to Ashen Choir`; select reply `{"refs":[0]}`; apply reply returns ref blocks for both selected entries, one identical to its source. Assert select request lacks entry 3's full text but has its title; apply request contains entries 0 and 2 only; review lists 1 entry (the changed one); Apply writes it; settings unchanged. `book-edit-scope`: Character filter active → select list contains only Characters.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** implement (select: DATA_GUIDE + digest `i | [cat] title | keys | stripTags(content).slice(0,150)`; union with quoted-phrase matches; apply: lore system, `<source ref>` blocks, changes as in `doLLMEditEntry`).
- [ ] **Step 4:** PASS + `npm test`.
- [ ] **Step 5:** commit "Edit whole book: select, edit in batches, review".

### Task 5: Docs and full run

**Files:** Modify `README.md`

- [ ] **Step 1:** README: Instructions box, Add from a prompt, Edit whole book; LLM Edit section matches behaviour; 1.17.0 history bullets.
- [ ] **Step 2:** `npm test` and `python3 tests/e2e/run.py all` → all PASS.
- [ ] **Step 3:** commit "Docs: prompted additions, instructions, whole-book edit"; push branch.
