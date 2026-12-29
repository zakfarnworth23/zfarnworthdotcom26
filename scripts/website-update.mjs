// Puts live the version chosen on the "Website updates" page in Storyblok: the
// one on preview, or an earlier one. It also keeps the list of versions to
// choose from, on the website-versions branch.
//
// The stage site repeats the published request in /schedule.json. A launch uses
// the version that was on preview when the request was published, so later work
// on preview never goes out by surprise.
import { execFileSync } from 'node:child_process';

const { SITE, GITHUB_REPOSITORY: repo, GH_TOKEN, GITHUB_API_URL: api = 'https://api.github.com' } = process.env;
// The first version that can be launched from Storyblok. Older ones can't come back.
const { FIRST_VERSION = '394718c82674b19ba8593c01f8fef5ff8e64e742' } = process.env;
const LIST = 'website-versions';
const git = (args, input) => execFileSync('git', args, { encoding: 'utf8', input }).trim();

class Problem extends Error {}

async function github(path) {
  const response = await fetch(`${api}/repos/${repo}/${path}`, {
    headers: { Authorization: `Bearer ${GH_TOKEN}`, Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) throw new Problem(`GitHub answered ${response.status} for ${path}`);
  return response.json();
}

// The files of a version, with the .github folder as it is on main: GitHub
// doesn't let this change its own timers, so those go live by pull request.
function filesOf(version) {
  git(['read-tree', version]);
  git(['rm', '-r', '-f', '-q', '--cached', '--ignore-unmatch', '.github']);
  const site = git(['write-tree']);
  git(['read-tree', '--prefix=.github/', 'origin/main:.github']);
  return { site, whole: git(['write-tree']) };
}

// Every change to the live site since the first version, newest first.
const readHistory = () =>
  git(['log', '--first-parent', '--format=%H%x1f%cI%x1f%B%x1e', `${FIRST_VERSION}^1..origin/main`])
    .split('\x1e').map((entry) => entry.trim().split('\x1f')).filter(([hash]) => hash)
    .map(([hash, date, message]) => ({
      hash,
      date,
      lines: message.split('\n'),
      was: message.match(/^Website-update: (launch|back) /m)?.[1],
    }));

// What last changed in a version, for its name in the list. A launch or a merged
// pull request has the version it brought in as its second parent.
function nameOf(hash) {
  const [, , brought] = git(['rev-list', '--parents', '-1', hash]).split(' ');
  return git(['log', '-1', '--no-merges', '--format=%s', brought || hash]).slice(0, 80);
}

// The different versions the live site has had, newest first.
function versions() {
  const seen = new Set();
  return readHistory().filter(({ was }) => was !== 'back').map((entry) => ({ ...entry, ...filesOf(entry.hash) }))
    .filter(({ site }) => !seen.has(site) && seen.add(site)).slice(0, 30);
}

async function carryOut() {
  const response = await fetch(`${SITE}/schedule.json?${Date.now()}`);
  if (!response.ok) throw new Problem(`The stage site answered ${response.status}`);
  const { update } = await response.json();
  if (!update) return 'Nothing asked for';

  const { when, asked, version: chosen } = update;
  if (Number.isNaN(Date.parse(asked))) throw new Problem('The request makes no sense');
  const action = chosen ? 'back' : 'launch';
  if (when && !(Date.parse(when) <= Date.now())) return `Waiting until ${when}`;

  const id = `Website-update: ${action} ${asked}`;
  const history = readHistory();
  if (history.some(({ lines }) => lines.includes(id))) return 'Already done';

  const now = filesOf('origin/main');
  let files, parents, title;

  if (action === 'launch') {
    const pushes = await github('activity?ref=refs/heads/preview&per_page=100');
    const version = pushes
      .filter(({ timestamp }) => Date.parse(timestamp) <= Date.parse(asked))
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))[0]?.after;
    if (!version) throw new Problem("Can't tell which version was on preview");
    const { state } = await github(`commits/${version}/status`);
    if (state !== 'success') throw new Problem(`That version did not build (${state}), so it was not launched`);
    files = filesOf(version);
    if (files.site === now.site) return 'That version is already live';
    // Never undo a fix that was made on main and is missing from preview.
    if (!history[0]?.was) {
      const known = git(['rev-list', '-300', version]).split('\n').some((hash) => filesOf(hash).site === now.site);
      if (!known) throw new Problem('The live site has changes that preview lacks. Ask for them to be brought together first');
    }
    parents = ['-p', 'origin/main', '-p', version];
    title = 'Launch the version on preview';
  } else {
    files = versions().find(({ hash }) => hash === chosen);
    if (!files) throw new Problem("That version isn't in the list any more");
    if (files.site === now.site) return 'That version is already live';
    parents = ['-p', 'origin/main'];
    title = `Go back to the version from ${files.date.slice(0, 10)}`;
  }

  const commit = git(['commit-tree', files.whole, ...parents, '-m', title, '-m', `Asked for in Storyblok.\n\n${id}`]);
  // Refused by GitHub if main has moved in the meantime; the next check tries again.
  git(['push', '-q', 'origin', `${commit}:refs/heads/main`]);
  git(['fetch', '-q', 'origin', 'main']);
  return `${title}: ${commit}`;
}

// What the box in Storyblok offers, by way of api/versions.js.
function publishList() {
  const live = filesOf('origin/main').site;
  const day = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/London' });
  const list = versions().map(({ hash, date, site }) => ({
    name: `${site === live ? 'LIVE NOW: ' : ''}${day.format(new Date(date))} - ${nameOf(hash)}`,
    value: hash,
  }));
  const file = (text) => git(['hash-object', '-w', '--stdin'], text);
  const tree = git(['mktree'], [
    // Stops Vercel trying to build this branch.
    `100644 blob ${file('{ "git": { "deploymentEnabled": false } }\n')}\tvercel.json`,
    `100644 blob ${file(`${JSON.stringify(list, null, 2)}\n`)}\tversions.json`,
  ].join('\n') + '\n');
  let old = null;
  try {
    old = git(['rev-parse', '-q', '--verify', `refs/remotes/origin/${LIST}`]);
  } catch {
    // The first time, there is no list yet.
  }
  if (old && git(['rev-parse', `${old}^{tree}`]) === tree) return;
  const commit = git(['commit-tree', tree, ...(old ? ['-p', old] : []), '-m', 'Update the list of versions']);
  git(['push', '-q', 'origin', `${commit}:refs/heads/${LIST}`]);
  console.log(`Listed ${list.length} versions`);
}

let failed = false;
for (const step of [carryOut, publishList]) {
  try {
    const said = await step();
    if (said) console.log(said);
  } catch (error) {
    failed = true;
    console.log(`::error::${error instanceof Problem ? error.message : error.stack}`);
  }
}
process.exitCode = failed ? 1 : 0;
