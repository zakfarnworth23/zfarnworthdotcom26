// Sets up a Storyblok space for this site: creates or updates the post type
// and design blocks, the list of categories, and the "projects" and "news" folders. Safe to run again after
// changing components.js; it never touches your posts.
//
//   STORYBLOK_SPACE_ID=... STORYBLOK_MANAGEMENT_TOKEN=... node storyblok/setup.js
import { components } from './components.js';

const { STORYBLOK_SPACE_ID: space, STORYBLOK_MANAGEMENT_TOKEN: token } = process.env;
const host = process.env.STORYBLOK_MANAGEMENT_URL || 'https://mapi.storyblok.com/v1';
if (!space || !token) throw new Error('Set STORYBLOK_SPACE_ID and STORYBLOK_MANAGEMENT_TOKEN');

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

// Only fills in the categories the first time; after that they are yours.
const { datasources } = await call('GET', 'datasources/');
if (!datasources.some(({ slug }) => slug === 'categories')) {
  const { datasource } = await call('POST', 'datasources/', {
    datasource: { name: 'Categories', slug: 'categories' },
  });
  for (const name of ['Technology', 'History', 'Personal']) {
    await call('POST', 'datasource_entries/', {
      datasource_entry: { name, value: name.toLowerCase(), datasource_id: datasource.id },
    });
  }
  console.log('Created the categories');
}

const existing = (await call('GET', 'components/')).components;
for (const component of components) {
  const match = existing.find(({ name }) => name === component.name);
  if (match) await call('PUT', `components/${match.id}`, { component });
  else await call('POST', 'components/', { component });
  console.log(`${match ? 'Updated' : 'Created'} ${component.display_name}`);
}

for (const [slug, name] of [['projects', 'Projects'], ['news', 'News']]) {
  const { stories } = await call('GET', `stories/?with_slug=${slug}`);
  if (stories.length) continue;
  await call('POST', 'stories/', { story: { name, slug, is_folder: true, default_root: 'post' } });
  console.log(`Created the ${name} folder`);
}

// The switch for featured posts on the home page. Starts switched off.
if (!(await call('GET', 'stories/?with_slug=home-hero')).stories.length) {
  await call('POST', 'stories/', {
    story: { name: 'Home hero', slug: 'home-hero', content: { component: 'home_hero', enabled: false, slides: [] } },
  });
  console.log('Created the Home hero page');
}

// Which posts show on the About page. Starts with none.
if (!(await call('GET', 'stories/?with_slug=about-page')).stories.length) {
  await call('POST', 'stories/', {
    story: { name: 'About page', slug: 'about-page', content: { component: 'about_page', posts: [], heading: '' } },
  });
  console.log('Created the About page settings');
}

// Arranges the News page. Until it is filled in, the page arranges itself.
if (!(await call('GET', 'stories/?with_slug=news-page')).stories.length) {
  await call('POST', 'stories/', {
    story: { name: 'News page', slug: 'news-page', content: { component: 'news_page', sections: [], pictures: [] } },
  });
  console.log('Created the News page settings');
}

// The welcome screen on the home page. Starts switched off.
if (!(await call('GET', 'stories/?with_slug=welcome-screen')).stories.length) {
  await call('POST', 'stories/', {
    story: {
      name: 'Welcome screen',
      slug: 'welcome-screen',
      content: { component: 'welcome_screen', enabled: false, heading: 'Welcome', text: 'to the digital home of Zak Farnworth', repeat: 'visit' },
    },
  });
  console.log('Created the Welcome screen');
}
