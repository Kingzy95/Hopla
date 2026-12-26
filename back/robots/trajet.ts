// Décodage des tracés d'itinéraire.

export const decoder = (s: string): [number, number][] => {
  const out: [number, number][] = [];
  let i = 0;
  let y = 0;
  let x = 0;
  const n = () => {
    let r = 0;
    let d = 0;
    let b;
    do {
      b = s.charCodeAt(i++) - 63;
      r |= (b & 31) << d;
      d += 5;
    } while (b >= 32);
    return r & 1 ? ~(r >> 1) : r >> 1;
  };
  while (i < s.length) {
    y += n();
    x += n();
    out.push([x / 1e5, y / 1e5]);
  }
  return out;
};
