import assert from 'node:assert/strict';
import { test } from 'node:test';
import { define, type SetupContext } from './define.ts';
import { page } from './testing/dom.ts';

/** Define `tag`, show `html` and return the context that the setup of the first `tag` gets. */
async function contextOf(tag: string, html: string): Promise<SetupContext> {
  const contexts: SetupContext[] = [];
  define(tag, (context) => {
    contexts.push(context);
  });
  page(html);
  await Promise.resolve();
  assert.ok(contexts[0]);
  return contexts[0];
}

test('get finds the only match in the component, not a match outside it', async () => {
  const { get } = await contextOf(
    'week-list',
    '<div><b class="total">1</b><week-list><p><b class="total">7</b></p></week-list></div>',
  );
  assert.equal(get('.total').textContent, '7');
});

test('get throws an error that names the component and the selector when nothing matches', async () => {
  const { get } = await contextOf('empty-list', '<empty-list data-key="a"></empty-list>');
  assert.throws(() => get('.total'), {
    message: '<empty-list data-key="a"></empty-list> has no ".total"',
  });
});

test('get and query throw an error that gives the number of matches when there are two', async () => {
  const { get, query } = await contextOf(
    'tile-list',
    '<tile-list><small>days</small><small>weeks</small></tile-list>',
  );
  const error = { message: '<tile-list></tile-list> has 2 elements for "small", not one' };
  assert.throws(() => get('small'), error);
  assert.throws(() => query('small'), error);
});

test('query finds the only match, or gives null', async () => {
  const { query } = await contextOf('note-card', '<note-card><i class="hint">Tip</i></note-card>');
  assert.equal(query('.hint')?.textContent, 'Tip');
  assert.equal(query('.total'), null);
});

test('queryAll gives an array of all matches, in document order', async () => {
  const { queryAll } = await contextOf(
    'word-list',
    '<word-list><i>first</i><b><i>second</i></b></word-list>',
  );
  assert.deepEqual(
    queryAll('i').map((element) => element.textContent),
    ['first', 'second'],
  );
  assert.deepEqual(queryAll('.total'), []);
});
