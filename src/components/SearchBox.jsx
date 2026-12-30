import React from "react";
import { Search } from "lucide-react";

/** Works as an ordinary form that opens the Search page, or live if `onChange` is given. */
export default function SearchBox({ value, onChange, ...rest }) {
  const live = onChange && { value, onChange: (event) => onChange(event.target.value) };
  return (
    <form action="/search" role="search" onSubmit={onChange && ((event) => event.preventDefault())} className="relative">
      <Search aria-hidden="true" strokeWidth={1.7} className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-apple-subtext" />
      <input
        type="search"
        name="q"
        aria-label="Search this website"
        placeholder="Search"
        autoComplete="off"
        enterKeyHint="search"
        className="w-full h-[64px] sm:h-[72px] pl-[60px] pr-5 text-[21px] sm:text-2xl tracking-[-0.015em] bg-apple-bg border border-apple-border focus:border-apple-blue outline-none transition-colors placeholder:text-apple-subtext"
        {...live}
        {...rest}
      />
    </form>
  );
}
