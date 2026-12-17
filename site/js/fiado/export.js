// Saídas do fiado (E11, §5.11.7): planilhas CSV e mensagem de cobrança. Sem DOM, só texto.
import { fmtMoney } from './money.js';
import * as L from './ledger.js';

const dmy = iso => iso ? iso.split('-').reverse().join('/') : '';
const reais = c => (c / 100).toFixed(2).replace('.', ','); // 12000 → "120,00" (sem R$, para o Excel somar)
const FORMAS = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão', outro: 'Outro' };

/** Campo de texto do CSV: aspas quando preciso e sem fórmula (= + - @ no começo viram texto). */
function campo(v) {
  let t = String(v ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t]/.test(t)) t = `'${t}`;
  return /[;"]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

// BOM no começo: sem ele o Excel lê o arquivo como ANSI e estraga os acentos.
const montar = linhas => '﻿' + linhas.join('\r\n') + '\r\n';

const SITUACAO = { paga: 'Paga', parcial: 'Parcial', aberto: 'Em aberto', cancelada: 'Cancelada' };

/** Uma linha por venda: data, cliente, itens, total, pago, saldo, vencimento, situação. */
export function csvVendas(db, hoje = L.hojeISO()) {
  const nomes = new Map(db.clientes.map(c => [c.id, c.nome]));
  const todas = db.clientes.flatMap(c => L.situacaoVendas(db, c.id, hoje))
    .concat(db.vendas.filter(v => !nomes.has(v.cliente)).map(venda => ({ venda, pago: 0, falta: venda.cancelada ? 0 : venda.total, situacao: venda.cancelada ? 'cancelada' : 'aberto', vencida: false })))
    .sort((a, b) => (a.venda.data + a.venda.criado).localeCompare(b.venda.data + b.venda.criado));
  const cab = ['Data', 'Cliente', 'Itens', 'Total (R$)', 'Pago (R$)', 'Saldo (R$)', 'Vencimento', 'Situação'];
  return montar([cab.join(';'), ...todas.map(({ venda: v, pago, falta, situacao, vencida }) => [
    campo(dmy(v.data)), campo(nomes.get(v.cliente) ?? '(cliente removido)'),
    campo(v.itens.map(i => `${i.qtd}x ${i.nome}`).join(' + ')),
    reais(v.total), reais(pago), reais(falta), campo(dmy(v.vencimento)),
    campo(SITUACAO[situacao] + (vencida ? ' (vencida)' : '')),
  ].join(';'))]);
}

/** Uma linha por pagamento: data, cliente, valor, forma, observação, situação. */
export function csvPagamentos(db) {
  const nomes = new Map(db.clientes.map(c => [c.id, c.nome]));
  const lista = db.pagamentos.slice().sort((a, b) => (a.data + a.criado).localeCompare(b.data + b.criado));
  const cab = ['Data', 'Cliente', 'Valor (R$)', 'Forma', 'Observação', 'Situação'];
  return montar([cab.join(';'), ...lista.map(p => [
    campo(dmy(p.data)), campo(nomes.get(p.cliente) ?? '(cliente removido)'), reais(p.valor),
    campo(FORMAS[p.forma] || p.forma), campo(p.obs), p.cancelado ? 'Cancelado' : 'Válido',
  ].join(';'))]);
}

const primeiroNome = nome => String(nome).trim().split(/\s+/)[0];

/** Texto de cobrança do §5.11.7. Devolve '' se o cliente não deve nada. */
export function textoCobranca(db, clienteId, hoje = L.hojeISO()) {
  const c = db.clientes.find(x => x.id === clienteId);
  const saldo = c ? L.saldoCliente(db, clienteId) : 0;
  if (!c || saldo <= 0) return '';
  const itens = L.situacaoVendas(db, clienteId, hoje).filter(s => s.falta > 0)
    .flatMap(s => s.venda.itens.map(i => `• ${i.qtd > 1 ? i.qtd + 'x ' : ''}${i.nome} (${dmy(s.venda.data)})`));
  const pix = db.config.chave_pix;
  return [
    `Olá, ${primeiroNome(c.nome)}! Tudo bem?`,
    `Passando para lembrar do valor em aberto de ${fmtMoney(saldo)}:`,
    ...itens,
    ...(pix ? [`Pode pagar pelo Pix: ${pix}`] : []),
    'Qualquer dúvida, é só me chamar. Obrigado!',
  ].join('\n');
}

/** wa.me com o telefone do cadastro (só dígitos; 10 ou 11 dígitos ganham o 55 do Brasil). '' se não houver telefone. */
export function urlWhatsApp(telefone, texto) {
  let n = String(telefone ?? '').replace(/\D/g, '');
  if (n.length < 10) return '';
  if (n.length <= 11) n = '55' + n;
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}

/** Baixa um texto como arquivo (Blob + link temporário). */
export function baixarArquivo(nome, texto, tipo = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
