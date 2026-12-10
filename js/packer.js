// Empacotamento automático por "prateleiras" (shelf packing).
//
// Convenção de coordenadas: a base da caixa principal fica em y = 0
// (a caixa principal é renderizada com a base no chão), então as
// caixas menores também usam y = 0 como base.

export const GAP = 0.08; // folga entre caixas

/**
 * Gera as 6 orientações possíveis de uma caixa (permutações de w,h,d).
 * @param {{w:number,h:number,d:number}} box
 * @returns {Array<{w:number,h:number,d:number}>}
 */
export function orientationsOf(box) {
  const [w, h, d] = [box.w, box.h, box.d];
  return [
    { w, h, d },
    { w, d, h },
    { h, w, d },
    { h, d, w },
    { d, w, h },
    { d, h, w },
  ];
}

/**
 * Empacotamento "best-effort": encaixa o que couber e separa o resto.
 * @param {{w:number,h:number,d:number}} space espaço interno da caixa principal
 * @param {Array<{w:number,h:number,d:number}>} items itens (com dimensões já efetivas)
 * @returns {{placed:Array<{x:number,y:number,z:number,box:object}>, unplaced:Array<object>}}
 */
export function packBestEffort(space, items) {
  const gap = GAP;
  const sorted = items
    .map((it, i) => ({ ...it, id: i }))
    .sort((a, b) => b.w * b.h - a.w * a.h);

  const placed = [];
  const unplaced = [];
  let shelfY = 0; // base (y) da prateleira atual
  let cursorX = 0; // cursor horizontal na prateleira atual
  let shelfHeight = 0; // altura da prateleira atual

  for (const it of sorted) {
    const w = it.w + gap * 2;
    const h = it.h + gap * 2;

    if (h > space.h || w > space.w) {
      unplaced.push(it);
      continue;
    }

    // Se não cabe mais na prateleira, sobe para a próxima
    if (cursorX + w > space.w) {
      shelfY += shelfHeight + gap;
      cursorX = 0;
      shelfHeight = 0;
    }
    if (shelfY + h > space.h) {
      unplaced.push(it);
      continue;
    }

    placed.push({
      x: -space.w / 2 + gap + cursorX + w / 2,
      y: shelfY + gap + h / 2,
      z: 0,
      box: it,
    });

    cursorX += w;
    shelfHeight = Math.max(shelfHeight, h);
  }
  return { placed, unplaced };
}

/**
 * Organiza todas as caixas da melhor forma dentro do espaço:
 * 1) tenta a orientação original de cada caixa;
 * 2) se sobrar caixa, tenta trocar a orientação de uma caixa por vez
 *    (em pé, de lado, de cabeça para baixo...);
 * 3) se ainda sobrar, tenta pares de trocas simples;
 * 4) o que não couber em nenhuma tentativa fica de fora (unplaced).
 *
 * @param {{w:number,h:number,d:number}} space espaço interno da caixa principal
 * @param {Array<object>} boxes caixas (cada uma precisa de w, h, d)
 * @returns {{placed:Array<{x:number,y:number,z:number,box:object,dims:object}>, unplaced:Array<object>}}
 */
export function organizeBoxes(space, boxes) {
  if (!boxes.length) return { placed: [], unplaced: [] };

  // Permutações de orientações por caixa
  const orients = boxes.map(b => orientationsOf(b));

  // ordem base: maior área frontal primeiro
  const baseOrder = boxes
    .map((b, i) => ({ i, area: b.w * b.h }))
    .sort((a, b) => b.area - a.area)
    .map(x => x.i);

  // Tenta uma configuração: `orient`[i] é o índice da orientação da caixa i
  function tryConfig(orient) {
    const items = baseOrder.map(i => {
      const o = orients[i][orient[i]];
      return { w: o.w, h: o.h, d: o.d, box: boxes[i], boxIndex: i };
    });
    const res = packBestEffort(space, items);
    return { orient: [...orient], result: res };
  }

  // 1) orientação original de todas
  let best = tryConfig(orients.map((_, i) => 0));
  if (!best.result.unplaced.length) {
    return best.result;
  }

  // 2) trocar a orientação de uma caixa por vez
  const n = boxes.length;
  for (let i = 0; i < n; i++) {
    for (let o = 1; o < orients[i].length; o++) {
      const orient = orients.map((_, k) => 0);
      orient[i] = o;
      const cand = tryConfig(orient);
      if (cand.result.unplaced.length < best.result.unplaced.length) {
        best = cand;
      }
    }
  }
  if (!best.result.unplaced.length) return best.result;

  // 3) trocar a orientação de dois caixa por vez (busca limitada)
  let improved = true;
  let guard = 0;
  while (improved && guard++ < 50) {
    improved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        for (let oi = 1; oi < orients[i].length; oi++) {
          for (let oj = 1; oj < orients[j].length; oj++) {
            const orient = best.orient.slice();
            orient[i] = oi;
            orient[j] = oj;
            const cand = tryConfig(orient);
            if (cand.result.unplaced.length < best.result.unplaced.length) {
              best = cand;
              improved = true;
            }
          }
        }
      }
    }
  }

  return best.result;
}
