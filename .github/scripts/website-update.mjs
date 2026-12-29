// Carries out what the "Website updates" page in Storyblok asks for: puts the
// preview site live, or goes back to the version before the last launch.
//
// The live site repeats the published request in /schedule.json. A launch uses
// the version that was on preview when the request was published, so later work
// on preview never goes out by surprise.
import { execFileSync } from 'node:child_process';

const { SITE, GITHUB_REPOSITORY: repo, GH_TOKEN, GITHUB_API_URL: api = 'https://api.github.com' } = process.env;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const done = (text) => { console.log(text); process.exit(0); };
const stop = (text) => { console.log(`::error::${text}`); process.exit(1); };

async function github(path) {
  const response = await fetch(`${api}/repos/${repo}/${path}`, {
    headers: { Authorization: `Bearer ${GH_TOKEN}`, Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) stop(`GitHub answered ${response.status} for ${path}`);
  return response.json();
}

// The files of a version, with the .github folder as it is on main: GitHub
// doesn't let this change its own timers, so those go live by pull request.
function filesOf(version) {
  git('read-tree', version);
  git('rm', '-r', '-q', '--cached', '--ignore-unmatch', '.github');
  const site = git('write-tree');
  git('read-tree', '--prefix=.github/', 'origin/main:.github');
  return { site, whole: git('write-tree') };
}

const response = await fetch(`${SITE}/schedule.json?${Date.now()}`);
if (!response.ok) stop(`The live site answered ${response.status}`);
const { update } = await response.json();
if (!update) done('Nothing asked for');

const { action, when, asked } = update;
if (!['launch', 'back'].includes(action) || Number.isNaN(Date.parse(asked))) stop('The request makes no sense');
if (when && !(Date.parse(when) <= Date.now())) done(`Waiting until ${when}`);

const id = `Website-update: ${action} ${asked}`;
const history = git('log', '--first-parent', '-200', '--format=%H%x1f%B%x1e', 'origin/main')
  .split('\x1e').map((entry) => entry.trim().split('\x1f')).filter(([hash]) => hash)
  .map(([hash, message]) => ({ hash, message, was: message.match(/^Website-update: (launch|back) /m)?.[1] }));
if (history.some(({ message }) => message.includes(id))) done('Already done');

const now = filesOf('origin/main');
let files, parents, title;

if (action === 'launch') {
  const pushes = await github('activity?ref=refs/heads/preview&per_page=100');
  const version = pushes
    .filter(({ timestamp }) => Date.parse(timestamp) <= Date.parse(asked))
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))[0]?.after;
  if (!version) stop("Can't tell which version was on preview");
  const { state } = await github(`commits/${version}/status`);
  if (state !== 'success') stop(`That version did not build (${state}), so it was not launched`);
  files = filesOf(version);
  if (files.site === now.site) done('That version is already live');
  // Never undo a fix that was made on main and is missing from preview.
  if (!history[0].was) {
    const known = git('rev-list', '-300', version).split('\n').some((hash) => filesOf(hash).site === now.site);
    if (!known) stop('The live site has changes that preview lacks. Ask for them to be brought together first');
  }
  parents = ['-p', 'origin/main', '-p', version];
  title = 'Launch the version on preview';
} else {
  const last = history.find(({ was }) => was);
  if (!last) stop('There is no earlier launch to go back from');
  if (last.was === 'back') done('Already back on the previous version');
  if (last !== history[0]) stop('The live site has changed since the last launch, so going back needs doing by hand');
  files = filesOf(`${last.hash}^1`);
  parents = ['-p', 'origin/main'];
  title = 'Go back to the version before the last launch';
}

const commit = git('commit-tree', files.whole, ...parents, '-m', title, '-m', `Asked for in Storyblok.\n\n${id}`);
// Refused by GitHub if main has moved in the meantime; the next check tries again.
git('push', 'origin', `${commit}:refs/heads/main`);
done(`${title}: ${commit}`);
