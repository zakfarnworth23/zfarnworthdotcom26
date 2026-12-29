// What you can fill in for a post and for each design block in the Storyblok
// editor. Sent to Storyblok by setup.js. How each one looks is in
// src/components/Blocks.jsx; keep the two in step.
const fields = (schema) =>
  Object.fromEntries(Object.entries(schema).map(([name, field], pos) => [name, { pos, ...field }]));

const image = { type: 'asset', filetypes: ['images'] };
const block = (name, display_name, schema) => ({
  name, display_name, is_root: false, is_nestable: true, schema: fields(schema),
});

// Every design block can change the gap between it and the block before it.
const space = {
  type: 'option',
  display_name: 'Space above',
  default_value: 'standard',
  exclude_empty_option: true,
  options: [
    { name: 'None', value: 'none' },
    { name: 'Small', value: 'small' },
    { name: 'Standard', value: 'standard' },
    { name: 'Large', value: 'large' },
  ],
};

const postBlocks = [
  block('headline', 'Headline', { text: { type: 'text', required: true } }),
  block('text', 'Text', {
    content: { type: 'richtext' },
    size: {
      type: 'option',
      display_name: 'Text size',
      description: 'Standard suits most writing. Every size adjusts itself for phones.',
      default_value: 'standard',
      exclude_empty_option: true,
      options: [
        { name: 'Small', value: 'small' },
        { name: 'Standard', value: 'standard' },
        { name: 'Large', value: 'large' },
      ],
    },
  }),
  block('code', 'Code', {
    code: { type: 'textarea', required: true, description: 'Paste it exactly as it is. Never include passwords, keys or tokens' },
    language: {
      type: 'option',
      description: 'Sets the colouring',
      options: [
        { name: 'PowerShell', value: 'powershell' },
        { name: 'Bash', value: 'bash' },
        { name: 'TypeScript', value: 'typescript' },
        { name: 'JavaScript', value: 'javascript' },
        { name: 'C#', value: 'csharp' },
        { name: 'Python', value: 'python' },
        { name: 'JSON', value: 'json' },
        { name: 'YAML', value: 'yaml' },
        { name: 'HTML or XML', value: 'html' },
        { name: 'CSS', value: 'css' },
        { name: 'SQL', value: 'sql' },
      ],
    },
    title: { type: 'text', display_name: 'File name', description: 'Optional, such as Set-Signature.ps1. Shows above the code' },
    caption: { type: 'text', description: 'Optional. Shows below the code' },
    numbers: { type: 'boolean', display_name: 'Show line numbers' },
  }),
  block('quote', 'Quote', { text: { type: 'textarea', required: true }, by: { type: 'text', display_name: 'Who said it' } }),
  block('image', 'Image', {
    image: { ...image, required: true },
    caption: { type: 'text' },
    wide: { type: 'boolean', display_name: 'Full width' },
  }),
  // Has nothing to fill in: it marks where the post's cover picture goes.
  block('cover', 'Cover image', {}),
  block('gallery', 'Photo gallery', { images: { type: 'multiasset', filetypes: ['images'] } }),
  block('video', 'Video', {
    url: { type: 'text', required: true, display_name: 'Video link', description: 'YouTube, Vimeo, or a link to an .mp4 file' },
    caption: { type: 'text' },
  }),
  block('media', 'Media server', {
    slug: { type: 'text', required: true, description: 'The last part of the address on downloads.farnworth.org.uk. You can also paste the whole address or embed code' },
    title: { type: 'text', required: true, description: 'Says what it is, for people using a screen reader. Not shown on the page' },
    caption: { type: 'text', description: 'Optional. Shows underneath' },
    wide: { type: 'boolean', display_name: 'Full width' },
  }),
  block('linkedin', 'LinkedIn post', {
    link: {
      type: 'text',
      display_name: 'LinkedIn address',
      description: 'Leave empty to show the post from the Link box at the top',
    },
  }),
  block('split', 'Image and text', {
    image,
    heading: { type: 'text' },
    text: { type: 'richtext' },
    flip: { type: 'boolean', display_name: 'Put the image on the right' },
  }),
  block('specs', 'Tech used', {
    title: { type: 'text', description: 'Shows "Built with" if left empty' },
    items: { type: 'textarea', description: 'One per line' },
  }),
  block('buttons', 'Buttons', {
    items: { type: 'bloks', restrict_components: true, component_whitelist: ['button'] },
  }),
].map((item) => ({ ...item, schema: { ...item.schema, space: { pos: 20, ...space } } }));

