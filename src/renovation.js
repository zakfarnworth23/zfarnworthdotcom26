// While the new site is being finished, visitors see an opening screen
// (Opening.jsx) and a notice above the menu (RenovationNotice.jsx). Both go by
// themselves at the end of 31 December 2026, UK time. To remove them for good,
// delete this file, those two, renovation.css and where App.jsx uses them.
const ENDS = Date.UTC(2027, 0, 1);

export const renovating = Date.now() < ENDS;
