// Stand-ins shown on preview sites until STORYBLOK_TOKEN is set. They use the
// same shape as real Storyblok posts and are never built into the live site.
const art = (from, to) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="1600" height="900" fill="url(#g)"/><text x="800" y="475" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="72" font-weight="600" fill="#fff" text-anchor="middle">Sample image</text></svg>`
  );
const image = (from, to) => ({ filename: art(from, to), alt: 'Sample image' });
const text = (value, marks) => ({ type: 'text', text: value, ...(marks && { marks }) });
const p = (...content) => ({ type: 'paragraph', content });
const rich = (...content) => ({ type: 'doc', content });

let uid = 0;
const block = (component, fields) => ({ _uid: `sample-${uid++}`, component, ...fields });
const post = (slug, content) => ({ name: content.title, slug, content: { component: 'post', ...content } });

const placeholder =
  'This is sample text, here to show how a paragraph looks. Your own words will replace it once Storyblok is connected.';

export const samplePosts = [
  post('sample-project-one', {
    title: 'Sample project with every block',
    type: 'project',
    date: '2026-12-20',
    summary: 'A stand-in post that uses each design block once, so you can see what is available.',
    cover: image('#0a4bd6', '#7b2ff7'),
    body: [
      block('text', { content: rich(p(text(placeholder)), p(text('Text can be '), text('bold', [{ type: 'bold' }]), text(', '), text('italic', [{ type: 'italic' }]), text(' or a '), text('link', [{ type: 'link', attrs: { href: '/about' } }]), text('.'))) }),
      block('headline', { text: 'A headline block.' }),
      block('image', { image: image('#e8590c', '#c2255c'), caption: 'A full-width image with a caption', wide: true }),
      block('split', { heading: 'Image and text, side by side.', text: rich(p(text(placeholder))), image: image('#087f5b', '#1098ad') }),
      block('split', { heading: 'And the other way round.', text: rich(p(text(placeholder))), image: image('#5f3dc4', '#e64980'), flip: true }),
      block('quote', { text: 'A quote block, for something worth pulling out.', by: 'Sample name' }),
      block('gallery', { images: [image('#1864ab', '#22b8cf'), image('#862e9c', '#f06595'), image('#2b8a3e', '#94d82d')] }),
      block('specs', { title: 'Built with', items: 'Sample tool one\nSample tool two\nSample tool three\nSample tool four' }),
      block('text', { content: rich({ type: 'heading', attrs: { level: 3 }, content: [text('A smaller heading')] }, { type: 'bullet_list', content: ['First point', 'Second point'].map((item) => ({ type: 'list_item', content: [p(text(item))] })) }, { type: 'code_block', content: [text('Get-Process | Sort-Object CPU')] }) }),
      block('buttons', { items: [block('button', { label: 'Main button', link: { linktype: 'url', url: '/projects' } }), block('button', { label: 'Second link', link: { linktype: 'url', url: '/about' }, quiet: true })] }),
    ],
  }),
  post('sample-project-two', {
    title: 'Second sample project',
    type: 'project',
    date: '2026-11-30',
    summary: 'Shows how earlier projects sit side by side.',
    cover: image('#087f5b', '#1098ad'),
    body: [block('text', { content: rich(p(text(placeholder))) })],
  }),
  post('sample-project-three', {
    title: 'Sample project without an image',
    type: 'project',
    date: '2026-11-02',
    summary: 'Posts look right without a cover image too.',
    body: [block('text', { content: rich(p(text(placeholder))) })],
  }),
  post('sample-announcement', {
    title: 'Sample announcement',
    type: 'announcement',
    date: '2026-12-22',
    summary: 'Announcements and news appear in this dated list.',
    body: [block('text', { content: rich(p(text(placeholder))) })],
  }),
  post('sample-news', {
    title: 'Sample news post',
    type: 'news',
    date: '2026-12-01',
    summary: 'A short update.',
    body: [block('text', { content: rich(p(text(placeholder))) })],
  }),
];