const button = block('button', 'Button', {
  label: { type: 'text', required: true },
  link: { type: 'multilink', allow_target_blank: false, email_link_type: true },
  quiet: { type: 'boolean', display_name: 'Show as a plain link' },
});

const post = {
  name: 'post',
  display_name: 'Post',
  is_root: true,
  is_nestable: false,
  schema: fields({
    title: { type: 'text', description: 'Left empty, the name of this post is used. A post that is only a link uses that page\'s headline' },
    type: {
      type: 'option',
      required: true,
      default_value: 'project',
      options: [
        { name: 'Project', value: 'project' },
        { name: 'News', value: 'news' },
        { name: 'Announcement', value: 'announcement' },
        { name: 'Article', value: 'article' },
      ],
    },
    category: {
      type: 'option',
      source: 'internal',
      datasource_slug: 'categories',
      description: 'What the post is about. Add or rename categories under Datasources',
    },
    link: {
      type: 'text',
      display_name: 'Link',
      description: 'Optional. Paste a LinkedIn post or any web page to share it as a card',
    },
    date: { type: 'datetime', disable_time: true },
    go_live: {
      type: 'datetime',
      display_name: 'Go live at',
      description: 'Optional. Press Publish as usual and the site keeps the post hidden until this time',
    },
    expires: {
      type: 'datetime',
      display_name: 'Expires at',
      description: 'Optional. Press Publish as usual and the site hides the post from this time. It stays here in Storyblok. Clear the box and publish to bring it back',
    },
    summary: { type: 'textarea', description: 'One or two sentences, shown under the title and in lists' },
    card_pictures: {
      type: 'section',
      display_name: 'Card pictures',
      keys: ['card_image', 'card_image_phone'],
    },
    card_image: {
      ...image,
      display_name: 'Card image',
      description:
        "Best size: 2000 x 1000 pixels, with no words on it, as the headline goes over the bottom third. Used on cards and the home slideshow. Left empty, the post's cover image is used",
    },
    card_image_phone: {
      ...image,
      display_name: 'Card image for phones',
      description: 'Best size: 1200 x 1200 pixels (square). Used on cards on phones, and on square cards elsewhere',
    },
    post_pictures: {
      type: 'section',
      display_name: 'Pictures in the post',
      keys: ['cover', 'cover_phone', 'cover_on_cards_only'],
    },
    cover: {
      ...image,
      display_name: 'Cover image',
      description:
        'Exact size: 2400 x 960 pixels; anything taller is trimmed top and bottom. Keep words in the middle 80%, as iPads trim the sides. The banner in the post, and the picture for shared links. To put it lower down, add a Cover image block',
    },
    cover_phone: {
      ...image,
      display_name: 'Cover image for phones',
      description: 'Best size: 1200 x 1200 pixels (square). The banner in the post on phones',
    },
    cover_on_cards_only: {
      type: 'boolean',
      display_name: 'Hide the cover in the post',
      description: 'For a post with no banner. Cards and shared links can still use the cover image',
    },
    body: {
      type: 'bloks',
      display_name: 'Design blocks',
      restrict_components: true,
      component_whitelist: postBlocks.map(({ name }) => name),
    },
  }),
};

const heroSlide = block('hero_slide', 'Slide', {
  post: {
    type: 'option',
    source: 'internal_stories',
    filter_content_type: ['post'],
    required: true,
    description: 'The post to feature. It must be published to show',
  },
  headline: { type: 'text', description: "Optional. Left empty, the post's own title is used" },
  show_summary: {
    type: 'boolean',
    display_name: 'Show summary',
    description: "Adds up to two lines of the post's summary, about 130 characters, under the headline",
  },
  image: {
    ...image,
    display_name: 'Picture',
    description:
      "Optional. Best size: 2400 x 1400 pixels, with no words on it. Left empty, the post's cover image is used",
  },
  image_phone: {
    ...image,
    display_name: 'Picture for phones',
    description: 'Optional. Best size: 1200 x 2000 pixels (tall)',
  },
});

