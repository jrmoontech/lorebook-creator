/* Small text helpers for prompts built from user instructions and entry text. */

/* Phrases the user put in "straight" or “curly” quotes, in order, without repeats. */
export function quotedPhrases(s) {
    const out = [];
    const re = /"([^"\n]*)"|“([^”\n]*)”/g;
    let m;
    while ((m = re.exec(String(s || ''))) !== null) {
        const p = (m[1] !== undefined ? m[1] : m[2]).trim();
        if (p && out.indexOf(p) === -1) out.push(p);
    }
    return out;
}

/* Text without <tags>, whitespace collapsed: for short previews of entries. */
export function stripTags(s) {
    return String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
