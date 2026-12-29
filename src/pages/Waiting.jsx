import React from "react";
import { waiting } from "virtual:posts";
import Layout from "../components/Layout.jsx";
import PreviewBadge from "../components/PreviewBadge.jsx";
import WaitingView from "../components/WaitingView.jsx";
import { coversAll } from "../waiting.js";

const ids = { home: "overview", post: "projects" };

/** What visitors see instead of a page that is still to open. */
export default function Waiting({ page, onOpen }) {
  const full = coversAll(waiting);
  const view = (
    <WaitingView waiting={waiting} full={full} onDone={onOpen}>
      {/* Only on the preview site, so the page behind can still be checked. */}
      {window.__content && (
        <button onClick={onOpen} className="mt-10 min-h-[44px] text-[17px] underline underline-offset-4">
          See the page behind this
        </button>
      )}
    </WaitingView>
  );
  return full ? (
    <div className="font-sans">
      {view}
      <PreviewBadge />
    </div>
  ) : (
    <Layout page={ids[page] || page} darkNav>
      {view}
    </Layout>
  );
}
