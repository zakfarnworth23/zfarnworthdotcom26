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
            <h2>Remembering things for you</h2>
            <p>
              Your browser remembers a few things so that you aren&apos;t asked twice, such as your choice above, and that
              you have closed the welcome screen. They stay on your device and aren&apos;t sent anywhere.
            </p>
            <p>
              Visits are counted without cookies. The <a href="/privacy">privacy page</a> explains that, and what happens
              when you send a message{__NEWSLETTER__ && " or sign up for the newsletter"}.
            </p>
            <p>
              Questions? Email <a href="mailto:contact@farnworth.org.uk">contact@farnworth.org.uk</a>.
            </p>
          </div>
        </div>
      </main>
    </Layout>
  );
}
