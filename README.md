# zfarnworthdotcom26

Zak Farnworth's website. Built with Vite, React and Tailwind, hosted on Vercel,
with posts and the home hero written in Storyblok.

## The three sites

| Branch | Site | Content |
| --- | --- | --- |
| `main` | Live | Published |
| `preview` | preview.farnworth.org.uk | Everything saved, behind a password |
| `stage` | stage.farnworth.org.uk | Published |

Changes go `stage`, then `preview`, then `main`. Keep `preview` in step with
whatever is about to go live.

## Settings in Vercel

| Name | Where | What for |
| --- | --- | --- |
| `STORYBLOK_TOKEN` | Everywhere | The Storyblok preview token |
| `PREVIEW_PASSWORD` | `preview` branch only | Its password. Changing it signs everyone out |

The site knows it is the preview site from the branch name.

A change to a setting takes effect with the next build. To change the preview
password: update `PREVIEW_PASSWORD`, then open Vercel's Deployments page, filter
it to the `preview` branch, and choose Redeploy from the menu on the newest one.
The Redeploy pop-up on the settings page only lists `main`, which makes no
difference to preview. Everyone then has to enter the new password.

## Storyblok

`storyblok/components.js` describes the fields and design blocks. After changing
it, run `storyblok/setup.js` to update the space. `storyblok/templates.js` adds
the starter templates.

## Timed posts

A post's "Go live at" and "Expires at" boxes show and hide it. Both need the post
to be published. `.github/workflows/scheduled-posts.yml` checks about every 15
minutes and rebuilds the site when a time has passed, so allow up to half an hour.
It only runs from `main`.

## Launching from Storyblok

The "Website updates" page has one box: which version is live. Choose the one on
`preview` or an earlier one, and publish. `.github/workflows/website-updates.yml` does the
work. It launches what was on `preview` when the page was published. Changes
inside `.github` don't go live this way; merge those with a pull request. The
request is read from the stage site, and the versions to choose from are listed
on the `website-versions` branch.

The "Waiting page" covers chosen pages with a message and a countdown. The pages
behind it can still be found by someone looking at the site's files, so it isn't
for secrets.

## Running it locally

```bash
npm install
npm run dev
```
