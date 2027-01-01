import React from "react";
import Layout from "../components/Layout.jsx";

export default function Privacy() {
  return (
    <Layout page="privacy">
      <main className="safe-x">
        <div className="max-w-[760px] mx-auto px-4 sm:px-10 pt-9 sm:pt-20 pb-16 sm:pb-28">
          <h1 className="text-[40px] sm:text-[64px] leading-none font-semibold tracking-[-0.04em]">Privacy.</h1>
          <div className="prose mt-8 sm:mt-10">
            <p>
              This is my own website, and I&apos;m responsible for the details you give it. I keep as little as I can, I
              don&apos;t sell or share it, and there is no advertising. You can reach me at{" "}
              <a href="mailto:contact@farnworth.org.uk">contact@farnworth.org.uk</a>.
            </p>
            {__NEWSLETTER__ && (
              <>
                <h2>The newsletter</h2>
                <p>
                  If you sign up, I send you an email first and only add you once you press the button in it. I then keep
                  your email address, your first name if you gave one, the date you confirmed, and which newsletter you were last sent. I use them to send
                  you the newsletter and nothing else, and I don&apos;t track whether you open it.
                </p>
                <p>
                  I rely on your consent, and you can take it back at any time with the unsubscribe link in every
                  newsletter. That deletes your details from the list. Copies can stay in Microsoft&apos;s own backups for
                  a short time after that.
                </p>
              </>
            )}
            {__NEWSLETTER__ && (
              <p>
                If you tell me you&apos;d like the newsletter, I may send you one invitation to it. I use your address for
                that email only, and you aren&apos;t added unless you press the button in it.
              </p>
            )}
            <h2>Messages you send me</h2>
            <p>
              The contact form sends your name, email address and message to my mailbox, and sends you a note to say it
              arrived. I use them to reply, which I rely on my legitimate interest in answering you to do. I keep a
              message no longer than I need to deal with it and anything that follows from it.
            </p>
            <h2>Counting visits</h2>
            <p>
              I count how many people visit and which pages they read, so that I know what is useful. It uses no cookies,
              doesn&apos;t follow you to other sites, and shows me only totals, such as pages, countries and types of
              device. I rely on my legitimate interest in improving the site.
            </p>
            <h2>Who helps me run it</h2>
            <ul>
              <li><strong>Microsoft 365</strong> runs my mailbox, which holds messages{__NEWSLETTER__ && " and the newsletter list"}.</li>
              <li><strong>Vercel</strong> hosts the site and counts visits.</li>
              <li>
                <strong>Cloudflare Turnstile</strong> keeps robots off the forms. It loads when you start to fill one in,
                and looks at technical details of your browser and connection.{" "}
                <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noreferrer">Cloudflare explains what it uses</a>.
              </li>
              <li><strong>Storyblok</strong> stores the words and pictures I publish, and serves the pictures.</li>
            </ul>
            <p>
              Some of these companies may handle details outside the UK. Where they do, the law requires them to have
              safeguards in place. Videos and posts from other sites are explained on the <a href="/cookies">cookies page</a>.
            </p>
            <h2>Your rights</h2>
            <p>
              You can ask me for a copy of what I hold about you, to correct it, to delete it, or to stop using it. Email
              me and I&apos;ll answer within a month. If you aren&apos;t happy with how I deal with it, you can complain to
              the <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noreferrer">Information Commissioner&apos;s Office</a>.
            </p>
            <p>Last changed on 1 January 2027.</p>
          </div>
        </div>
      </main>
    </Layout>
  );
}
