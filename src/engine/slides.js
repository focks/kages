// The slide tree remains the ordinary flat block graph. Shared by the pure engine
// and additive oracle so a renderer never accepts a structure agents cannot validate.
// See oracle/slides.feature.
export const SLIDE_LAYOUTS = ['title', 'section', 'content', 'two-column', 'media', 'quote', 'big-number'];

/** Findings are advisory only for visual fit; malformed presentation structure is
 * rejected. contractOf resolves roles rather than guessing at qualified refs. */
export function slideFindings(doc, contractOf) {
  const errors = [], warnings = [];
  const add = (at, code, msg, warning = false) => (warning ? warnings : errors).push({ at, code, msg });
  const blocks = doc.blocks || {}, role = id => contractOf(blocks[id]?.type)?.role || contractOf(blocks[id]?.type)?.name;
  if (doc.kind !== undefined && doc.kind !== 'page' && doc.kind !== 'slides') add('/kind', 'bad-kind', 'Document kind must be page or slides');
  for (const [name, def] of Object.entries(doc.compositions || {})) for (const [id, b] of Object.entries(def?.blocks || {})) {
    const c = contractOf(b?.type); if (c && ['slide', 'slides'].includes(c.role || c.name)) add('/compositions/' + name + '/blocks/' + id, 'slide-placement', 'Structural slide frames cannot be composition definitions');
  }
  const frames = Object.keys(blocks).filter(id => role(id) === 'slide');
  const roots = Object.keys(blocks).filter(id => role(id) === 'slides');
  if (doc.kind !== 'slides') {
    if (frames.length || roots.length) add('/kind', 'slides-kind', 'Slide frames require kind:slides and a slides root');
    return { errors, warnings };
  }
  if (role(doc.root) !== 'slides' || roots.length !== 1) add('/root', 'slides-root', 'A slides Kage needs exactly one slides root');
  if (doc.root === 'root') add('/root', 'slide-root-claim', 'Use slides as the root block id to keep its claim separate from the structural root claim', true);
  const ids = blocks[doc.root]?.slots?.children || [];
  if (ids.length < 1 || ids.length > 60) add('/blocks/' + doc.root, 'slide-count', 'A presentation has 1 to 60 slides');
  let total = 0;
  for (const id of [...new Set([...ids, ...frames])]) {
    const b = blocks[id], at = '/blocks/' + id;
    if (role(id) !== 'slide') { add(at, 'slide-frame', 'Every presentation child must be a slide frame'); continue; }
    if (!ids.includes(id)) add(at, 'slide-placement', 'Slide frames belong directly in the presentation children slot');
    const p = b.props || {}, layout = p.layout || 'content';
    if (typeof p.title !== 'string' || !p.title.trim() || p.title.length > 160) add(at + '/props/title', 'slide-title', 'Slide titles have 1 to 160 characters');
    if (p.notes !== undefined && (typeof p.notes !== 'string' || p.notes.length > 8000)) add(at + '/props/notes', 'slide-notes', 'Speaker notes are plain text up to 8000 characters');
    if (!SLIDE_LAYOUTS.includes(layout)) add(at + '/props/layout', 'slide-layout', 'Choose an installed slide layout');
    const primary = b.slots?.children || [], secondary = b.slots?.secondary || [];
    if (layout !== 'title' && layout !== 'section' && !primary.length) add(at, 'slide-empty', 'This layout needs primary content');
    if (layout === 'two-column' ? !secondary.length : secondary.length > 0) add(at, 'slide-slot', layout === 'two-column' ? 'Two-column needs both content slots' : 'Only two-column accepts secondary content');
    const seen = new Set();
    function walk(child, depth = 0) {
      if (seen.has(child) || depth > 64 || !blocks[child]) return;
      seen.add(child);
      for (const children of Object.values(blocks[child].slots || {})) for (const c of children) walk(c, depth + 1);
    }
    [...primary, ...secondary].forEach(child => walk(child)); total += seen.size;
    if (seen.size > 40) add(at, 'slide-block-limit', 'Split this slide: at most 40 rendered content blocks');
    const content = [...seen].map(child => blocks[child]);
    const chars = content.reduce((n, child) => n + JSON.stringify(Object.fromEntries(Object.entries(child.props || {}).filter(([key]) => key !== 'src' && key !== 'href'))).length, 0);
    if (p.title?.length > 90 || chars > 2400 || content.some(child => (child.props?.rows?.length || 0) > 10)) add(at, 'slide-overflow', 'Content may not fit the fixed stage; shorten it or split the slide, then render to check', true);
    if (layout === 'quote' && !content.some(c => Array.isArray(c.props?.nodes) && c.props.nodes.some(n => n && typeof n.attribution === 'string' && n.attribution.trim()) || typeof c.props?.text === 'string' && /(?:^|\n)\s*(?:>\s*)?[—–-]\s+\S/.test(c.props.text))) add(at, 'slide-attribution', 'Add visible attribution to this quotation', true);
    const roles = [...seen].map(role);
    if (layout === 'media' && !roles.includes('image') || layout === 'big-number' && !roles.includes('stat') || layout === 'quote' && !content.some(c => c.type?.includes('rich-text') && JSON.stringify(c.props).includes('quote') || c.type?.includes('markdown') && typeof c.props?.text === 'string' && /^\s*>/m.test(c.props.text))) add(at, 'slide-layout-content', 'Use content matching this slide layout, or choose content layout', true);
  }
  for (const id of [doc.root, ...frames]) {
    const b = blocks[id]; if (!b) continue;
    if (b.bind || b.repeat || b.visible !== undefined || b.watch) add('/blocks/' + id, 'slide-static', 'Presentation frames have literal metadata and static placement; bind normal content blocks instead');
  }
  if (total > 2400) add('/blocks', 'slides-block-limit', 'A presentation supports at most 2400 rendered content blocks');
  return { errors, warnings };
}
