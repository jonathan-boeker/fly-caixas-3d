// Empacotamento automático por "prateleiras" (shelf packing):
// as caixas vão sendo encaixadas uma sobre outra, da esquerda para
// direita, e quando a prateleira enche, sobe para a próxima fileira.

/**
 * Tenta encaixar todas as caixas dentro de um espaço (W x H x D).
 * @param {{w:number,h:number,d:number}} space espaço interno da caixa principal
 * @param {Array<{w:number,h:number,d:number}>} boxes caixas menores (serão ordenadas)
 * @returns {Array<{x:number,y:number,z:number,box:object}>} posições ou null se não couber
 */
export function packBoxes(space, boxes) {
  const gap = 0.08; // folga entre caixas
  // Ordena pela maior área frontal primeiro -> encaixe melhor
  const items = boxes
    .map((b, i) => ({ ...b, id: i }))
    .sort((a, b) => b.w * b.h - a.w * a.h);

  const placed = [];
  let shelfY = 0; // posição Y (base) da prateleira atual
  let cursorX = 0; // posição X do cursor na prateleira atual
  let shelfHeight = 0; // altura da prateleira atual

  for (const it of items) {
    const w = it.w + gap * 2;
    const h = it.h + gap * 2;
    const d = Math.min(it.d, space.d);

    if (h > space.h) return null; // caixa maior que a principal em altura
    if (w > space.w) return null; // caixa mais larga que a principal

    // Se não cabe mais na prateleira, sobe para a próxima
    if (cursorX + w > space.w) {
      shelfY += shelfHeight + gap;
      cursorX = 0;
      shelfHeight = 0;
    }
    if (shelfY + h > space.h) return null; // estourou a altura

    placed.push({
      x: -space.w / 2 + gap + cursorX + w / 2,
      y: -space.h / 2 + shelfY + gap + h / 2,
      z: 0,
      box: it,
    });

    cursorX += w;
    shelfHeight = Math.max(shelfHeight, h);
  }
  return placed;
}