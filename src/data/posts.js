import posts from "virtual:posts";
import { together } from "../series.js";

// Newest first. Announcements count as news.
export const projects = posts.filter((post) => post.type === "project");
export const news = posts.filter((post) => post.type !== "project");
export const latest = together(posts).slice(0, 4);

// The News page with News chosen, once there are projects on it too.
export const newsHref = projects.length ? "/news?show=news" : "/news";
