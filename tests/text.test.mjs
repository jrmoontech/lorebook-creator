import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quotedPhrases, stripTags } from '../lib/text.js';

test('quotedPhrases finds straight and curly quotes', () => {
    assert.deepEqual(quotedPhrases('rename "Ashen Cult" to “Ashen Choir”'), ['Ashen Cult', 'Ashen Choir']);
    assert.deepEqual(quotedPhrases('no quotes'), []);
    assert.deepEqual(quotedPhrases('"" and "a" "a"'), ['a']);
});

test('stripTags removes block tags', () => {
    assert.equal(stripTags('<lore name="A" type="B">\n*x*  y\n</lore>'), '*x* y');
});
