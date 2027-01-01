import React from "react";
import Blocks from "./Blocks.jsx";
import Code from "./Code.jsx";
import Credit from "./Credit.jsx";
import { imageProps, linkUrl, safeUrl } from "../storyblok.js";

// Everything on the toolbar of Storyblok's text editor has a match here.
const nodes = {
  doc: React.Fragment,
  bullet_list: "ul",
  list_item: "li",
  blockquote: "blockquote",
  tableRow: "tr",
};
const marks = {
  bold: "strong",
  italic: "em",
  underline: "u",
  strike: "s",
  code: "code",
  superscript: "sup",
  subscript: "sub",
};

const aligned = ({ textAlign } = {}) =>
  ["center", "right", "justify"].includes(textAlign) ? { textAlign } : undefined;

// Red, green and blue from a colour chosen in the editor, or null.
function channels(color = "") {
  const hex = (color || "").match(/^#([\da-f]{3,8})$/i)?.[1];
  if (hex) {
    const full = hex.length < 6 ? [...hex].map((digit) => digit + digit).join("") : hex;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  }
  const rgb = (color || "").match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
  return rgb ? rgb.slice(1).map(Number) : null;
}

// Pasted text often carries its old black or grey, which would disappear in
// dark mode, so only real colours are kept.
function inkOf(color) {
  const rgb = channels(color);
  return rgb && Math.max(...rgb) - Math.min(...rgb) > 30 ? color : null;
}

// A background with dark or light words on it, whichever reads better.
function onBackground(color) {
  const rgb = channels(color);
  if (!rgb) return undefined;
  const light = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 140;
  return { backgroundColor: color, color: light ? "#1d1d1f" : "#ffffff" };
}

function linkProps(attrs) {
  const href =
    attrs.linktype === "email"
      ? `mailto:${(attrs.href || "").replace(/^mailto:/, "")}`
      : attrs.linktype === "story"
        ? linkUrl(attrs)
        : safeUrl(attrs.href);
  if (!href) return null;
  return {
    href: attrs.anchor ? `${href}#${attrs.anchor}` : href,
    ...(attrs.target === "_blank" && { target: "_blank", rel: "noreferrer" }),
  };
}

function renderText(node) {
  return (node.marks || []).reduce((child, { type, attrs = {} }) => {
    if (type === "link") {
      const props = linkProps(attrs);
      return props ? <a {...props}>{child}</a> : child;
    }
    if (type === "anchor") return <span id={attrs.id} className="scroll-mt-16">{child}</span>;
    if (type === "textStyle") {
      const ink = inkOf(attrs.color);
      return ink ? <span className="ink" style={{ "--ink": ink }}>{child}</span> : child;
    }
    if (type === "highlight") return <mark style={onBackground(attrs.color)}>{child}</mark>;
    const Mark = marks[type];
    return Mark ? <Mark>{child}</Mark> : child;
  }, node.text);
}

function render(node, key) {
  const attrs = node.attrs || {};
  const children = node.content?.map(render);
  switch (node.type) {
    case "text":
      return <React.Fragment key={key}>{renderText(node)}</React.Fragment>;
    case "paragraph":
      // An empty line in the editor stays an empty line on the page.
      return <p key={key} style={aligned(attrs)}>{children || <br />}</p>;
    case "hard_break":
      return <br key={key} />;
    case "horizontal_rule":
      return <hr key={key} />;
    case "ordered_list":
      return <ol key={key} start={attrs.order > 1 ? attrs.order : undefined}>{children}</ol>;
    case "image": {
      const props = imageProps({ filename: attrs.src, alt: attrs.alt }, "(min-width: 800px) 760px, 100vw");
      const picture = props && <img key={key} {...props} loading="lazy" />;
      return picture && attrs.copyright ? (
        <span key={key} className="relative block w-fit mx-auto">{picture}<Credit photo={{ filename: attrs.src, copyright: attrs.copyright }} /></span>
      ) : picture;
    }
    case "emoji":
      return <React.Fragment key={key}>{attrs.emoji}</React.Fragment>;
    case "code_block":
      return (
        <Code
          key={key}
          code={(node.content || []).map(({ text }) => text || "").join("")}
          language={(attrs.language || attrs.class || "").replace(/^language-/, "")}
        />
      );
    case "heading": {
      // The page title is the only h1.
      const Heading = `h${Math.min(4, Math.max(2, attrs.level || 2))}`;
      return <Heading key={key} style={aligned(attrs)}>{children}</Heading>;
    }
    case "blok":
      return <div key={key} className="post-blocks"><Blocks bloks={attrs.body || []} /></div>;
    case "table":
      return (
        // Wide tables scroll sideways on phones.
        <div key={key} className="overflow-x-auto" tabIndex={0} role="region" aria-label="Table">
          <table><tbody>{children}</tbody></table>
        </div>
      );
    case "tableHeader":
    case "tableCell": {
      const Cell = node.type === "tableHeader" ? "th" : "td";
      const { colspan, rowspan, backgroundColor } = attrs;
      return (
        <Cell
          key={key}
          colSpan={colspan > 1 ? colspan : undefined}
          rowSpan={rowspan > 1 ? rowspan : undefined}
          style={onBackground(backgroundColor)}
        >
          {children}
        </Cell>
      );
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
