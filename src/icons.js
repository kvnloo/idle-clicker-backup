// Inline SVG icon set: one per generator (8 tabs x 12 units) plus a tab emblem each.
// Style: 24x24 grid, 1.6px round strokes in the tab accent, ".f" shapes get a translucent accent fill (duotone).
// Colors come from CSS (.gi stroke/fill vars), so one icon set themes itself per tab.
// Fallback: unknown ids, or ?icons=emoji in the URL, return the tab's emoji instead.
import { TABS } from './game.js?v=51';

const U = {
  energy: [
    '<path class="f" d="M12 3c2 3 4 4.5 4 7.5a4 4 0 0 1-8 0c0-1.5.8-2.6 1.6-3.4.2 1.4.9 2.2 1.9 2.4C11 7.6 11.2 5.2 12 3z"/><path d="M4 20.5l16-4M4 16.5l16 4"/>',
    '<circle cx="12" cy="10.5" r="7"/><circle class="f" cx="12" cy="10.5" r="2"/><path d="M12 3.5v14M5 10.5h14M7 5.5l10 10M17 5.5l-10 10"/><path d="M2 21c1.7-1 3.3-1 5 0s3.3 1 5 0 3.3-1 5 0 3.3 1 5 0"/>',
    '<path class="f" d="M3 21v-9l5 3v-3l5 3V9h3V5h3v16z"/><path d="M17.5 5c0-1.6 1-2.6 2.5-2.6M2 21h20M6 18h2M10.5 18h2"/>',
    '<circle cx="12" cy="12" r="9"/><path class="f" d="M12 12c0-4 1.5-6.2 3.2-6.2-.4 3-1.6 4.7-3.2 6.2zM12 12c4 0 6.2 1.5 6.2 3.2-3-.4-4.7-1.6-6.2-3.2zM12 12c0 4-1.5 6.2-3.2 6.2.4-3 1.6-4.7 3.2-6.2zM12 12c-4 0-6.2-1.5-6.2-3.2 3 .4 4.7 1.6 6.2 3.2z"/><circle cx="12" cy="12" r="1.4"/>',
    '<path class="f" d="M4 4h6.5l2.5 16H2.5z"/><path d="M14 8.5c1.6-1 3.2-1 4.8 0s2.2.8 3.2 0M14 12.5c1.6-1 3.2-1 4.8 0s2.2.8 3.2 0M14 16.5c1.6-1 3.2-1 4.8 0s2.2.8 3.2 0M1.5 20.5h21"/>',
    '<path d="M2 15h20"/><path class="f" d="M4 15l3 6h10l3-6z"/><path d="M8 12c-1-1.5 1-2.5 0-4s1-2.5 0-4M12 12c-1-1.5 1-2.5 0-4s1-2.5 0-4M16 12c-1-1.5 1-2.5 0-4s1-2.5 0-4"/>',
    '<ellipse cx="12" cy="12" rx="9.5" ry="3.6"/><ellipse cx="12" cy="12" rx="9.5" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.6" transform="rotate(-60 12 12)"/><circle class="f" cx="12" cy="12" r="2.2"/>',
    '<circle class="f" cx="18.5" cy="4.5" r="2.5"/><path class="f" d="M2.5 14l4-6.5h11.5l-4 6.5z"/><path d="M4.5 10.8h11.5M10 7.5L6.5 14M14 7.5L10.5 14M7.5 14v6M12.5 14v6M4.5 20.5h11"/>',
    '<ellipse cx="12" cy="12" rx="10" ry="5.5"/><ellipse class="f" cx="12" cy="12" rx="5" ry="2.2"/><path d="M4.5 9c2.2 1.2 4.6 1.7 7.5 1.7s5.3-.5 7.5-1.7M12 1.5v3M12 19.5v3"/>',
    '<rect x="6.5" y="2.5" width="11" height="19" rx="5.5"/><circle class="f" cx="12" cy="8.5" r="2.4"/><circle class="f" cx="12" cy="15.5" r="2.4"/><path d="M11 8.5h2M11 15.5h2M12 14.5v2M3 12h3.5M17.5 12H21"/>',
    '<circle class="f" cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="8.5" stroke-dasharray="1.6 2.6"/><path d="M12 1v2M12 21v2M1 12h2M21 12h2"/>',
    '<circle class="f" cx="8.5" cy="12" r="4.5"/><path d="M15.5 3.5a10 10 0 0 1 0 17M18.5 8l3.5-1.5M18.5 16l3.5 1.5M2 12h1.5M3 7.5l1.5 1M3 16.5l1.5-1"/>',
  ],
  dirt: [
    '<path d="M20.5 3.5l-9 9M18.5 1.5l4 4"/><path class="f" d="M12.5 13.5l-2-2c-2 0-4.5 1-6 3l-1.5 7 7-1.5c2-1.5 3-4 2.5-6.5z"/>',
    '<path class="f" d="M3 17a9 9 0 0 1 18 0z"/><path d="M2 17h20v2.5H2zM12 8v4.5M8.5 9.2l.8 3.4M15.5 9.2l-.8 3.4"/>',
    '<path class="f" d="M3.5 21V9.5L10 5.5V21M10 21V11h9.5v10"/><path d="M2 21h20M13 14h3.5M13 17.5h3.5M6 12h1.5M6 15.5h1.5M10 5.5V2.5h4"/>',
    '<path class="f" d="M5 13.5V7.5h6.5l2 3.5h4v2.5z"/><rect x="3.5" y="13.5" width="14" height="6" rx="3"/><circle cx="6.8" cy="16.5" r="1.1"/><circle cx="14.2" cy="16.5" r="1.1"/><path d="M17.5 11l3.5 1v7.5h-2.5"/>',
    '<path class="f" d="M2 7h3.5v3h3v3h3v3h1v-3h3v-3h3V7H22v14H2z"/><path d="M11.5 16h1"/>',
    '<rect class="f" x="2.5" y="14" width="9" height="6.5"/><rect class="f" x="12.5" y="14" width="9" height="6.5"/><rect x="7.5" y="7.5" width="9" height="6.5"/><path d="M15.5 2.5l3 3M18.5 2.5l-3 3"/>',
    '<circle class="f" cx="7" cy="12" r="5.5"/><path d="M7 6.5h12v11H7M7 9v6M4 12h6M19 9h3M19 15h3M11 9.5h5M11 14.5h5"/>',
    '<path class="f" d="M1.5 20.5l7.5-12 4 6 2.5-3.5 7 9.5z"/><path d="M14 5h7M18 2l3 3-3 3"/>',
    '<path d="M2 14.5h20M2 18.5h20M2 22h20" stroke-opacity=".7"/><path class="f" d="M8.8 2h6.4v4.5L12 18 8.8 6.5z"/><path d="M8.8 4.5h6.4M9.8 9l4.2-1.5M10.6 12.5l2.8-1"/>',
    '<path d="M12 2v10M8.5 2h7"/><path class="f" d="M4.5 22c0-5 3.5-6.5 7.5-10.5 4 4 7.5 5.5 7.5 10.5z"/><path d="M2 14h6M16 14h6"/>',
    '<circle class="f" cx="10" cy="13" r="7.5"/><path d="M14.5 2.5l7 7M17 5l-3 3M5 11c2 1 4 0 5-2M8 17c1-1 3-1 4 0"/>',
    '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><path class="f" d="M12 2.5a9.5 9.5 0 0 1 9.5 9.5H12z"/><circle class="f" cx="12" cy="12" r="2"/>',
  ],
  ore: [
    '<path class="f" d="M2.5 9c4.5-5.5 14.5-5.5 19 0-5.5-2.8-13.5-2.8-19 0z"/><path d="M12 6.5L8 21.5"/>',
    '<path d="M4.5 21.5L9 4h6l4.5 17.5M7.6 11.5h8.8M6.4 16.5h11.2M9 4l6.5 7.5M15 4l-6.5 7.5"/><circle class="f" cx="12" cy="4" r="2.2"/>',
    '<path class="f" d="M2.5 21v-7l4.5-3.5 4.5 3.5v7zM12.5 21v-9.5L17 8l4.5 3.5V21z"/><path d="M1.5 21h21M6 17.5h2M16 14h2M16 17.5h2"/>',
    '<path class="f" d="M4.5 3.5h11l-1.5 8.5a4 4 0 0 1-8 0z"/><path d="M15.5 5.5l3 1-1 2.5M17.5 9c.6 3 1 6.2 1 9"/><path d="M2 21.5h20"/><circle class="f" cx="18.5" cy="19.5" r="1.4"/>',
    '<path class="f" d="M2.5 8.5h19l-2 7.5h-15z"/><circle cx="7.5" cy="18" r="2"/><circle cx="16.5" cy="18" r="2"/><path d="M1.5 21.5h21M6 8.5l2.5-3.5 3 2 3-3.5 3 5"/>',
    '<path class="f" d="M1.5 12h21l-4.5 8.5H6z"/><path d="M8.5 12l2.5-3 2 2 2.5-3M4 12V3.5h11M15 3.5v4.5"/>',
    '<path class="f" d="M1.5 14h21l-3.5 6.5H5z"/><path d="M5.5 14v-3.5h4.5V14M12 14V8.5h5.5V14M2 23c2-1 4-1 6 0s4 1 6 0 4-1 6 0"/>',
    '<path d="M12 1.5v12M8 1.5h8"/><rect class="f" x="8.5" y="13.5" width="7" height="6.5" rx="1"/><path d="M1.5 8h5M17.5 8h5M1.5 14h4M18.5 14h4M3.5 22h17"/>',
    '<path class="f" d="M12.5 5.5l5.5-2.5 4.5 4.5-1 6.5-5.5 2.5-4.5-3.5z"/><path d="M12 12.5l-5 5"/><path class="f" d="M1.5 21l3-6.5 3.5 3.5z"/>',
    '<path d="M1.5 17c5-9 16-9 21 0" stroke-dasharray="1.4 3"/><path class="f" d="M8 8.5l3.5-1.5 2.5 2.5-1 3.5-3.5.5z"/><circle cx="17.5" cy="9" r="1.6"/><circle cx="4.5" cy="13" r="1.3"/><circle cx="20" cy="14.5" r="1"/>',
    '<path class="f" d="M15 2.5a9.5 9.5 0 1 0 6.5 14A7.5 7.5 0 0 1 15 2.5z"/><circle cx="8" cy="10" r="1.6"/><circle cx="11" cy="16" r="1.2"/><path d="M15.5 14.5l4 4M14.5 18l4-5"/>',
    '<circle class="f" cx="12" cy="12" r="8.5"/><path d="M12 3.5l-2 5.5 3 2-2 4 1 5.5M10 9l-5.5 1M13 11l6-2"/><path d="M1.5 4.5l2 1M22.5 19.5l-2-1M20 2.5l-1 2"/>',
  ],
  si: [
    '<path d="M8.5 2.5h7M10 2.5v6.5l-5.2 10.4A1.5 1.5 0 0 0 6.1 21.5h11.8a1.5 1.5 0 0 0 1.3-2.1L14 9V2.5"/><path class="f" d="M7.1 15h9.8l2.3 4.4a1 1 0 0 1-.9 1.6H5.7a1 1 0 0 1-.9-1.6z"/>',
    '<path class="f" d="M3.5 21V8h4.5v13zM10 21V3.5h4.5V21z"/><path d="M16.5 21v-9h4.5v9M8 12h2M14.5 15h2M1.5 21h21M5.75 5.5V8M12.25 1.5v2"/>',
    '<path class="f" d="M1.5 21V10l5 3v-3l5 3v-3l5 3V5.5h4v15.5z"/><path d="M5 17.5h2.5M10 17.5h2.5M15 17.5h2.5"/>',
    '<path class="f" d="M12 1.5l5.5 6.5L12 22.5 6.5 8z"/><path d="M6.5 8h11M12 1.5v21M3 15l2.2-3.5 2.3 4.5M21 15l-2.2-3.5-2.3 4.5"/>',
    '<circle class="f" cx="12" cy="12" r="9.5"/><path d="M6.5 7.5h11M4.5 12h15M6.5 16.5h11M8.5 4.5v15M12 2.5v19M15.5 4.5v15" stroke-opacity=".75"/><path d="M9.5 21.2h5"/>',
    '<path d="M8.5 2.5h7M10 2.5v7l-4.5 10h13L14 9.5v-7"/><path class="f" d="M7.6 15h8.8l2.1 4.5h-13z"/><path d="M19.5 2v4M17.5 4h4M4 6v2.5M2.75 7.25h2.5"/>',
    '<path class="f" d="M1.5 20.5l6.5-8.5 4 5 3-3.5 7.5 7z"/><circle cx="16" cy="6" r="3"/><path d="M16 1v1M21 6h1.5M10 6h1M19.5 2.5l-.7.7M12.5 2.5l.7.7"/>',
    '<circle cx="12" cy="6" r="4"/><path class="f" d="M5.5 21.5v-6a6.5 6.5 0 0 1 13 0v6z"/><path d="M9.5 5.5h5M9 15.5h6"/>',
    '<path class="f" d="M2.5 3.5h19l-7.5 8.5v7.5l-4 2.5v-10z"/><circle cx="7.5" cy="6.5" r="1"/><circle cx="12" cy="6.5" r="1"/><circle cx="16.5" cy="6.5" r="1"/><circle cx="12" cy="9.5" r=".8"/>',
    '<ellipse cx="12" cy="13" rx="10.5" ry="4" transform="rotate(-20 12 13)"/><path class="f" d="M10 4h4v4.5l3.5 7.5h-11L10 8.5z"/><path d="M9 4h6"/>',
    '<rect class="f" x="8.5" y="7.5" width="7" height="7" rx="1"/><path d="M1.5 11h7M15.5 11h7M2.5 7.5v7M21.5 7.5v7M12 14.5c-1.2 2-.3 3.3-.2 5.5 1.2-1 2.4-2.4 1.4-4.6"/><path d="M5 8.5v5M19 8.5v5" stroke-opacity=".6"/>',
    '<path class="f" d="M3.5 13.5h13.5c0 2-2 3.5-4.5 3.5l1 4H7.5l1-4C6 17 3.5 16 3.5 13.5z"/><path d="M17 13.5c2 0 3.5-1 4.5-3.5H15.5M17.5 1.5l1.1 2.3 2.4.4-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.4-2.4L14 4.2l2.4-.4z"/>',
  ],
  chip: [
    '<circle cx="12" cy="8" r="4.5"/><path class="f" d="M7.5 7.5h9v2h-9z"/><path class="f" d="M3.5 21.5a8.5 8.5 0 0 1 17 0z"/><path d="M15 15.5l3-1.5"/>',
    '<rect class="f" x="5.5" y="5.5" width="13" height="13" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 1.5v4M15 1.5v4M9 18.5v4M15 18.5v4M1.5 9h4M1.5 15h4M18.5 9h4M18.5 15h4"/>',
    '<path class="f" d="M2.5 21V11h4.5v10zM9 21V4h5.5v17zM16.5 21v-8.5h5V21z"/><path d="M11 7.5h1.5M11 11h1.5M11 14.5h1.5M1.5 21h21M18.5 15.5h1.5M4 14h1.5"/>',
    '<path d="M1.5 12h6"/><path class="f" d="M7.5 6.5c2.2 3.4 2.2 7.6 0 11 3.2-1 4.6-3.3 4.6-5.5S10.7 7.5 7.5 6.5z"/><path d="M12.5 12l9-6.5M12.5 12h9M12.5 12l9 6.5"/>',
    '<path class="f" d="M1.5 21V9h21v12z"/><path d="M5.5 9V3.5h3.5V9M15 9V4.5h3.5V9"/><rect x="9" y="12.5" width="6" height="5.5"/><path d="M10.5 12.5v-1.5M13.5 12.5v-1.5M10.5 18v1.5M13.5 18v1.5"/>',
    '<rect class="f" x="2.5" y="2.5" width="8.5" height="8.5" rx="1"/><rect class="f" x="13" y="2.5" width="8.5" height="8.5" rx="1"/><rect class="f" x="7.75" y="13" width="8.5" height="8.5" rx="1"/><path d="M11 6.75h2M9.5 11v2M14.5 11v2"/>',
    '<rect x="2.5" y="2.5" width="19" height="19" rx="2"/><rect class="f" x="5.5" y="5.5" width="5.5" height="5.5"/><rect class="f" x="13" y="5.5" width="5.5" height="5.5"/><rect class="f" x="5.5" y="13" width="5.5" height="5.5"/><rect class="f" x="13" y="13" width="5.5" height="5.5"/>',
    '<path class="f" d="M12 3.5l7.5 15h-15z"/><path d="M1 13.5h7.5M16 11.5l7-3M16.5 13.5h6.5M17 15.5l6 3"/>',
    '<rect class="f" x="3.5" y="2.5" width="17" height="7.5" rx="1.5"/><path d="M7.5 10v3h9v-3M12 13v2.5M7 6.25h2"/><circle cx="12" cy="18.5" r="1.6"/><circle cx="7.5" cy="20.5" r="1"/><circle cx="16.5" cy="20.5" r="1"/>',
    '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="9.5" ry="3.2"/><path d="M12 12l4.2-6.3"/><circle class="f" cx="16.5" cy="5.5" r="2.2"/><circle cx="12" cy="12" r="1"/>',
    '<rect class="f" x="8" y="8" width="8" height="8" rx="1"/><rect x="10.5" y="10.5" width="3" height="3"/><ellipse cx="12" cy="12" rx="11" ry="4.5" transform="rotate(-25 12 12)"/>',
    '<circle class="f" cx="12" cy="12" r="4"/><rect x="10.5" y="1" width="3" height="3"/><rect x="10.5" y="20" width="3" height="3"/><rect x="1" y="10.5" width="3" height="3"/><rect x="20" y="10.5" width="3" height="3"/><path d="M5 5l2 2M17 17l2 2M19 5l-2 2M5 19l2-2"/>',
  ],
  comp: [
    '<circle cx="12" cy="7" r="3.5"/><path d="M7.5 7.5a4.5 4.5 0 0 1 9 0v1.5h-2"/><path class="f" d="M4.5 14h15l2 6.5h-19z"/><path d="M10 17.5h4"/>',
    '<rect class="f" x="4.5" y="1.5" width="15" height="21" rx="1.5"/><path d="M4.5 8.5h15M4.5 15.5h15M7.5 5h5M7.5 12h5M7.5 19h5"/><circle cx="16" cy="5" r=".9"/><circle cx="16" cy="12" r=".9"/><circle cx="16" cy="19" r=".9"/>',
    '<path class="f" d="M2.5 21V7l9.5-4.5L21.5 7v14z"/><path d="M6.5 10h11M6.5 13.5h11M6.5 17h11M1.5 21h21"/>',
    '<path class="f" d="M7 17.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9a4.2 4.2 0 0 1-.5 8.5z"/><path d="M8.5 21.5v-4M12 21.5v-4M15.5 21.5v-4"/>',
    '<path class="f" d="M1.5 20V5.5h5.5V20zM9.25 20V5.5h5.5V20zM17 20V5.5h5.5V20z"/><path d="M3 8.5h2.5M10.75 8.5h2.5M18.5 8.5h2.5M3 11.5h2.5M10.75 11.5h2.5M18.5 11.5h2.5M1 22h22"/>',
    '<path d="M5 5h14v14H5zM12 5v14M5 12h14"/><circle class="f" cx="5" cy="5" r="2.2"/><circle class="f" cx="19" cy="5" r="2.2"/><circle class="f" cx="12" cy="12" r="2.5"/><circle class="f" cx="5" cy="19" r="2.2"/><circle class="f" cx="19" cy="19" r="2.2"/>',
    '<path d="M1.5 4.5c2-1 4-1 6 0s4 1 6 0 4-1 6 0 2.5.8 3 .5"/><rect class="f" x="3.5" y="11" width="17" height="7.5" rx="3.75"/><path d="M8 14.75h8M12 8.5V11M2 22h20"/><circle cx="18.5" cy="8" r=".9"/><circle cx="20" cy="5.5" r=".6"/>',
    '<rect class="f" x="2.5" y="11.5" width="12.5" height="10" rx="1"/><path d="M5.5 15h6.5M5.5 18.5h6.5M18.5 1.5v10M14.2 4l8.6 5M22.8 4l-8.6 5"/>',
    '<rect class="f" x="9" y="9" width="6" height="6" rx="1" transform="rotate(45 12 12)"/><path d="M4 4l4.5 4.5M15.5 15.5L20 20"/><path class="f" d="M1.5 6.5l5-5 3 3-5 5zM14.5 19.5l5-5 3 3-5 5z"/>',
    '<path class="f" d="M1.5 21.5a10.5 10.5 0 0 1 21 0z"/><path d="M7.5 15a4.5 4.5 0 0 1 9 0M12 10.5v-2"/><circle cx="18.5" cy="4.5" r="2.5"/><circle cx="5" cy="19" r=".8"/><circle cx="19" cy="19.5" r="1"/>',
    '<circle cx="12" cy="12" r="10.5" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="7" stroke-dasharray="2 1.8"/><circle class="f" cx="12" cy="12" r="3.5"/>',
    '<circle class="f" cx="12" cy="12" r="9.5"/><path d="M4.5 9h5l2 2h6.5M3.5 14.5h4.5l2-2M14 15h3l2.5 2.5M10 20.5v-3.5l2-1.5"/><circle cx="18" cy="11" r=".9"/><circle cx="12" cy="16" r=".9"/>',
  ],
  ai: [
    '<circle cx="9.5" cy="8" r="3.5"/><path class="f" d="M2.5 21.5a7 7 0 0 1 14 0z"/><path class="f" d="M19 2.5a3 3 0 0 1 1.5 5.6v1.9h-3V8.1A3 3 0 0 1 19 2.5z"/><path d="M17.5 12h3"/>',
    '<path d="M8.5 2.5h7M10 2.5v6.5l-5.2 10.4A1.5 1.5 0 0 0 6.1 21.5h11.8a1.5 1.5 0 0 0 1.3-2.1L14 9V2.5"/><circle class="f" cx="9.5" cy="16.5" r="1.8"/><circle class="f" cx="14.5" cy="17.5" r="1.6"/><circle class="f" cx="12.5" cy="13" r="1.2"/><path d="M9.5 16.5l5 1M12.5 13l2 4.5M12.5 13l-3 3.5"/>',
    '<path class="f" d="M12 4a3 3 0 0 0-5.5 1.5A3 3 0 0 0 4 10a3 3 0 0 0 1 5 3 3 0 0 0 3 4 3 3 0 0 0 4 1z"/><path class="f" d="M12 4a3 3 0 0 1 5.5 1.5A3 3 0 0 1 20 10a3 3 0 0 1-1 5 3 3 0 0 1-3 4 3 3 0 0 1-4 1z"/><path d="M12 4v16M7.5 9.5h2.5M14 13.5h2.5M8 14l2 1M16 8l-2 1.5"/>',
    '<rect class="f" x="2.5" y="12.5" width="6.5" height="5.5" rx="1.6"/><rect class="f" x="15" y="12.5" width="6.5" height="5.5" rx="1.6"/><rect class="f" x="8.75" y="3.5" width="6.5" height="5.5" rx="1.6"/><path d="M12 1.5v2M5.75 10.5v2M18.25 10.5v2M9 15.25h6M12 9v6.25"/><path d="M4.5 21h3M16.5 21h3"/>',
    '<rect class="f" x="4.5" y="7" width="15" height="11.5" rx="3"/><path d="M12 2.5V7M2.5 11.5v3M21.5 11.5v3M9 21.5h6M12 18.5v3"/><circle cx="9.25" cy="12" r="1.4"/><circle cx="14.75" cy="12" r="1.4"/><path d="M9.5 15.5h5"/><circle cx="12" cy="2.5" r="1"/>',
    '<path d="M1.5 12c3-5 7-7.5 10.5-7.5S19.5 7 22.5 12c-3 5-7 7.5-10.5 7.5S4.5 17 1.5 12z"/><circle class="f" cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="1.6"/>',
    '<path class="f" d="M12 22c-4.2 0-6.5-3-6.5-6.2S8.8 10.5 12 10.5s6.5 2.1 6.5 5.3S16.2 22 12 22z"/><path d="M12 10.5V5M12 5c0-2 2-3.3 4.5-3.3 0 2.2-2.2 3.3-4.5 3.3zM12 7.5C10.5 6 9 5.7 7.5 6M9.5 16h5M12 13.5v5"/>',
    '<path d="M12 1.5l9 5.2v10.6L12 22.5l-9-5.2V6.7z"/><path class="f" d="M12 5.5l1.9 4.6L18.5 12l-4.6 1.9L12 18.5l-1.9-4.6L5.5 12l4.6-1.9z"/>',
    '<circle class="f" cx="5.5" cy="6.5" r="3.2"/><circle class="f" cx="18.5" cy="6.5" r="3.2"/><circle class="f" cx="12" cy="18" r="3.2"/><path d="M7.5 9l3 6M16.5 9l-3 6M8.7 6.5h6.6"/><circle cx="12" cy="10.5" r=".9"/>',
    '<path class="f" d="M12 2.5l4.2 2.4v4.9L12 12.2 7.8 9.8V4.9z"/><path d="M7.8 9.8l-4.2 2.4v4.9l4.2 2.4 4.2-2.4v-4.9M16.2 9.8l4.2 2.4v4.9l-4.2 2.4-4.2-2.4"/><circle cx="12" cy="7.4" r="1"/>',
    '<circle class="f" cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c3.3 3.3 3.3 15.7 0 19M12 2.5c-3.3 3.3-3.3 15.7 0 19M4.5 6.5c4.5 2 10.5 2 15 0M4.5 17.5c4.5-2 10.5-2 15 0"/>',
    '<path d="M12 .5v3M12 20.5v3M.5 12h3M20.5 12h3M3.8 3.8l2.1 2.1M18.1 18.1l2.1 2.1M20.2 3.8l-2.1 2.1M5.9 18.1l-2.1 2.1"/><path class="f" d="M5 12c2-3.6 4.5-5.2 7-5.2s5 1.6 7 5.2c-2 3.6-4.5 5.2-7 5.2S7 15.6 5 12z"/><circle cx="12" cy="12" r="2.2"/>',
  ],
  space: [
    '<circle cx="12" cy="10" r="7.5"/><path class="f" d="M7.5 9a4.5 3.2 0 0 1 9 0v1.5a4.5 3.2 0 0 1-9 0z"/><path d="M5.5 16.5l-1.5 6h16l-1.5-6M10 20h4"/>',
    '<path class="f" d="M12 1.5c3.2 3.2 4.2 7.3 4.2 11.5V17H7.8v-4c0-4.2 1-8.3 4.2-11.5z"/><circle cx="12" cy="9.5" r="1.9"/><path d="M7.8 12.5l-3.3 4.2V19h3.3M16.2 12.5l3.3 4.2V19h-3.3M10 19.5l2 3 2-3"/>',
    '<circle class="f" cx="12" cy="12" r="3.5"/><ellipse cx="12" cy="12" rx="10.5" ry="4.2"/><ellipse cx="12" cy="12" rx="4.2" ry="10.5"/><circle cx="21" cy="9.5" r=".9"/><circle cx="9.5" cy="2" r=".9"/>',
    '<circle class="f" cx="12" cy="12" r="3"/><path d="M12 1.5v7.5M12 15v7.5M1.5 12H9M15 12h7.5"/><rect class="f" x="1.5" y="2.5" width="5" height="7"/><rect class="f" x="17.5" y="14.5" width="5" height="7"/><path d="M4 2.5v7M20 14.5v7"/>',
    '<path class="f" d="M2 12l3.5-3.2h13.5L22.5 12 19 15.2H5.5z"/><ellipse cx="11" cy="12" rx="2.2" ry="7.5"/><path d="M2 12h-1M6 12h1.5"/>',
    '<circle class="f" cx="12" cy="17" r="5"/><path d="M12 12V2M8.5 5.5L12 2l3.5 3.5M4.5 9l2 2M19.5 9l-2 2M9.5 8h5" stroke-dasharray="0"/>',
    '<ellipse cx="12" cy="12" rx="10.5" ry="8"/><ellipse cx="12" cy="12" rx="7" ry="5" transform="rotate(15 12 12)"/><ellipse class="f" cx="12" cy="12" rx="3.5" ry="2.5" transform="rotate(30 12 12)"/>',
    '<circle class="f" cx="12" cy="12" r="3.2"/><path d="M12 8.8V3.5M12 15.2v5.3M8.9 10.4L4.3 7.8M15.1 13.6l4.6 2.6M8.9 13.6l-4.6 2.6M15.1 10.4l4.6-2.6"/><circle cx="12" cy="2.5" r="1.3"/><circle cx="12" cy="21.5" r="1.3"/><circle cx="3.4" cy="7.2" r="1.3"/><circle cx="20.6" cy="16.8" r="1.3"/><circle cx="3.4" cy="16.8" r="1.3"/><circle cx="20.6" cy="7.2" r="1.3"/>',
    '<path class="f" d="M9 3.5l1.3 3.2L13.5 8l-3.2 1.3L9 12.5 7.7 9.3 4.5 8l3.2-1.3z"/><path class="f" d="M17 11.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/><path d="M6 16.5l.7 1.6 1.6.7-1.6.7L6 21.1l-.7-1.6-1.6-.7 1.6-.7zM18.5 3v3M17 4.5h3"/>',
    '<path d="M12 12c0-2 3-2 3 0 0 3-5 4-6 1-1.5-4 3-7.2 7-5.2 4.2 2.5 3.4 9.3-2 11.2-6 2.3-11.2-3.1-9.2-8.3"/><path d="M12 12c0 2-3 2-3 0" /><circle class="f" cx="12" cy="12" r="2"/><circle cx="20" cy="4" r=".8"/><circle cx="4" cy="20" r=".8"/>',
    '<path d="M4 6l6 4 6-5 4 7-6 6-8-2zM10 10l4 8M16 5l-2 13" stroke-opacity=".7"/><circle class="f" cx="4" cy="6" r="1.8"/><circle class="f" cx="10" cy="10" r="2"/><circle class="f" cx="16" cy="5" r="1.6"/><circle class="f" cx="20" cy="12" r="1.8"/><circle class="f" cx="14" cy="18" r="2.2"/><circle class="f" cx="6" cy="16" r="1.5"/>',
    '<circle class="f" cx="8.5" cy="9" r="6"/><circle cx="16" cy="14.5" r="6.5"/><circle cx="7.5" cy="18.5" r="3.2"/><circle cx="18.5" cy="4.5" r="2.2"/><circle cx="8.5" cy="9" r="1"/>',
  ],
};
const TAB = { energy: '<path class="f" d="M13.5 1.5L4 14h7l-1.5 8.5L19 10h-7z"/>', dirt: U.dirt[0], ore: U.ore[0], si: U.si[3], chip: U.chip[1], comp: U.comp[1], ai: U.ai[2], space: U.space[1] };

