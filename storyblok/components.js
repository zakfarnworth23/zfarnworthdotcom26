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

// Videos can be held back until a set time.
const unlocks = {
  type: 'datetime',
  display_name: 'Unlocks at',
  description: 'Optional. Shows a countdown until then, and the video appears by itself',
};

// The names match src/colours.js. Choosing "My own colour" shows a box for its code.
const colours = [
  ['Navy', 'navy'], ['Blue', 'blue'], ['Sky blue', 'sky'], ['Teal', 'teal'], ['Green', 'green'], ['Burgundy', 'burgundy'], ['Red', 'red'],
  ['Purple', 'purple'], ['Orange', 'orange'], ['Gold', 'gold'], ['Black', 'black'], ['Light grey', 'grey'], ['White', 'white'], ['My own colour', 'own'],
].map(([name, value]) => ({ name, value }));
const hiddenUnless = (field, value) => ({
  conditional_settings: [
    {
      modifications: [{ display: 'hide' }],
      rule_match: 'all',
      rule_conditions: [{ validated_object: { type: 'field', field_key: field, field_attr: 'value' }, validation: 'not_equals', value }],
    },
  ],
});
const ownColour = (field) => ({
  type: 'text',
  display_name: 'Colour code',
  description: 'Such as #0a3d8f. Search for "colour picker" on Google to find one. The words turn black or white by themselves to stay readable',
  ...hiddenUnless(field, 'own'),
});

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
  block('quote', 'Quote', {
    text: { type: 'textarea', required: true },
    by: { type: 'text', display_name: 'Who said it' },
    look: { type: 'option', description: 'Left empty, it is the usual one', options: [{ name: 'Big, on a panel', value: 'big' }] },
    colour: { type: 'option', display_name: 'Colour of the panel', description: 'Light grey if left empty', options: colours, ...hiddenUnless('look', 'big') },
    own_colour: ownColour('colour'),
  }),
  block('image', 'Image', {
    image,
    caption: { type: 'text' },
    wide: { type: 'boolean', display_name: 'Full width' },
  }),
  // Has nothing to fill in: it marks where the post's cover picture goes.
  block('cover', 'Cover image', {}),
  block('gallery', 'Photo gallery', { images: { type: 'multiasset', filetypes: ['images'] } }),
  block('video', 'Video', {
    url: { type: 'text', required: true, display_name: 'Video link', description: 'YouTube, Vimeo, or a link to an .mp4 file' },
    unlocks,
    caption: { type: 'text' },
  }),
  block('media', 'Media server', {
    slug: { type: 'text', required: true, description: 'The last part of the address on downloads.farnworth.org.uk. You can also paste the whole address or embed code' },
    title: { type: 'text', required: true, description: 'Says what it is, for people using a screen reader. Not shown on the page' },
    unlocks,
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
  block('in_short', 'In short', {
    points: { type: 'textarea', display_name: 'Main points', description: 'One per line. Two or three short sentences work best, as they show big' },
    label: { type: 'text', display_name: 'Small heading', description: 'Shows "In short" if left empty' },
    note: { type: 'text', description: 'Optional. Under the small heading, such as "The one minute version"' },
  }),
  block('compare', 'Before and after', {
    heading: { type: 'text', description: 'Optional, such as "The home page."' },
    text: { type: 'textarea', description: 'Optional. A sentence or two under the heading' },
    before: { ...image, display_name: 'Before', description: 'Shows on the left. Use two pictures of the same size. Phones trim the sides, so keep what matters in the middle' },
    after: { ...image, display_name: 'After' },
    before_label: { type: 'text', display_name: 'Name of the first', description: 'Shows "Before" if left empty' },
    after_label: { type: 'text', display_name: 'Name of the second', description: 'Shows "After" if left empty' },
    caption: { type: 'text', description: 'Optional. Shows underneath' },
  }),
  block('steps', 'Steps', {
    heading: { type: 'text', description: 'Optional, such as "How we built it."' },
    items: { type: 'bloks', display_name: 'Steps', restrict_components: true, component_whitelist: ['step'], description: 'Drag to reorder. They number themselves' },
  }),
  block('numbers', 'Numbers', {
    heading: { type: 'text', description: 'Optional, such as "Ten days of work."' },
    items: { type: 'bloks', display_name: 'Numbers', restrict_components: true, component_whitelist: ['number'], description: 'The first one shows enormous, and the others in a row below. Four or five in all look best. Drag to reorder' },
    colour: { type: 'option', display_name: 'Colour of the panel', default_value: 'navy', exclude_empty_option: true, options: colours },
    own_colour: ownColour('colour'),
    animation: {
      type: 'option',
      description: 'Plays once, when people scroll to it. It also plays here when you change it',
      default_value: 'count',
      exclude_empty_option: true,
      options: [
        { name: 'Count up', value: 'count' },
        { name: 'Roll like a counter', value: 'roll' },
        { name: 'Rise into place', value: 'rise' },
        { name: 'Come into focus', value: 'focus' },
        { name: 'None', value: 'none' },
      ],
    },
  }),
  block('next_time', 'Next time', {
    look: {
      type: 'option',
      default_value: 'side',
      exclude_empty_option: true,
      options: [{ name: 'Side by side: the question, then the parts', value: 'side' }, { name: 'One panel, with the parts underneath', value: 'panel' }, { name: 'No panel: just the question, very big', value: 'plain' }],
    },
    question: { type: 'textarea', description: 'Shows big. The question your next part answers, such as "Whose website is it, really?" Left empty, it is the name of the next part' },
    title: { type: 'text', display_name: 'Name of the next part', description: 'Optional. Used until the next part of the series is out, and then its own title takes over' },
    when: { type: 'text', display_name: 'When it is out', description: 'Optional, such as "Out in January". Goes by itself once the next part is out' },
    label: { type: 'text', display_name: 'Small heading', description: 'Shows "Next up, part 2" if left empty' },
    colour: { type: 'option', display_name: 'Colour of the panel', default_value: 'navy', exclude_empty_option: true, options: colours },
    own_colour: ownColour('colour'),
  }),
  block('questions', 'Questions', {
    heading: { type: 'text', description: 'Shows "Good question." if left empty' },
    text: { type: 'text', description: 'Optional. A line under the heading' },
    items: { type: 'bloks', display_name: 'Questions', restrict_components: true, component_whitelist: ['question'], description: 'The first one starts open' },
  }),
  block('photo_card', 'Photo card', {
    image: { ...image, display_name: 'Photo', description: 'Best size: 1200 x 900 pixels' },
    heading: { type: 'text', description: 'Short, such as "The Highlights"' },
    text: { type: 'textarea', description: 'Optional. One line or two' },
    button: { type: 'text', display_name: 'Button', description: 'Optional, such as "Watch the film". It needs a link too' },
    link: { type: 'multilink', allow_target_blank: false, email_link_type: true, description: 'Optional. Where the heading and button go' },
    colour: { type: 'option', display_name: 'Colour of the panel', default_value: 'navy', exclude_empty_option: true, options: colours },
    own_colour: ownColour('colour'),
    button_colour: { type: 'option', display_name: 'Colour of the button', description: 'Left empty, it is one that goes with the panel', options: colours },
    own_button_colour: ownColour('button_colour'),
    photo: {
      type: 'option',
      display_name: 'Photo on the',
      default_value: 'left',
      exclude_empty_option: true,
      options: [{ name: 'Left', value: 'left' }, { name: 'Right', value: 'right' }],
    },
  }),
  block('buttons', 'Buttons', {
    items: { type: 'bloks', restrict_components: true, component_whitelist: ['button'] },
  }),
].map((item) => ({ ...item, schema: { ...item.schema, space: { pos: 20, ...space } } }));

// Only for pages: a post already shows others at its foot.
const postRow = block('post_row', 'Posts', {
  heading: { type: 'text', description: 'Optional, such as "Latest projects."' },
  show: {
    type: 'option',
    display_name: 'Which posts',
    default_value: 'newest',
    exclude_empty_option: true,
    options: [
      { name: 'The newest', value: 'newest' },
      { name: 'The newest in a category', value: 'category' },
      { name: 'All of a series', value: 'series' },
      { name: 'Ones I choose', value: 'chosen' },
    ],
    description: 'All but the last keep themselves up to date. Only published posts appear to visitors',
  },
  category: { type: 'option', source: 'internal', datasource_slug: 'categories', ...hiddenUnless('show', 'category') },
  series: { type: 'option', source: 'internal', datasource_slug: 'series', ...hiddenUnless('show', 'series') },
  posts: { type: 'options', source: 'internal_stories', filter_content_type: ['post'], max_options: 12, description: 'In the order you pick them', ...hiddenUnless('show', 'chosen') },
  count: {
    type: 'option',
    display_name: 'How many',
    description: 'For the newest ones',
    default_value: '3',
    exclude_empty_option: true,
    options: ['1', '2', '3', '4', '7', '10'].map((value) => ({ name: value, value })),
  },
  look: {
    type: 'option',
    default_value: 'cards',
    exclude_empty_option: true,
    options: [{ name: 'Large picture cards', value: 'cards' }, { name: 'Small cards, words underneath', value: 'small' }],
  },
  space: { pos: 20, ...space },
});

const button = block('button', 'Button', {
  label: { type: 'text', required: true },
  link: { type: 'multilink', allow_target_blank: false, email_link_type: true },
  quiet: { type: 'boolean', display_name: 'Show as a plain link' },
});

const step = block('step', 'Step', {
  title: { type: 'text' },
  text: { type: 'textarea' },
  image: { ...image, display_name: 'Picture', description: 'Optional. Shows beside the steps while this one is open' },
});

const number = block('number', 'Number', {
  value: { type: 'text', required: true, display_name: 'Number', description: 'Such as 14,200 or £50 or 99%. Keep it short' },
  label: { type: 'text', display_name: 'What it is', description: 'Such as "lines of code"' },
  before: { type: 'text', display_name: 'What it was before', description: 'Optional, such as 832. Shows "Was 832", and Count up starts from there' },
});

const question = block('question', 'Question', {
  question: { type: 'text' },
  answer: { type: 'richtext' },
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
    author: {
      type: 'option',
      source: 'internal',
      datasource_slug: 'profiles',
      display_name: 'Written by',
      description: 'Optional. Shows the name and photo under the summary. Add or change them in Profiles, under Datasources',
    },
    series: {
      type: 'option',
      source: 'internal',
      datasource_slug: 'series',
      description: 'Optional. For posts that belong together. Add or rename series under Datasources',
    },
    // Hidden until a series is chosen. It has no lowest number, as Storyblok counts
    // an empty box as 0 and would then not let the post be saved.
    part: {
      type: 'number',
      display_name: 'Part number',
      description: 'Optional. 1, 2, 3 and so on, to put the series in order. Left empty, parts go by date, oldest first',
      conditional_settings: [
        {
          modifications: [{ display: 'hide' }],
          rule_match: 'all',
          rule_conditions: [{ validated_object: { type: 'field', field_key: 'series', field_attr: 'value' }, validation: 'empty', value: null }],
        },
      ],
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
    countdown: {
      type: 'boolean',
      display_name: 'Show a countdown until then',
      description: 'On: people can find the post now, with its title, summary and a countdown. It opens by itself at the "Go live at" time. Off: the post stays hidden until then',
    },
    expires: {
      type: 'datetime',
      display_name: 'Expires at',
      description: 'Optional. Press Publish as usual and the site hides the post from this time. It stays here in Storyblok. Clear the box and publish to bring it back',
    },
    summary: { type: 'textarea', description: 'One or two sentences, shown under the title and in lists' },
    layout: {
      type: 'option',
      description: 'Left empty, Technology and History posts have a slim column on the left on a laptop, with the date, headings and facts. Other posts have the usual layout',
      options: [{ name: 'Usual', value: 'usual' }, { name: 'Side column', value: 'side' }],
    },
    facts: {
      type: 'textarea',
      display_name: 'At a glance',
      description: 'Optional. Key facts, one per line, such as "Where: Westminster, London". Shows in the slim column, or above the text',
    },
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

// A page of its own, at the address Storyblok gives it. See src/own-page.js.
const webPage = {
  name: 'web_page',
  display_name: 'Web page',
  is_root: true,
  is_nestable: false,
  schema: fields({
    title: { type: 'text', description: 'Big, at the top, so keep it short. Left empty, the name of this page is used' },
    intro: { type: 'textarea', description: 'Optional. A sentence or two under the title. Also shows when the page is shared' },
    photo: { ...image, display_name: 'Photo at the top', description: 'Optional. Best size: 2400 x 1400 pixels. The title goes over the bottom of it. Left empty, the title is on its own' },
    photo_phone: { ...image, display_name: 'Photo at the top for phones', description: 'Optional, and best upright: 1200 x 1500 pixels' },
    body: {
      type: 'bloks',
      display_name: 'Design blocks',
      restrict_components: true,
      component_whitelist: [...postBlocks.map(({ name }) => name).filter((name) => !['cover', 'next_time'].includes(name)), 'post_row'],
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

const welcomeScreen = {
  name: 'welcome_screen',
  display_name: 'Welcome screen',
  is_root: true,
  is_nestable: false,
  schema: fields({
    enabled: {
      type: 'boolean',
      display_name: 'Show the welcome screen',
      description: 'On: it covers the home page until people press Explore. Press Publish after changing it',
    },
    heading: { type: 'text', required: true, description: 'Big, so keep it short, such as "Welcome."' },
    text: { type: 'textarea', description: 'Optional. A line or two under the heading' },
    label: { type: 'text', description: 'Optional. Small capitals above the heading, such as "New"' },
    image: { ...image, display_name: 'Picture', description: 'Fills the screen. Left empty, the background is blue' },
    image_phone: { ...image, display_name: 'Picture for phones', description: 'Optional, and best upright' },
    button: { type: 'text', display_name: 'Button', description: 'Optional, such as "Watch the film". Explore is always there' },
    link: { type: 'multilink', display_name: 'Button link', description: 'Where the button goes', allow_target_blank: false },
    starts: { type: 'datetime', display_name: 'Show from', description: 'Optional. It appears by itself at this time' },
    ends: { type: 'datetime', display_name: 'Show until', description: 'Optional. It goes by itself at this time' },
    repeat: {
      type: 'option',
      display_name: 'How often',
      default_value: 'visit',
      exclude_empty_option: true,
      options: [
        { name: 'Once each visit', value: 'visit' },
        { name: 'Only once for each person', value: 'once' },
        { name: 'Every time the home page opens', value: 'always' },
      ],
    },
  }),
};

const newsSection = block('news_section', 'Section', {
  heading: { type: 'text', required: true, description: 'Such as "Out and about."' },
  posts: {
    type: 'options',
    source: 'internal_stories',
    filter_content_type: ['post'],
    max_options: 8,
    description: 'In the order you pick them. Only published posts appear to visitors',
  },
  style: {
    type: 'option',
    display_name: 'Look',
    description: 'A small card on its own is shown big, so the row is not left empty',
    default_value: 'cards',
    exclude_empty_option: true,
    options: [
      { name: 'Large picture cards', value: 'cards' },
      { name: 'Small cards, words underneath', value: 'small' },
      { name: 'Big first story, small cards underneath', value: 'feature' },
    ],
  },
});

const newsPage = {
  name: 'news_page',
  display_name: 'News page',
  is_root: true,
  is_nestable: false,
  schema: fields({
    lead: {
      type: 'option',
      source: 'internal_stories',
      filter_content_type: ['post'],
      display_name: 'Main story',
      description: 'Optional. Left empty, it is the newest one',
    },
    layout: {
      type: 'option',
      display_name: 'Main story layout',
      default_value: 'wide',
      exclude_empty_option: true,
      options: [
        { name: 'Full width, with other posts underneath', value: 'wide' },
        { name: 'With other posts beside it', value: 'beside' },
      ],
    },
    sections: {
      type: 'bloks',
      restrict_components: true,
      component_whitelist: ['news_section'],
      maximum: 6,
      description: 'Optional. Groups of posts under a heading, below the main story. Posts in one are not shown beside it',
    },
    pictures: { type: 'multiasset', filetypes: ['images'], display_name: 'Pictures', description: 'Optional. Five look best: the first is the large one' },
    pictures_heading: { type: 'text', display_name: 'Pictures heading', description: 'Left empty, it says "In pictures."' },
    pictures_text: { type: 'textarea', display_name: 'Pictures text' },
    pictures_link: { type: 'multilink', display_name: 'Pictures link', description: 'Optional. Where "See the photos" goes', allow_target_blank: false },
  }),
};

export const components = [button, step, number, question, ...postBlocks, postRow, post, webPage, heroSlide, homeHero, aboutPage, newsSection, newsPage, welcomeScreen];
