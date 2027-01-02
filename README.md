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
| `M365_TENANT_ID`, `M365_CLIENT_ID`, `M365_CLIENT_SECRET`, `M365_MAILBOX` | Everywhere | The contact form. See below |
| `NEWSLETTER` | Everywhere | `on` to open the newsletter. See below |
| `LETTER_USER` | Preview (for `stage`) | The Microsoft account that may write letters, such as `name@example.org` |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Everywhere | Keeps bots off the contact form. See below |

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
It only runs from `main`. It also rebuilds the live site twice
late each evening, in case Vercel refused a build when something was published.

Countdowns, on a post or a video, work in the visitor's browser and open on time
without a rebuild. What they hold back is already in the page for anyone who looks
at its code, so they aren't for secrets.

## The contact form

`api/contact.js` sends each message to `M365_MAILBOX`, and a thank-you to the
person who wrote, through Microsoft Graph. The live site hides the form until its
six settings are all there, so it never runs without bot protection.

1. In Microsoft Entra, register an app and create a client secret. Don't give it
   any Graph permission there: `Mail.Send` granted in Entra covers every mailbox.
2. In Exchange Online PowerShell, let it send from the one mailbox. `$app` is the
   app's client ID and `$object` its object ID under Enterprise applications:

   ```powershell
   New-ServicePrincipal -AppId $app -ObjectId $object -DisplayName "Website contact form"
   New-ManagementScope -Name "Website mailbox" -RecipientRestrictionFilter "PrimarySmtpAddress -eq 'name@example.org'"
   New-ManagementRoleAssignment -App $object -Role "Application Mail.Send" -CustomResourceScope "Website mailbox"
   Test-ServicePrincipalAuthorization -Identity $object -Resource name@example.org
   ```

3. In Cloudflare, add a Turnstile widget in Managed mode for `farnworth.org.uk`,
   which covers its subdomains. It gives the site key and secret key.
4. Save the settings in Vercel and rebuild. The change in Exchange can take up to
   two hours to work.

The secret runs out on the date chosen in step 1, and the form stops until a new
one is saved. The words of both emails are in `build/email.js`.

`/letter` on `stage` writes letters to anyone, and sends them as a PDF on headed
paper (`build/letter.js`). The email about each contact message has a "Reply with a
letter" button too, which opens the same page for that person alone. Sent
letters are listed there from the device they were written on (`src/letter/sent.js`).

A letter is a list of blocks (`src/letter/blocks.js`), written on the page itself
(`Editor.jsx`). `layout.js` has the two letterheads and decides where everything
goes, for both the preview and the PDF. Templates are in `templates.js`, and any
saved ones are kept on the device.

Whoever opens it has to sign in with
Microsoft as `LETTER_USER`, using the same app: in Entra, under Authentication, it
needs `https://stage.farnworth.org.uk/api/signin` as a Web redirect address. This
page and `/office` are only on `stage`, whichever site the message came from. The link holds their details, sealed with the
client secret, for 30 days; changing the secret ends every link early. Nothing is
stored on the site.

## Series

Posts that belong together can share a Series, chosen on each post from the list
under Datasources in Storyblok. Parts go by their Part number, or by date
if they have none. A scheduled post with a countdown shows as "Coming soon". Lists show a series of two
or more as one card (`src/series.js`).

## The newsletter

Off until `NEWSLETTER` is `on` in Vercel. People sign up on the News page, under
each post and at `/newsletter`, with a first name if they like, and are added once they press the button in an
email (`api/newsletter.js`). The list is a contacts folder called "Newsletter" in
the site's own mailbox (`build/subscribers.js`), holding an address, the date it
was confirmed and which newsletter it was last sent. Leaving deletes the entry.

It is written at `stage.farnworth.org.uk/office`, after signing in as `LETTER_USER` (`api/office.js`).
The designer there (`src/office/`) and the email are drawn by the same code,
`build/issue.js`, which also checks what comes from the browser. Newsletters that
are saved or sent are kept in that browser only, and uploaded pictures travel inside
the email.

`[name]` in a newsletter becomes each reader's first name, or nothing for anyone who
didn't give one.

Drafts can be chosen too, but it can't be sent until every post in it, and at least
one part of any series, can be opened on the live site. In a test, links to drafts
go to the preview site.

Words on a picture, and its crop, are drawn into it in the browser
(`src/office/compose.js`), as Outlook can't put words over a picture.

Each month has a template (`src/office/months.js`), with its colours in `THEMES` in
`build/issue.js`. Its picture travels inside the email too. The latest one
is also kept in the mailbox (`build/latest-issue.js`), in a folder called
"Newsletter - latest", and anyone who joins later that month is sent it as soon as
they confirm. Invitations can also be sent from there, only to people who have said they'd like one: nothing is kept
about them unless they press the button in it.

It goes out ten at a time with the page open, as Microsoft allows 30 messages a
minute. If that is interrupted, sending the same one again only reaches those it
missed; changing a word makes it a new one.

The app needs one more permission, for that mailbox alone:

```powershell
New-ManagementRoleAssignment -App $object -Role "Application Contacts.ReadWrite" -CustomResourceScope "Website mailbox"
```

## The side column

Posts in Technology and History have a slim column on the left on a laptop
(`src/components/SideLayout.jsx`). The Layout box on a post turns it off, or on for
any other post. At a glance holds its key facts.

## Photo credits

A photo in a post shows its Source box from Storyblok in its bottom right
corner, or its Copyright box if that is empty. With neither, it shows nothing. What is empty on the
photo in the post is taken from Assets (`src/photos.js`); the live site picks up a
change there the next time it is built. Cards never show one.

## The Office of Zak Farnworth

`/office-of-zak-farnworth`, with a way in from the home page. Both open with the
same scene (`src/scene/`): the desk, drawn in `desk.js`, or the light through a
window. Either follows the time in the UK.

In Storyblok, "Office page" sets which one shows, whether it is on the home
page, and the photos: the first six hang on the wall and the seventh stands on
the desk. Until there are some, those in `src/scene/photos` are used.

## Visitor numbers

The live site counts visits with Vercel Web Analytics, which has to be switched on
for the project under Analytics in Vercel, followed by a new build. Open
`www.farnworth.org.uk/?uncounted` once in a browser to leave its visits out, and
`/?counted` to put them back.

## Running it locally

```bash
npm install
npm run dev
```
