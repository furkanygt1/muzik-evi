// İnce çizgili, tek renk simgeler (24×24). Harita ve menüde emoji yerine kullanılır.
const P = {
  mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  disco: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3.2 3.4 3.2 13.6 0 17M12 3.5c-3.2 3.4-3.2 13.6 0 17M5.2 7.5h13.6M5.2 16.5h13.6"/>',
  tulip: '<path d="M12 21v-8.5M12 12.5c-3.8 0-6-2.9-6-7.2 2.1.2 4.3 1.3 6 3.2 1.7-1.9 3.9-3 6-3.2 0 4.3-2.2 7.2-6 7.2zM12 8.5V4"/><path d="M7.5 17.5c2.4 0 4.5 1.4 4.5 3.5M16.5 17.5c-2.4 0-4.5 1.4-4.5 3.5"/>',
  guitar: '<path d="M14 10l6.5-6.5M18.5 2.5l3 3"/><path d="M11.5 8.5c-1.2-.9-3.6-.6-5 .8-1 1-1 2.2-1.6 3-.6.8-2.4 1-2.4 3.2 0 3 3 6 6 6 2.2 0 2.4-1.8 3.2-2.4.8-.6 2-.6 3-1.6 1.4-1.4 1.7-3.8.8-5z"/><circle cx="9" cy="15" r="1.6"/>',
  bolt: '<path d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5z"/>',
  vinyl: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><path d="M12 6.5A5.5 5.5 0 0 1 17.5 12M6.5 12A5.5 5.5 0 0 0 12 17.5"/>',
  notes: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/><path d="M9 9.5l11-2"/>',
  home: '<path d="M3.5 11 12 3.5l8.5 7.5M5.5 9.5V20.5h13V9.5M10 20.5v-5.5h4v5.5"/>',
  tree: '<path d="M12 21.5V15M12 15c-3.9 0-6.5-2.4-6.5-5.6a6.5 6.5 0 0 1 13 0C18.5 12.6 15.9 15 12 15zM9 21.5h6"/>',
  stadium: '<ellipse cx="12" cy="14" rx="9.5" ry="5.5"/><ellipse cx="12" cy="14" rx="4.5" ry="2.2"/><path d="M4 11V5.5M20 11V5.5M2.5 4.5h3M18.5 4.5h3"/>',
  film: '<rect x="3" y="9" width="18" height="11.5" rx="2"/><path d="M3 9l1.6-4.8 15.8 2.4L20 9M8.6 4.9 7.5 9M14.2 5.7 13 9"/>',
  stage: '<path d="M2.5 20.5h19M4 20.5V16h16v4.5M7 16l3.4-9.5M17 16l-3.4-9.5"/><circle cx="12" cy="4.5" r="2"/>',
  map: '<path d="M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2zM9 4.5v13M15 6.5v13"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.9 3.1-6 6.5-6s5.9 2.1 6.5 6M15.5 4.6a3.5 3.5 0 0 1 0 6.8M17.6 14.2c2.1.7 3.5 2.7 3.9 5.8"/>',
  chat: '<path d="M4 5h16v11H10l-6 4.5z"/>',
  shirt: '<path d="M8.5 3.5 3.5 6l2 5 2-1v10.5h9V10l2 1 2-5-5-2.5c-.7 1.6-2 2.5-3.5 2.5S9.2 5.1 8.5 3.5z"/>',
  tv: '<rect x="2.5" y="5" width="19" height="13" rx="2"/><path d="M8 21h8M9 2.5l3 2.5 3-2.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
};
export const svg = (k, size = 24, sw = 1.8) => `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || ''}</svg>`;
export const AREA_ICON = { hiphop: 'mic', neon: 'disco', anadolu: 'tulip', istanbul: 'guitar', rock: 'bolt', plak: 'vinyl', caz: 'notes', home: 'home', park: 'tree', arena: 'stadium', cinema: 'film', concert: 'stage', street: 'map' };
