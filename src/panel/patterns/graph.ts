// The directed graph BFS and DFS both run on, so their visit orders can be compared.
export const NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'] as const;
export type Name = (typeof NAMES)[number];
export const POS: Record<Name, [number, number]> = { A: [210, 26], B: [120, 86], C: [210, 86], D: [298, 86], E: [84, 146], F: [156, 146], G: [210, 146], H: [266, 146], I: [330, 146] };
export const ADJ: Record<Name, Name[]> = { A: ['B', 'C', 'D'], B: ['E', 'F'], C: ['F', 'G'], D: ['H', 'I'], E: [], F: [], G: [], H: [], I: [] };
export const R = 15;
