import React from "react";

/** A small set of choices side by side. `options` is { value: name }. */
const Tabs = ({ label, options, value, onChange }) => (
  <div role="group" aria-label={label} className="flex gap-0.5 p-1 rounded-full bg-black/[0.07] dark:bg-white/[0.12]">
    {Object.entries(options).map(([key, name]) => (
      <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={value === key} className={`px-3.5 min-h-[36px] rounded-full text-[14px] font-medium transition-colors ${value === key ? "bg-white text-[#1d1d1f] shadow-[0_1px_3px_rgb(0_0_0/0.16)]" : "text-apple-subtext hover:text-apple-text"}`}>
        {name}
      </button>
    ))}
  </div>
);
export default Tabs;
