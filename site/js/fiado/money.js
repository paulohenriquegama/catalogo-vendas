// Dinheiro do fiado: sempre centavos inteiros nas contas; texto só na tela (§5.11.3).
import { readPrice } from '../admin/editor.js';

/** "1.234,50" → 123450. Devolve '' (vazio) ou null (inválido ou zero), como readPrice. */
export function readMoney(texto) {
  const n = readPrice(String(texto ?? ''));
  return n === '' || n === null ? n : Math.round(n * 100);
}

/** 123450 → "R$ 1.234,50" (espaço comum, não o espaço inseparável do Intl). */
export function fmtMoney(centavos) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(centavos / 100).replace(/ /g, ' ');
}

/** 123450 → "1234,50", para preencher campos de formulário. */
export const moneyField = centavos => (centavos / 100).toFixed(2).replace('.', ',');
