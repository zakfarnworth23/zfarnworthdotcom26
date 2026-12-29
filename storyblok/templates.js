// Adds ready-made drafts to the Templates folder, to duplicate when writing a
// new post, then move to News or Projects. Skips any that already exist. They stay unpublished, so
// they never show on the site.
//
//   STORYBLOK_SPACE_ID=... STORYBLOK_MANAGEMENT_TOKEN=... node storyblok/templates.js
import { randomUUID } from 'node:crypto';

const { STORYBLOK_SPACE_ID: space, STORYBLOK_MANAGEMENT_TOKEN: token } = process.env;
const host = process.env.STORYBLOK_MANAGEMENT_URL || 'https://mapi.storyblok.com/v1';
if (!space || !token) throw new Error('Set STORYBLOK_SPACE_ID and STORYBLOK_MANAGEMENT_TOKEN');

const block = (component, fields) => ({ _uid: randomUUID(), component, ...fields });
const text = (...paragraphs) =>
  block('text', {
    size: 'standard',
    content: {
      type: 'doc',
      content: paragraphs.map((words) => ({
        type: 'paragraph',
        content: [{ type: 'text', text: words }],
      })),
    },
  });
const headline = (words) => block('headline', { text: words });
const picture = (wide = false) => block('image', { caption: '', wide });

const opening = 'Start with the most important thing: what is happening, and when.';
const summary = 'One or two sentences that sum up the story. This shows in bold under the title.';

const templates = [
  {
    folder: 'templates',
    name: 'TEMPLATE: Announcement, text only',
    slug: 'template-announcement',
    content: {
      type: 'announcement',
      summary,
      body: [
        text(opening, 'Add the details people need, in short paragraphs of two or three sentences.'),
        text('Finish with what happens next, or how to get in touch.'),
      ],
    },
  },
  {
    folder: 'templates',
    name: 'TEMPLATE: Announcement with pictures',
    slug: 'template-announcement-pictures',
    content: {
      type: 'announcement',
      summary,
      body: [
        text(opening),
        picture(),
        text('Say more about the story here. Each picture gives the page a break between paragraphs.'),
        block('quote', { text: 'The one line you most want people to remember.', by: 'Who said it' }),
        picture(),
        text('Finish with what happens next, or how to get in touch.'),
      ],
    },
  },
  {
    folder: 'templates',
    name: 'TEMPLATE: LinkedIn post',
    slug: 'template-linkedin',
    content: {
      type: 'news',
      summary: '',
      body: [
        text('Paste the LinkedIn address into the Link box. Introduce the post here, or delete this block.'),
        block('linkedin', { link: '' }),
        text('Add anything you want to say after it here, or delete this block.'),
      ],
    },
  },
  {
    folder: 'templates',
    name: 'TEMPLATE: Project',
    slug: 'template-project',
    content: {
      type: 'project',
      summary: 'What the project is and who it helped, in one or two sentences.',
      body: [
        text('Set the scene in a sentence or two. This sits above the cover image.'),
        block('cover', {}),
        headline('The challenge'),
        text('What was the problem, and why did it need solving?'),
        picture(),
        headline('What I did'),
        text('Explain your approach and the main steps.'),
        block('specs', { title: 'Built with', items: 'First tool\nSecond tool\nThird tool' }),
        headline('The result'),
        text('What changed? Use numbers if you have them.'),
        picture(true),
      ],
    },
  },
];

async function call(method, path, body) {
  const response = await fetch(`${host}/spaces/${space}/${path}`, {
    method,
    headers: { Authorization: token, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
  // The free plan allows a few requests a second.
  await new Promise((resolve) => setTimeout(resolve, 400));
  return response.json();
}

for (const { folder, name, slug, content } of templates) {
  const { stories: found } = await call('GET', `stories/?with_slug=${folder}/${slug}`);
  if (found.length) continue;
  let [parent] = (await call('GET', `stories/?with_slug=${folder}`)).stories;
  if (!parent && folder === 'templates') {
    const created = await call('POST', 'stories/', {
      story: { name: 'Templates', slug: folder, is_folder: true, default_root: 'post' },
    });
    parent = created.story;
  }
  if (!parent) throw new Error(`There is no ${folder} folder; run setup.js first`);
  await call('POST', 'stories/', {
    story: {
      name,
      slug,
      parent_id: parent.id,
      content: { _uid: randomUUID(), component: 'post', title: '', link: '', date: '', ...content },
    },
  });
  console.log(`Added ${name}`);
}
