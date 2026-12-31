// 5 décimales pour le forex, 3 pour les paires en yen, 2 sinon
export const price = (n: number) => n.toFixed(n < 20 ? 5 : n < 500 ? 3 : 2)