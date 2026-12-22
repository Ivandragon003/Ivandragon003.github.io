/** posizioni di una piccola rete: strati di nodi collegati, in un riquadro 1 x 0,6 */
const L = [5, 8, 8, 6, 3]
export const nodes = L.map((n, i) => Array.from({ length: n }, (_, j) => [i / (L.length - 1) - 0.5, ((j + 0.5) / n - 0.5) * (0.24 + n * 0.045), Math.sin(i * 2.1 + j * 1.7) * 0.09] as [number, number, number]))
export const links: [number[], number[]][] = nodes.slice(0, -1).flatMap((a, i) => a.flatMap((p) => nodes[i + 1].map((q) => [p, q] as [number[], number[]])))
