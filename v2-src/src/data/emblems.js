// Harita rozetleri: her mekânın kendi tarzı (garaj grafitisi, neon, kilim, İstanbul silueti, tuğla mahzen,
// plak-kahve tentesi, art deco caz, ev, park, stadyum, perde, konser kabuğu). 64×64, kendi içinde kırpılır.
const B = {
  hiphop: `<rect width="64" height="64" fill="#2a2a30"/><g fill="#3a3a42"><circle cx="9" cy="10" r="1"/><circle cx="52" cy="8" r="1.3"/><circle cx="56" cy="50" r="1"/><circle cx="7" cy="48" r="1.2"/></g>
    <path d="M5 44c7-4 11 3 18-1s10-7 18-3 12 4 18 0" stroke="#ff3d6e" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <circle cx="32" cy="27" r="15.5" fill="#ffb703"/><path d="M21 37v9M29.5 41v13M40.5 39v7M45 34v5" stroke="#ffb703" stroke-width="3" stroke-linecap="round"/>
    <rect x="27" y="13.5" width="10" height="17" rx="5" fill="#1b1b1f"/><path d="M29 18h6M29 22h6M29 26h6" stroke="#ffb703" stroke-width="1.1"/>
    <path d="M23.5 25.5a8.5 8.5 0 0 0 17 0M32 34.5v5" stroke="#1b1b1f" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  neon: `<defs><radialGradient id="e_nb" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#bdb6dc"/><stop offset="1" stop-color="#3f3a5c"/></radialGradient><filter id="e_ng" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.8"/></filter></defs>
    <rect width="64" height="64" fill="#120d1e"/><circle cx="32" cy="32" r="23" stroke="#ff3df2" stroke-width="3.4" fill="none" filter="url(#e_ng)"/><circle cx="32" cy="32" r="23" stroke="#ffc6fb" stroke-width="1.3" fill="none"/>
    <path d="M32 9v12" stroke="#8d86ad" stroke-width="1.2"/><circle cx="32" cy="34" r="13" fill="url(#e_nb)"/>
    <g stroke="#2a2440" stroke-width=".9" opacity=".75" fill="none"><path d="M19 34h26M20.3 28h23.4M20.3 40h23.4M24 23.6h16M24 44.4h16M32 21v26M26.2 22.4c-3 7-3 16.2 0 23.2M37.8 22.4c3 7 3 16.2 0 23.2"/></g>
    <path d="M49 13l1.3 3.2 3.2 1.3-3.2 1.3L49 22l-1.3-3.2-3.2-1.3 3.2-1.3zM14 44l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#3de0ff"/>`,
  anadolu: `<rect width="64" height="64" fill="#9e2a2b"/><rect x="6" y="6" width="52" height="52" rx="8" fill="none" stroke="#e9c46a" stroke-width="1.4" stroke-dasharray="3 2.4"/>
    <path d="M11 11h7l-7 7zM53 11h-7l7 7zM11 53h7l-7-7zM53 53h-7l7-7z" fill="#e9c46a"/>
    <path d="M32 9 54 32 32 55 10 32z" fill="#e76f51"/><path d="M32 15.5 48.5 32 32 48.5 15.5 32z" fill="#335c67"/>
    <path d="M32 15.5v6M32 42.5v6M15.5 32h6M42.5 32h6" stroke="#e9c46a" stroke-width="1.6"/><path d="M32 22.5 41.5 32 32 41.5 22.5 32z" fill="#e9c46a"/>
    <path d="M32 39v-5.5M32 33.5c-2.8 0-4.3-2.1-4.3-5.3 1.6.2 3.2 1 4.3 2.4 1.1-1.4 2.7-2.2 4.3-2.4 0 3.2-1.5 5.3-4.3 5.3z" fill="#9e2a2b"/>`,
  istanbul: `<defs><linearGradient id="e_is" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1030"/><stop offset=".55" stop-color="#e63946"/><stop offset="1" stop-color="#ffb26b"/></linearGradient></defs>
    <rect width="64" height="64" fill="url(#e_is)"/><circle cx="43" cy="33" r="9.5" fill="#ffd166" opacity=".92"/>
    <path d="M0 47h8v-5h3V31l2-2v-4l1.6-6 1.6 6v4l2 2v11h4v-3.5c0-4.2 3.2-7.5 7.3-7.5s7.3 3.3 7.3 7.5V42h2V26.5l1.1-4.5 1.1 4.5V47h3V30l1-4 1 4v17h10v17H0z" fill="#1a0a18"/>
    <path d="M7 53h12M25 57h15M45 53h11" stroke="#ffd166" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>`,
  rock: `<defs><linearGradient id="e_rk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d9ff"/><stop offset=".45" stop-color="#b46cff"/><stop offset="1" stop-color="#5a189a"/></linearGradient></defs>
    <rect width="64" height="64" fill="#1c1820"/><g stroke="#2f2934" stroke-width="1.1"><path d="M0 16h64M0 30h64M0 44h64M14 0v16M34 0v16M54 0v16M24 16v14M44 16v14M14 30v14M34 30v14M54 30v14M24 44v20M44 44v20"/></g>
    <circle cx="32" cy="32" r="19" fill="#9d4edd" opacity=".18"/>
    <path d="M37 7 18 35.5h12.5L25 57l21.5-30.5H34.5z" fill="url(#e_rk)" stroke="#100b14" stroke-width="2" stroke-linejoin="round"/>
    <path d="M9 52c0-4.5 3.4-5.5 2.2-10 3.4 2.2 4.6 5.6 3.4 10zM51 52c0-4.5 3.4-5.5 2.2-10 3.4 2.2 4.6 5.6 3.4 10z" fill="#ff7b2e"/><path d="M10.6 52c0-2 1.3-2.6 1-4.4 1.4 1 1.8 2.4 1.4 4.4zM52.6 52c0-2 1.3-2.6 1-4.4 1.4 1 1.8 2.4 1.4 4.4z" fill="#ffd166"/>`,
  plak: `<rect width="64" height="64" fill="#f1e6d2"/><rect width="64" height="15" fill="#2a9d8f"/><path d="M8 0h8v15H8zM24 0h8v15h-8zM40 0h8v15h-8zM56 0h8v15h-8z" fill="#fff"/>
    <path d="M0 15q4 6 8 0q4 6 8 0q4 6 8 0q4 6 8 0q4 6 8 0q4 6 8 0q4 6 8 0q4 6 8 0z" fill="#21867a"/>
    <ellipse cx="32" cy="51" rx="21" ry="6" fill="#111"/><ellipse cx="32" cy="51" rx="15" ry="4.2" fill="none" stroke="#2a2a2a" stroke-width=".8"/><ellipse cx="32" cy="51" rx="6" ry="1.8" fill="#e63946"/>
    <path d="M20 31h23v6.5a11.5 11.5 0 0 1-23 0z" fill="#fff" stroke="#3a2a1e" stroke-width="2"/><path d="M43 33h2.6a4.2 4.2 0 0 1 0 8.4H42" stroke="#3a2a1e" stroke-width="2" fill="none"/>
    <ellipse cx="31.5" cy="31" rx="11.5" ry="2.1" fill="#6b3f22"/><path d="M27 27c-2.2-3.2 2.2-4.2 0-7.5M34 27c-2.2-3.2 2.2-4.2 0-7.5" stroke="#9a8a78" stroke-width="1.7" fill="none" stroke-linecap="round"/>`,
  caz: `<defs><linearGradient id="e_cz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d58e"/><stop offset="1" stop-color="#b8892f"/></linearGradient></defs>
    <rect width="64" height="64" fill="#231a14"/><g stroke="#d4a373" stroke-width="1.1" opacity=".5"><path d="M32 62V28M32 62 12 32M32 62 52 32M32 62 3 44M32 62 61 44M32 62 21 26M32 62 43 26"/></g>
    <path d="M9 62a23 23 0 0 1 46 0" stroke="url(#e_cz)" stroke-width="2" fill="none"/><path d="M15 62a17 17 0 0 1 34 0" stroke="#d4a373" stroke-width="1" fill="none" opacity=".7"/>
    <path d="M38.5 9c2 0 3 1.5 3 3v23.5c0 9.3-5.2 15.5-12.3 15.5-5.2 0-9.2-3.2-9.2-8.3 0-3.2 2.2-5.2 5.2-5.2h3.3v3.2h-2.2c-1.6 0-2.6 1-2.6 2.3 0 2.6 2.4 4.1 5.3 4.1 4.7 0 7.6-4.1 7.6-10.3V12.5h-3V9z" fill="url(#e_cz)"/>
    <g fill="#231a14"><circle cx="39" cy="18" r="1.3"/><circle cx="39" cy="24" r="1.3"/><circle cx="39" cy="30" r="1.3"/></g><path d="M35.5 9.5 30 6" stroke="url(#e_cz)" stroke-width="2.4" stroke-linecap="round"/>`,
  home: `<rect width="64" height="64" fill="#2c2140"/><circle cx="49" cy="14" r="5" fill="#ffe8b0"/><circle cx="51.2" cy="12.4" r="4.4" fill="#2c2140"/>
    <rect y="53" width="64" height="11" fill="#3f6b3a"/><path d="M11 54V33L32 15.5 53 33v21z" fill="#f1e3c6"/><rect x="41" y="16" width="5" height="10" fill="#7a2e1e"/>
    <path d="M7 35 32 13.5 57 35" stroke="#b5482a" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="16.5" y="35" width="11" height="10" rx="1.5" fill="#ffc85a"/><path d="M22 35v10M16.5 40h11" stroke="#b07a2a" stroke-width="1.2"/>
    <rect x="34" y="37" width="10.5" height="17" rx="1.5" fill="#7a4d2c"/><circle cx="41.8" cy="46" r="1" fill="#ffd166"/><path d="M45 22c2-2 0-4 2-6" stroke="#ffffff55" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
  park: `<rect width="64" height="64" fill="#1f3b33"/><g fill="#fff1c1"><circle cx="8" cy="9" r=".9"/><circle cx="57" cy="7" r="1"/><circle cx="36" cy="6" r=".8"/></g>
    <rect y="50" width="64" height="14" fill="#2d5a27"/><rect x="20.5" y="33" width="3.4" height="18" fill="#5a3a1e"/>
    <circle cx="22" cy="24" r="12.5" fill="#52b788"/><circle cx="13" cy="31" r="8" fill="#40916c"/><circle cx="31" cy="31" r="8" fill="#2d6a4f"/>
    <g fill="#ffe7a3"><circle cx="17" cy="21" r="1.2"/><circle cx="26" cy="18" r="1.2"/><circle cx="29" cy="27" r="1.2"/><circle cx="12" cy="30" r="1.2"/><circle cx="21" cy="30" r="1.2"/></g>
    <ellipse cx="46" cy="51" rx="11.5" ry="3.6" fill="#b8b0a0"/><ellipse cx="46" cy="50" rx="8.5" ry="2.2" fill="#4cc9f0"/><path d="M46 50V37" stroke="#b8b0a0" stroke-width="2.6"/>
    <path d="M46 37c-4.2 0-7.2 4-7.2 9.5M46 37c4.2 0 7.2 4 7.2 9.5M46 37v-4" stroke="#9be7ff" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  arena: `<rect width="64" height="64" fill="#0b1626"/><path d="M10 13 21 42H1zM54 13l9 29H45z" fill="#fff6d8" opacity=".12"/>
    <path d="M10 32V12M54 32V12" stroke="#6b7a90" stroke-width="2"/><rect x="5.5" y="8" width="9" height="5" rx="1" fill="#fffbe0"/><rect x="49.5" y="8" width="9" height="5" rx="1" fill="#fffbe0"/>
    <ellipse cx="32" cy="43" rx="28" ry="14" fill="#1d3557"/><ellipse cx="32" cy="42" rx="23" ry="11" fill="#457b9d"/><ellipse cx="32" cy="41.2" rx="18" ry="8" fill="#a8c5da"/>
    <ellipse cx="32" cy="41" rx="14" ry="5.8" fill="#3f8f3a"/><path d="M32 35.2v11.6" stroke="#e8f5e0" stroke-width=".8"/><ellipse cx="32" cy="41" rx="2.6" ry="1.1" fill="none" stroke="#e8f5e0" stroke-width=".8"/>
    <g><circle cx="11" cy="44" r="1.2" fill="#e63946"/><circle cx="16" cy="50" r="1.2" fill="#ffd166"/><circle cx="25" cy="53.5" r="1.2" fill="#fff"/><circle cx="39" cy="53.5" r="1.2" fill="#ff8fab"/><circle cx="48" cy="50" r="1.2" fill="#06d6a0"/><circle cx="53" cy="44" r="1.2" fill="#ffd166"/><circle cx="20" cy="33" r="1.1" fill="#fff"/><circle cx="44" cy="33" r="1.1" fill="#e63946"/></g>
    <rect x="27" y="34.5" width="10" height="2.4" rx="1" fill="#4cc9f0"/>`,
  cinema: `<rect width="64" height="64" fill="#1a0d0d"/><path d="M32 64 14 36h36z" fill="#fff6d8" opacity=".1"/>
    <rect x="15" y="15" width="34" height="21" rx="2" fill="#fff4d6"/><path d="M28.5 20.5v10l9-5z" fill="#e63946"/>
    <path d="M0 0h16c-2.4 11-2.4 32 4.6 54H0zM64 0H48c2.4 11 2.4 32-4.6 54H64z" fill="#9b2226"/><path d="M6 4c0 17 1.2 33 4.6 48M58 4c0 17-1.2 33-4.6 48" stroke="#6a1015" stroke-width="1.6" fill="none"/>
    <path d="M0 0h64v8q-5.3 4.4-10.7 0q-5.3 4.4-10.6 0q-5.4 4.4-10.7 0q-5.3 4.4-10.7 0q-5.3 4.4-10.6 0Q5.4 12.4 0 8z" fill="#ae2012"/>
    <g fill="#ffd166"><circle cx="5" cy="4" r="1.1"/><circle cx="16" cy="4" r="1.1"/><circle cx="27" cy="4" r="1.1"/><circle cx="38" cy="4" r="1.1"/><circle cx="49" cy="4" r="1.1"/><circle cx="60" cy="4" r="1.1"/></g>
    <path d="M13 57a4.5 4.5 0 0 1 9 0v7h-9zM24 57a4.5 4.5 0 0 1 9 0v7h-9zM35 57a4.5 4.5 0 0 1 9 0v7h-9zM46 57a4.5 4.5 0 0 1 9 0v7h-9z" fill="#3a0d10"/>`,
  concert: `<defs><linearGradient id="e_co" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1340"/><stop offset=".7" stop-color="#a1456b"/><stop offset="1" stop-color="#ff8a5c"/></linearGradient></defs>
    <rect width="64" height="64" fill="url(#e_co)"/><g fill="#fff"><circle cx="8" cy="8" r=".9"/><circle cx="56" cy="11" r="1"/><circle cx="31" cy="5" r=".8"/></g>
    <path d="M21 6 10 42h9zM43 6l11 36h-9z" fill="#ffd166" opacity=".22"/>
    <path d="M11 45a21 21 0 0 1 42 0z" fill="#f5ebe0"/><path d="M17.5 45a14.5 14.5 0 0 1 29 0z" fill="#ffb27a"/>
    <g fill="#fff6c8"><circle cx="13" cy="37" r="1"/><circle cx="17" cy="30" r="1"/><circle cx="23.5" cy="25.5" r="1"/><circle cx="32" cy="24" r="1"/><circle cx="40.5" cy="25.5" r="1"/><circle cx="47" cy="30" r="1"/><circle cx="51" cy="37" r="1"/></g>
    <rect x="9" y="45" width="46" height="4" fill="#6b4a2e"/><path d="M27 45v-7M32 45v-9M37 45v-7" stroke="#2a1708" stroke-width="2" stroke-linecap="round"/>
    <path d="M0 64v-9c3-2 5 0 7-2l1-5 1.6 5c2 1 4-1 6 1 2-2 4-1 6-2l1-6 1.4 6c2 1 4 0 6 2 2-2 5-1 7-2l1.2-5 1.3 5c2 1 4 0 6 2 2-1 4-2 7 0V64z" fill="#120a1e"/>`,
};
export const emblem = (k, size = 50) => `<svg class="emb" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><defs><clipPath id="ec_${k}"><rect width="64" height="64" rx="15"/></clipPath></defs><g clip-path="url(#ec_${k})">${B[k] || ''}</g><rect x=".75" y=".75" width="62.5" height="62.5" rx="14.5" fill="none" stroke="#ffffff30" stroke-width="1.5"/></svg>`;