const homeHero = {
  name: 'home_hero',
  display_name: 'Home hero',
  is_root: true,
  is_nestable: false,
  schema: fields({
    enabled: {
      type: 'boolean',
      display_name: 'Show featured posts',
      description: 'On: a full-screen slideshow of the slides below. Off: your name, as before. Press Publish after changing it',
    },
    slides: {
      type: 'bloks',
      display_name: 'Slides',
      restrict_components: true,
      component_whitelist: ['hero_slide'],
      maximum: 6,
      description: 'Drag to reorder. Three or four work best',
    },
  }),
};

const aboutPage = {
  name: 'about_page',
  display_name: 'About page',
  is_root: true,
  is_nestable: false,
  schema: fields({
    posts: {
      type: 'options',
      source: 'internal_stories',
      filter_content_type: ['post'],
      max_options: 4,
      display_name: 'Posts to show',
      description: "Up to four, in the order you pick them, shown just above Let's talk. Only published posts appear to visitors. Choose none to hide this part",
    },
    heading: { type: 'text', description: 'Optional. Left empty, it says "Worth a read."' },
  }),
};

const websiteUpdates = {
  name: 'website_updates',
  display_name: 'Website updates',
  is_root: true,
  is_nestable: false,
  schema: fields({
    action: {
      type: 'option',
      display_name: 'What to do',
      description: 'For changes to the website itself. Posts have their own times. Choose, then press Publish',
      default_value: 'none',
      exclude_empty_option: true,
      options: [
        { name: 'Nothing planned', value: 'none' },
        { name: "Launch what's on preview", value: 'launch' },
        { name: 'Go back to an earlier version', value: 'back' },
      ],
    },
    version: {
      type: 'option',
      display_name: 'Version to go back to',
      description: 'Only used for going back. Left empty, it is the one before the version that is live now',
      source: 'external',
      external_datasource: 'https://stage.farnworth.org.uk/api/versions',
    },
    when: {
      type: 'datetime',
      display_name: 'When',
      description: 'Left empty, it happens at the next check, within about half an hour',
    },
    name: {
      type: 'text',
      display_name: 'Name for this version',
      description: 'Optional. Used when launching, such as "New footer", so you can find it in the list later. Anyone can see it on GitHub',
      max_length: 60,
    },
    notes: { type: 'textarea', description: 'Optional. For you only' },
  }),
};

const waitingPage = {
  name: 'waiting_page',
  display_name: 'Waiting page',
  is_root: true,
  is_nestable: false,
  schema: fields({
    enabled: {
      type: 'boolean',
      display_name: 'Show the waiting page',
      description: 'On: visitors see this instead of the pages chosen below. Press Publish after changing it',
    },
    pages: {
      type: 'options',
      display_name: 'Pages to cover',
      description: 'The Cookies page always stays open',
      options: [
        { name: 'The whole website', value: 'all' },
        { name: 'Home', value: 'home' },
        { name: 'About', value: 'about' },
        { name: 'Projects and News, with every post', value: 'projects' },
      ],
    },
    posts: {
      type: 'options',
      source: 'internal_stories',
      filter_content_type: ['post'],
      display_name: 'Posts to cover',
      description: 'Optional. To cover only certain posts',
    },
    opens: {
      type: 'datetime',
      display_name: 'Opens at',
      description: 'Counts down to this time, then the page opens by itself. Left empty, there is no countdown and it stays until switched off',
    },
    heading: { type: 'text', description: 'Left empty, it says "Something new is on its way."' },
    message: { type: 'textarea', description: 'Optional. A sentence or two' },
    image: { ...image, display_name: 'Picture', description: 'Optional. Fills the background. Best size: 2400 x 1400 pixels' },
  }),
};

export const components = [button, ...postBlocks, post, heroSlide, homeHero, aboutPage, waitingPage, websiteUpdates];
