import React from "react";
import { linkUrl, safeUrl } from "../storyblok.js";

const nodes = {
  doc: React.Fragment,
  paragraph: "p",
  bullet_list: "ul",
  ordered_list: "ol",
  list_item: "li",
  blockquote: "blockquote",
};
const marks = { bold: "strong", italic: "em", underline: "u", strike: "s", code: "code" };

function renderText(node) {
  return (node.marks || []).reduce((child, { type, attrs }) => {
    if (type === "link") {
      const href = attrs.linktype === "story" ? linkUrl(attrs) : safeUrl(attrs.href);
      return href ? <a href={href}>{child}</a> : child;
    }
    const Mark = marks[type];
    return Mark ? <Mark>{child}</Mark> : child;
  }, node.text);
}

function render(node, key) {
  const children = node.content?.map(render);
  switch (node.type) {
    case "text":
      return <React.Fragment key={key}>{renderText(node)}</React.Fragment>;
    case "hard_break":
      return <br key={key} />;
    case "horizontal_rule":
      return <hr key={key} />;
    case "image":
      return <img key={key} src={safeUrl(node.attrs.src)} alt={node.attrs.alt || ""} loading="lazy" />;
    case "code_block":
      return <pre key={key}><code>{children}</code></pre>;
    case "heading": {
      // The page title is the only h1.
      const Heading = `h${Math.min(4, Math.max(2, node.attrs?.level || 2))}`;
      return <Heading key={key}>{children}</Heading>;
    }
    default: {
      const Tag = nodes[node.type] || React.Fragment;
      return <Tag key={key}>{children}</Tag>;
    }
  }
}

/** Shows the formatted text written in Storyblok. Styled by .prose in index.css. */
export default function RichText({ doc, className = "" }) {
  return doc?.content ? <div className={`prose ${className}`}>{render(doc)}</div> : null;
}
