# Prompted additions, per-action instructions, book-wide LLM Edit — design

Date: 2026-12-19 · Branch: `feature/authoring-standards` (on top of 1.17.0, unreleased; stays 1.17.0)

## Intent

Let the user steer work on an existing lorebook in their own words instead of accepting what one-click actions choose: a short instruction for any one-click action, a full request that adds as many entries as it needs (or a stated number), and one edit instruction applied across the whole book.

## Goals

1. **Instructions box** for Expand, per-category add, Improve, Convert and Fill fields.
2. **Add from a prompt**: free-text request plus optional count → reviewed plan → entries written in batches.
3. **Book-wide LLM Edit**: one instruction → affected entries found → edited in batches → one reviewed list.

## Non-goals / anti-goals

- No change to the entry standard, style guide, settings derivation or isolation.
- Nothing is applied without review, except where the action already applies directly today (Expand, per-category add, Improve).
- Instructions never override the format rules in the system message.
- A forgotten instruction must not silently steer later actions.

## Approaches (chosen with the user)

- Add from a prompt: **plan first (chosen)** vs straight through. Plan first catches duplicates and misreadings before full entries are paid for, and makes "as many as necessary" possible across several calls.
- Book-wide edit: model picks affected entries from a compact list, then edits only those (chosen) vs sending every entry in full (exceeds most contexts).

## Design

### Instructions box
- One shared text box (`lbcData.instructions`) with a 📌 pin (`lbcData.instructionsPinned`), rendered on the Entries tab, the Overview tab and in Simple mode when entries exist.
- The next Expand, per-category add, Improve (list ✨ or editor), Convert or Fill fields appends it to its prompt as `USER INSTRUCTIONS (follow these; the format rules still apply):` and then clears it, unless pinned. One action uses it once, across all of its batches.

### Add from a prompt
- Button **Add from a prompt** on the Entries tab (and Simple mode with entries). Opens a window with a request box and a count field (blank = as many as the request needs; a number = exactly that many).
- **Plan call** (DATA_GUIDE, JSON): request, count rule, world fields, existing-entry list → `{"entries":[{"name","category","purpose"}]}`. At most 60 per plan. Planned names that already exist as entry titles are dropped.
- **Review**: checklist with editable name and category and the purpose line. "Write N entries".
- **Write** in batches of 8 (lore system): request, this batch's planned items as `<plan ref="N" name category>purpose</plan>`, the names of the whole plan (so entries can link), titles written so far in this run, existing-entry list. Blocks are matched by `ref`; the planned name and category win (content retagged). New entries go through `blocksToEntries` like Expand. A failed batch is counted and the rest continue. Status: "N entries added (M failed)".

### Book-wide LLM Edit
- Button **Edit whole book** on the Entries tab. Scope = current category filter (all entries with no filter).
- **Select**: entries containing any phrase quoted in the instruction ("…" or “…”) are included automatically; the model (DATA_GUIDE) picks further entries from a compact list (index, category, title, keys, tag-free 150-char snippet) → `{"refs":[…]}`.
- **Edit** in batches of 6 (lore system): instruction + `<source ref>` blocks; changed entries come back as blocks with `ref`; unchanged ones may be omitted. Changes computed as single-entry LLM Edit (title, keys, secondary, content).
- **Review**: one list, a checkbox per changed entry with before/after (title and key lines shown when they change). Apply writes the ticked ones.

### Docs
README: Instructions box, Add from a prompt, Edit whole book; correct the LLM Edit section; extend the 1.17.0 history.

## Testing
Unit: `quotedPhrases`, `stripTags` (lib/text.js). E2E: instructions applied once / kept when pinned; plan → untick/rename → two batches with cross-batch names; count → "exactly N" in the plan request; book-wide edit selects quoted-phrase and model-picked entries and reviews before applying.

## Left to the builder
Prompt wording, UI copy and placement within existing styles.