const emojiOnly = typeof location !== 'undefined' && new URLSearchParams(location.search).get('icons') === 'emoji';
const svg = (body, cls) => `<svg class="gi ${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
// unit icon for tab i, unit k (emoji fallback)
export function unitIcon(i, k) {
  const t = TABS[i], body = t && U[t.id] && U[t.id][k];
  return body && !emojiOnly ? svg(body, 'gi-unit') : `<span class="emo">${t ? t.icon : '?'}</span>`;
}
// tab emblem (emoji fallback)
export function tabIcon(i) {
  const t = TABS[i], body = t && TAB[t.id];
  return body && !emojiOnly ? svg(body, 'gi-tab') : `<span class="emo">${t ? t.icon : '?'}</span>`;
}
export const BOLT = svg(TAB.energy, 'gi-bolt');
export const ICON_COUNT = Object.values(U).reduce((a, l) => a + l.length, 0);
// face-down founder card (card-pull reveal)
export const CARD_BACK = `<svg viewBox="0 0 140 230" aria-hidden="true"><defs><linearGradient id="cb-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a1f86"/><stop offset=".55" stop-color="#1b1440"/><stop offset="1" stop-color="#0b0a1a"/></linearGradient><linearGradient id="cb-gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b0"/><stop offset=".5" stop-color="#ffb928"/><stop offset="1" stop-color="#9a4c06"/></linearGradient><pattern id="cb-pt" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 6h12M6 0v12" stroke="#ffffff12"/></pattern></defs>`
  + `<rect x="1.5" y="1.5" width="137" height="227" rx="13" fill="url(#cb-bg)" stroke="url(#cb-gd)" stroke-width="3"/><rect x="9" y="9" width="122" height="212" rx="8" fill="url(#cb-pt)" stroke="#ffcf4a55"/>`
  + `<g transform="translate(70 104)"><circle r="38" fill="#0b0a1a" stroke="url(#cb-gd)" stroke-width="2.5"/><circle r="30" fill="none" stroke="#ffcf4a55" stroke-dasharray="3 4"/><path d="M4-25L-14 4h12l-4 21 20-31H2z" fill="url(#cb-gd)"/></g>`
  + `<text x="70" y="180" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="800" font-size="12" letter-spacing="2" fill="url(#cb-gd)">DIRT→AI</text></svg>`;
