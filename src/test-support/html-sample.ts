// Shared by the Node and Chrome sanitizer timings so both measure the same input.

/** A realistic pasted document of 100,000 characters: headings, prose, lists, tables and links. */
export function realistic100k(): string {
  const section = (i: number) => `<h3 id="s${i}">Section ${i}</h3><p class="lead">Release notes for <strong>component ${i}</strong> describe the change, the reason and <a href="https://example.test/notes/${i}">the full notes</a>.</p>`
    + `<ul><li>Sync is ${i % 7 + 1}&times; faster</li><li>Offline edits merge cleanly</li><li>Exports keep <em>links</em></li></ul>`
    + `<table><thead><tr><th scope="col">Step</th><th>Before</th><th>After</th></tr></thead><tbody><tr><td>Sync</td><td>${i}.1 s</td><td style="text-align: right; color: var(--kg-ink-muted)">${i}.0 s</td></tr></tbody></table>`;
  let out = "";
  for (let i = 0; out.length < 100000; i++) out += section(i);
  return out.slice(0, 100000);
}
