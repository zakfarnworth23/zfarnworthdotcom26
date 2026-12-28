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
| `CONTENT` | `preview` branch only | `draft` turns the preview site on |
| `PREVIEW_PASSWORD` | `preview` branch only | Its password. Changing it signs everyone out |

A change to a setting takes effect with the next build.

## Storyblok

`storyblok/components.js` describes the fields and design blocks. After changing
it, run `storyblok/setup.js` to update the space. `storyblok/templates.js` adds
the starter templates.

## Running it locally

```bash
npm install
npm run dev
```
