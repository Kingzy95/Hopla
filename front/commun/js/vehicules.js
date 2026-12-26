// Dessins des véhicules : de profil dans les listes, vus de dessus sur la carte.
const roue = (x, r = 8) =>
  `<circle cx="${x}" cy="44" r="${r}" fill="#2d1032"/><circle cx="${x}" cy="44" r="${r / 2.5}" fill="#f7e9ec"/>`;
const PROFIL = {
  moto: `${roue(22, 9)}${roue(74, 9)}<path d="M22 44L36 28H58L74 44M58 28L52 14" fill="none" stroke="#b8321f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 25H42Q46 25 46 30L32 33Q22 32 14 25Z" fill="#54305c"/><path d="M38 28Q48 16 60 24L56 34H42Z" fill="#ff5f45"/><path d="M46 13H56" stroke="#54305c" stroke-width="4" stroke-linecap="round"/><circle cx="64" cy="23" r="4" fill="#ffd9a0"/>`,
  hop: `<path d="M8 43V31Q9 26 18 25L29 12Q31 10 35 10H58Q62 10 65 13L75 25Q87 27 88 34V43Z" fill="#8a3a8f"/><path d="M8 37H88V43H8Z" fill="#63236a"/><path d="M25 25L34 14H46V25ZM50 14H58L67 25H50Z" fill="#d5f0f7"/><path d="M83 30h5v4h-5z" fill="#ffd9a0"/>${roue(25)}${roue(71)}`,
  confort: `<path d="M5 43V29Q6 24 14 23L24 10Q26 8 30 8H62Q66 8 69 11L78 23Q91 25 92 32V43Z" fill="#54305c"/><path d="M5 36H92V43H5Z" fill="#391d40"/><path d="M21 23L29 12H44V23ZM48 12H62L71 23H48Z" fill="#ffd9cf"/><path d="M86 28h6v4h-6z" fill="#ffd9a0"/>${roue(24, 9)}${roue(73, 9)}`,
  tribu: `<path d="M6 43V13Q6 8 12 8H66Q71 8 74 12L84 26Q91 28 91 34V43Z" fill="#2c9ab8"/><path d="M6 36H91V43H6Z" fill="#1b7690"/><path d="M13 14H29V25H13ZM33 14H49V25H33ZM53 14H66L75 25H53Z" fill="#e6f8fb"/>${roue(25)}${roue(73)}`,
};
export const profil = k =>
  `<svg viewBox="0 0 97 54" width="100%" aria-hidden="true"><ellipse cx="48" cy="52" rx="43" ry="2" fill="var(--line)"/>${PROFIL[k]}</svg>`;
const PEINT = { moto: '#ff5f45', hop: '#8a3a8f', confort: '#54305c', tribu: '#2c9ab8' };
export const dessus = k => {
  const [l, h] = k === 'moto' ? [10, 28] : k === 'tribu' ? [21, 42] : [20, 37];
  return `<svg width="44" height="52" viewBox="-22 -26 44 52" aria-hidden="true"><rect x="${-l / 2 + 2}" y="${-h / 2 + 3}" width="${l}" height="${h}" rx="7" fill="#2d1032" opacity=".25"/><rect x="${-l / 2}" y="${-h / 2}" width="${l}" height="${h}" rx="7" fill="${PEINT[k]}" stroke="#fff" stroke-width="3"/><rect x="${-l / 2 + 3}" y="${-h * 0.25}" width="${l - 6}" height="${k === 'moto' ? 4 : 7}" rx="2" fill="#e6f8fb"/>${k === 'moto' ? '' : `<rect x="${-l / 2 + 4}" y="${h * 0.28}" width="${l - 8}" height="4" rx="2" fill="#e6f8fb"/>`}</svg>`;
};
