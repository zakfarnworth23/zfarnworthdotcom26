import React from "react";
import Layout from "../components/Layout.jsx";
import { askAgain, useConsent } from "../consent.js";

export default function Cookies() {
  const { choice } = useConsent();
  return (
    <Layout page="cookies">
      <main className="safe-x">
        <div className="max-w-[760px] mx-auto px-4 sm:px-10 pt-9 sm:pt-20 pb-16 sm:pb-28">
          <h1 className="text-[40px] sm:text-[64px] leading-none font-semibold tracking-[-0.04em]">Cookies.</h1>
          <div className="prose mt-8 sm:mt-10">
            <p>
              Cookies are small files a website keeps on your device. This site sets none of its own, and has no
              advertising.
            </p>
            <h2>Content from other sites</h2>
            <p>
              Some posts show a LinkedIn post, or a YouTube or Vimeo video. That content comes straight from those
              companies, and they can set cookies and see that you visited. It only loads if you allow it. If you
              don&apos;t, the rest of the page works as normal, and you can still choose to show a single item.
            </p>
            <ul>
              <li><a href="https://www.linkedin.com/legal/cookie-policy" target="_blank" rel="noreferrer">LinkedIn&apos;s cookie policy</a></li>
              <li><a href="https://policies.google.com/technologies/cookies" target="_blank" rel="noreferrer">Google&apos;s cookie policy, for YouTube</a></li>
              <li><a href="https://vimeo.com/legal/cookies/cookie_list" target="_blank" rel="noreferrer">Vimeo&apos;s cookie list</a></li>
            </ul>
            <h2>Your choice</h2>
            <p>
              {choice === "allowed" && "You currently allow content from other sites. "}
              {choice === "refused" && "You currently don't allow content from other sites. "}
              {!choice && "You haven't chosen yet, so content from other sites is not loading. "}
              Your answer is kept in this browser for six months, only so you aren&apos;t asked on every page.
              Changing it stops new content from loading; cookies already set by another site can be removed in your
              browser&apos;s settings.
            </p>
            <p>
              <button onClick={askAgain} className="px-6 min-h-[48px] rounded-full text-[17px] text-white bg-apple-button hover:bg-apple-buttonHover transition-colors">
                Change my choice
              </button>
            </p>
            <h2>Counting visits</h2>
            <p>
              I count how many people visit and which pages they read, using Vercel Web Analytics. It uses no cookies,
              doesn&apos;t follow you to other sites, and only shows me totals, such as pages, countries and types of
              device. If you close the welcome screen, your browser remembers that so it doesn&apos;t keep appearing.
            </p>
            <h2 id="contact-form">The contact form</h2>
            <p>
              If you send me a message, your name, email address and words come to my own mailbox, which is run by
              Microsoft 365. I only use them to reply. They aren&apos;t kept on this website or passed to anyone else,
              and you can ask me to delete them at any time.
            </p>
            <p>
              To keep robots out, the form uses Cloudflare Turnstile. It loads when you start to fill in the form, and
              looks at technical details of your browser and connection to tell that you&apos;re a person.{" "}
              <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noreferrer">Cloudflare explains what it uses</a>.
            </p>
            <p>
              Questions? Email <a href="mailto:mailer@farnworth.org.uk">mailer@farnworth.org.uk</a>.
            </p>
          </div>
        </div>
      </main>
    </Layout>
  );
}
