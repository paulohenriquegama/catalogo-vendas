// Núcleo do fiado (§5.11): dados, regras de cálculo, operações, fila e sincronização. Sem DOM.
// Dinheiro sempre em centavos inteiros. Datas em "AAAA-MM-DD" (hoje = data local do aparelho).
//
// API pública (a E11 usa só isto):
//   Ids e datas:   novoId(letra), hojeISO(), agoraISO()
//   Operações:     Ops.novoCliente({nome, telefone, obs})
//                  Ops.editarCliente(clienteId, {nome?, telefone?, obs?})
//                  Ops.novaVenda({cliente, data, vencimento, itens:[{area, id?, nome, qtd, preco}], obs, entrada?:{valor, forma, obs}})
//                  Ops.novoPagamento({cliente, data, valor, forma, obs})
//                  Ops.cancelarVenda(vendaId, motivo)   Ops.cancelarPagamento(pagamentoId, motivo)
//                  Ops.config({chave_pix?, prazo_dias?})
//   Núcleo puro:   vazio(), aplicar(db, op) (nova cópia; ignora operação já aplicada; lança Error com mensagem em português)
//   Cálculos:      saldoCliente(db, clienteId), situacaoVendas(db, clienteId, hoje?),
//                  resumo(db, hoje?) → {aReceber, clientesDevendo, vencido},
//                  listaClientes(db, filtro 'aberto'|'quitados'|'todos', busca, hoje?)
//   Dados locais:  carregar() → db (cache + fila aplicada, sem rede), db(), status()
//   Gravação:      registrar(op) → Promise (aplica na tela na hora, põe na fila, tenta enviar; lança se a operação é inválida)
//                  sincronizar() → Promise<{enviadas, restantes, erro?}> (lê, reaplica a fila, grava; nunca rejeita)
//                  limparLocal() (apaga cache e fila; quem chama decide se há pendências)
//   Evento:        window 'fiadochange' (db, fila ou status mudaram: redesenhar)
import { FIADO } from '../config.js';
import { readJSON, writeJSON, explainError } from '../admin/github.js';
import { norm } from '../util.js';

const KEY_CACHE = 'fiado-cache';
const KEY_FILA = 'fiado-fila';
export const FORMAS = ['pix', 'dinheiro', 'cartao', 'outro'];
const AREAS_ITEM = ['livros', 'produtos', 'avulso'];
const TENTATIVAS = 3;

// ---------- ids e datas ----------

const p2 = n => String(n).padStart(2, '0');
const ALFABETO = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** Data local de hoje, "AAAA-MM-DD". */
export const hojeISO = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;

/** Data e hora local com fuso, "2026-12-10T14:32:01-03:00". */
export function agoraISO(d = new Date()) {
  const off = -d.getTimezoneOffset(), sinal = off >= 0 ? '+' : '-', a = Math.abs(off);
  return `${hojeISO(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}${sinal}${p2(Math.floor(a / 60))}:${p2(a % 60)}`;
}

/** Letra + AAAAMMDDhhmmss + 2 caracteres aleatórios. Gerado no aparelho, funciona sem internet. */
export function novoId(letra, d = new Date()) {
  const rnd = () => ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
  return `${letra}${hojeISO(d).replace(/-/g, '')}${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}${rnd()}${rnd()}`;
}

const dataValida = s => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [a, m, d] = s.split('-').map(Number), dt = new Date(a, m - 1, d);
  return dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d;
};
const centavos = n => Number.isInteger(n) && n > 0;

// ---------- modelo ----------

/** Modelo vazio do §5.11.3. */
export const vazio = () => ({ versao: 1, config: { chave_pix: '', prazo_dias: 30 }, clientes: [], vendas: [], pagamentos: [] });

/** Garante o formato mínimo de um arquivo lido do repositório. */
function normalizar(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('O arquivo fiado.json está num formato inesperado.');
  if (data.versao !== 1) throw new Error(`O arquivo fiado.json tem a versão ${data.versao}, que este site não conhece. Atualize o site.`);
  const base = vazio();
  return {
    ...data,
    config: { ...base.config, ...(data.config || {}) },
    clientes: data.clientes || [], vendas: data.vendas || [], pagamentos: data.pagamentos || [],
  };
}

// ---------- cálculos (§5.11.4) ----------

const ativas = (lista, cliente) => lista.filter(x => x.cliente === cliente && !(x.cancelada || x.cancelado));

/** Saldo = vendas não canceladas − pagamentos não cancelados. Pode ser lido como "quanto o cliente deve". */
export function saldoCliente(db, clienteId) {
  const vendido = ativas(db.vendas, clienteId).reduce((s, v) => s + v.total, 0);
  const pago = ativas(db.pagamentos, clienteId).reduce((s, p) => s + p.valor, 0);
  return vendido - pago;
}

const porData = (a, b) => (a.data + (a.criado || '') + a.id).localeCompare(b.data + (b.criado || '') + b.id);

/**
 * Situação de cada venda do cliente, da mais antiga para a mais nova.
 * Os pagamentos do cliente cobrem as vendas na ordem (a mais antiga primeiro).
 * Devolve [{ venda, pago, falta, situacao: 'paga'|'parcial'|'aberto'|'cancelada', vencida }].
 */
export function situacaoVendas(db, clienteId, hoje = hojeISO()) {
  let credito = ativas(db.pagamentos, clienteId).reduce((s, p) => s + p.valor, 0);
  return db.vendas.filter(v => v.cliente === clienteId).sort(porData).map(venda => {
    if (venda.cancelada) return { venda, pago: 0, falta: 0, situacao: 'cancelada', vencida: false };
    const pago = Math.min(venda.total, credito);
    credito -= pago;
    const falta = venda.total - pago;
    return {
      venda, pago, falta,
      situacao: falta === 0 ? 'paga' : pago > 0 ? 'parcial' : 'aberto',
      vencida: !!venda.vencimento && venda.vencimento < hoje && falta > 0,
    };
  });
}

/** Painel: total a receber, clientes devendo e valor vencido. */
export function resumo(db, hoje = hojeISO()) {
  let aReceber = 0, clientesDevendo = 0, vencido = 0;
  for (const c of db.clientes) {
    const saldo = saldoCliente(db, c.id);
    if (saldo > 0) { aReceber += saldo; clientesDevendo++; }
    for (const s of situacaoVendas(db, c.id, hoje)) if (s.vencida) vencido += s.falta;
  }
  return { aReceber, clientesDevendo, vencido };
}

/**
 * Lista do painel. filtro: 'aberto' (saldo > 0), 'quitados' (saldo zero) ou 'todos'.
 * Ordem: vencidos primeiro, depois a dívida mais antiga; sem dívida, por nome.
 * Cada item: { cliente, saldo, vencido (bool), valorVencido, maisAntiga ("AAAA-MM-DD" da compra mais antiga em aberto, ou "") }.
 */
export function listaClientes(db, filtro = 'aberto', busca = '', hoje = hojeISO()) {
  const q = norm(busca);
  const linhas = db.clientes
    .filter(c => !q || norm(c.nome).includes(q))
    .map(cliente => {
      const abertas = situacaoVendas(db, cliente.id, hoje).filter(s => s.falta > 0);
      const valorVencido = abertas.filter(s => s.vencida).reduce((t, s) => t + s.falta, 0);
      return {
        cliente, saldo: saldoCliente(db, cliente.id), vencido: valorVencido > 0, valorVencido,
        maisAntiga: abertas[0]?.venda.data || '',
      };
    })
    .filter(l => filtro === 'todos' || (filtro === 'quitados' ? l.saldo === 0 : l.saldo > 0));
  return linhas.sort((a, b) =>
    (b.vencido - a.vencido)
    || (a.maisAntiga && b.maisAntiga ? a.maisAntiga.localeCompare(b.maisAntiga) : (b.maisAntiga ? 1 : a.maisAntiga ? -1 : 0))
    || a.cliente.nome.localeCompare(b.cliente.nome, 'pt-BR'));
}

// ---------- operações (§5.11.5) ----------

const opBase = (tipo, extra) => ({ id: novoId('O'), tipo, em: agoraISO(), ...extra });
const soDigitos = t => String(t ?? '').replace(/\D/g, '');

/** Monta as operações com ids e carimbos de tempo; `aplicar` valida. */
export const Ops = {
  novoCliente: ({ nome, telefone = '', obs = '' }) =>
    opBase('novoCliente', { cliente: { id: novoId('C'), nome: String(nome ?? '').trim(), telefone: soDigitos(telefone), obs: String(obs).trim(), criado: agoraISO() } }),
  editarCliente: (cliente, campos) => opBase('editarCliente', { cliente, campos }),
  novaVenda: ({ cliente, data = hojeISO(), vencimento = '', itens, obs = '', entrada = null }) => {
    const venda = {
      id: novoId('V'), cliente, data, vencimento,
      itens: (itens || []).map(i => ({ area: i.area, ...(i.area !== 'avulso' && i.id ? { id: i.id } : {}), nome: String(i.nome ?? '').trim(), qtd: i.qtd, preco: i.preco })),
      total: 0, obs: String(obs).trim(), cancelada: null, criado: agoraISO(),
    };
    venda.total = venda.itens.reduce((s, i) => s + (Number.isInteger(i.qtd) && Number.isInteger(i.preco) ? i.qtd * i.preco : NaN), 0);
    const op = opBase('novaVenda', { venda });
    if (entrada) op.pagamento = { id: novoId('G'), cliente, data, valor: entrada.valor, forma: entrada.forma || 'pix', obs: entrada.obs ?? 'entrada', cancelado: null, criado: agoraISO() };
    return op;
  },
  novoPagamento: ({ cliente, data = hojeISO(), valor, forma = 'pix', obs = '' }) =>
    opBase('novoPagamento', { pagamento: { id: novoId('G'), cliente, data, valor, forma, obs: String(obs).trim(), cancelado: null, criado: agoraISO() } }),
  cancelarVenda: (venda, motivo) => opBase('cancelarVenda', { venda, motivo }),
  cancelarPagamento: (pagamento, motivo) => opBase('cancelarPagamento', { pagamento, motivo }),
  config: campos => opBase('config', { campos }),
};

/** Mensagem de commit genérica (sem nome de cliente nem valor), §5.11.1. */
const MENSAGEM = {
  novoCliente: 'Fiado: cliente', editarCliente: 'Fiado: cliente', novaVenda: 'Fiado: nova venda',
  novoPagamento: 'Fiado: pagamento', cancelarVenda: 'Fiado: cancelamento', cancelarPagamento: 'Fiado: cancelamento',
  config: 'Fiado: configuração',
};
export function mensagemCommit(ops) {
  const todas = new Set(ops.map(o => MENSAGEM[o.tipo]));
  return todas.size === 1 ? [...todas][0] : 'Fiado: atualização';
}

const falha = msg => { throw new Error(msg); };
const buscar = (lista, id) => lista.find(x => x.id === id);

function validarPagamento(db, p) {
  if (!buscar(db.clientes, p.cliente)) falha('Cliente não encontrado.');
  if (!centavos(p.valor)) falha('O valor do pagamento deve ser maior que zero.');
  if (!FORMAS.includes(p.forma)) falha('Forma de pagamento inválida.');
  if (!dataValida(p.data)) falha('Data do pagamento inválida.');
  const saldo = saldoCliente(db, p.cliente);
  if (p.valor > saldo) falha(saldo > 0 ? 'O pagamento é maior que o saldo em aberto do cliente.' : 'O cliente não tem saldo em aberto.');
}

/**
 * Aplica uma operação e devolve um db NOVO (o de entrada não é alterado).
 * Idempotente: operação que cria algo com id já existente é ignorada (nada é apagado, então o id é a prova).
 * Lança Error com mensagem em português quando a operação não é válida.
 */
export function aplicar(db, op) {
  const novo = structuredClone(db);
  switch (op.tipo) {
    case 'novoCliente': {
      const c = op.cliente;
      if (buscar(novo.clientes, c.id)) return db;
      if (!c.nome) falha('Informe o nome do cliente.');
      novo.clientes.push({ id: c.id, nome: c.nome, telefone: c.telefone || '', obs: c.obs || '', criado: c.criado });
      return novo;
    }
    case 'editarCliente': {
      const c = buscar(novo.clientes, op.cliente) || falha('Cliente não encontrado.');
      const f = op.campos || {};
      if ('nome' in f) { if (!String(f.nome).trim()) falha('Informe o nome do cliente.'); c.nome = String(f.nome).trim(); }
      if ('telefone' in f) c.telefone = soDigitos(f.telefone);
      if ('obs' in f) c.obs = String(f.obs).trim();
      return novo;
    }
    case 'novaVenda': {
      const v = op.venda;
      if (buscar(novo.vendas, v.id)) return db;
      if (!buscar(novo.clientes, v.cliente)) falha('Cliente não encontrado.');
      if (!dataValida(v.data)) falha('Data da venda inválida.');
      if (v.vencimento && (!dataValida(v.vencimento) || v.vencimento < v.data)) falha('O vencimento deve ser uma data igual ou depois da venda.');
      if (!v.itens?.length) falha('Escolha ao menos um item.');
      let total = 0;
      for (const i of v.itens) {
        if (!AREAS_ITEM.includes(i.area)) falha('Área do item inválida.');
        if (!i.nome) falha('Todo item precisa de nome.');
        if (!Number.isInteger(i.qtd) || i.qtd < 1) falha('A quantidade deve ser um número inteiro de 1 em diante.');
        if (!Number.isInteger(i.preco) || i.preco < 0) falha('Confira o preço dos itens.');
        total += i.qtd * i.preco;
      }
      if (total <= 0) falha('O total da venda deve ser maior que zero.');
      novo.vendas.push({ ...v, total, vencimento: v.vencimento || '', obs: v.obs || '', cancelada: null });
      if (op.pagamento) {
        validarPagamento(novo, op.pagamento);
        novo.pagamentos.push({ ...op.pagamento, obs: op.pagamento.obs || '', cancelado: null });
      }
      return novo;
    }
    case 'novoPagamento': {
      const p = op.pagamento;
      if (buscar(novo.pagamentos, p.id)) return db;
      validarPagamento(novo, p);
      novo.pagamentos.push({ ...p, obs: p.obs || '', cancelado: null });
      return novo;
    }
    case 'cancelarVenda': {
      const v = buscar(novo.vendas, op.venda) || falha('Venda não encontrada.');
      if (v.cancelada) return db;
      if (!String(op.motivo ?? '').trim()) falha('Informe o motivo do cancelamento.');
      v.cancelada = { em: op.em, motivo: String(op.motivo).trim() };
      if (saldoCliente(novo, v.cliente) < 0) falha('Não dá para cancelar esta venda: os pagamentos do cliente passariam do que ele deve. Cancele antes o pagamento que sobrar.');
      return novo;
    }
    case 'cancelarPagamento': {
      const p = buscar(novo.pagamentos, op.pagamento) || falha('Pagamento não encontrado.');
      if (p.cancelado) return db;
      if (!String(op.motivo ?? '').trim()) falha('Informe o motivo do cancelamento.');
      p.cancelado = { em: op.em, motivo: String(op.motivo).trim() };
      return novo;
    }
    case 'config': {
      const f = op.campos || {};
      if ('prazo_dias' in f && (!Number.isInteger(f.prazo_dias) || f.prazo_dias < 0 || f.prazo_dias > 365)) falha('O prazo padrão deve ser de 0 a 365 dias.');
      if ('chave_pix' in f) novo.config.chave_pix = String(f.chave_pix).trim();
      if ('prazo_dias' in f) novo.config.prazo_dias = f.prazo_dias;
      return novo;
    }
    default: return falha(`Operação desconhecida: ${op.tipo}`);
  }
}

// ---------- estado local, fila e sincronização ----------

let base = null;          // último fiado.json lido do GitHub (ou do cache)
let fila = [];            // operações ainda não enviadas
let visao = vazio();      // base + fila, o que a tela mostra
let ativo = false;        // gestão aberta neste aparelho (só então o evento `online` sincroniza)
let estado = { sincronizando: false, erro: '', ultimaSync: '', rejeitadas: [], semCache: true };
let rodando = null, repetir = false;

const lerLS = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
const gravarLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* armazenamento cheio ou bloqueado */ } };
const avisar = () => window.dispatchEvent(new CustomEvent('fiadochange'));

function recalcular() {
  visao = base || vazio();
  for (const op of fila) { try { visao = aplicar(visao, op); } catch { /* operação inválida sobre os dados novos: o envio a descarta */ } }
}

/** Abre a gestão: lê cache e fila do aparelho (sem rede) e devolve o db que a tela mostra. */
export function carregar() {
  ativo = true;
  const cache = lerLS(KEY_CACHE, null);
  try { base = cache?.db ? normalizar(cache.db) : null; } catch { base = null; }
  fila = lerLS(KEY_FILA, []);
  estado = { ...estado, semCache: !base, ultimaSync: cache?.em || '' };
  recalcular();
  return visao;
}

export const db = () => visao;
export const status = () => ({ pendentes: fila.length, sincronizando: estado.sincronizando, erro: estado.erro, ultimaSync: estado.ultimaSync, rejeitadas: estado.rejeitadas, semCache: estado.semCache });

/** Apaga cache e fila deste aparelho. Quem chama confere antes se há pendências (status().pendentes). */
export function limparLocal() {
  try { localStorage.removeItem(KEY_CACHE); localStorage.removeItem(KEY_FILA); } catch { /* sem armazenamento */ }
  base = null; fila = []; visao = vazio(); ativo = false;
  estado = { sincronizando: false, erro: '', ultimaSync: '', rejeitadas: [], semCache: true };
  avisar();
}

/**
 * Aplica a operação na tela na hora, guarda na fila e tenta enviar.
 * Lança Error (mensagem em português) se a operação não vale, e então nada é guardado.
 * O envio é em segundo plano: o Promise devolvido é o de sincronizar() (nunca rejeita).
 */
export function registrar(op) {
  visao = aplicar(visao, op); // valida contra o que a tela mostra
  fila.push(op);
  gravarLS(KEY_FILA, fila);
  avisar();
  return sincronizar();
}

/** Lê o arquivo, reaplica a fila, grava; repete até 3 vezes em 409/422. Sem internet, a fila fica. */
export function sincronizar() {
  if (rodando) { repetir = true; return rodando; }
  rodando = (async () => {
    estado.sincronizando = true; avisar();
    let res;
    do { repetir = false; res = await ciclo(); } while (repetir && !res.erro);
    return res;
  })().finally(() => { rodando = null; estado.sincronizando = false; avisar(); });
  return rodando;
}

async function ciclo() {
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      const { data, sha } = await readJSON(FIADO, FIADO.path);
      const criar = data === null;
      const remoto = criar ? vazio() : normalizar(data);
      const envio = fila.slice();
      let novo = remoto;
      const aceitas = [], rejeitadas = [];
      for (const op of envio) {
        try { novo = aplicar(novo, op); aceitas.push(op); } catch (e) { rejeitadas.push({ op, motivo: e.message }); }
      }
      const mudou = criar || novo !== remoto;
      if (mudou) {
        const msg = aceitas.length ? mensagemCommit(aceitas) : 'Fiado: criação do arquivo';
        await writeJSON(FIADO, FIADO.path, novo, sha, msg); // o sha novo vem na próxima leitura
      }
      const enviados = new Set(envio.map(o => o.id));
      fila = fila.filter(o => !enviados.has(o.id));
      base = novo;
      estado = { ...estado, erro: '', semCache: false, ultimaSync: agoraISO(), rejeitadas };
      gravarLS(KEY_FILA, fila);
      gravarLS(KEY_CACHE, { db: base, em: estado.ultimaSync });
      recalcular();
      return { enviadas: aceitas.length, restantes: fila.length, rejeitadas };
    } catch (err) {
      if ((err.status === 409 || err.status === 422) && tentativa < TENTATIVAS) continue; // o arquivo mudou: relê e reaplica
      estado.erro = err.status === 409 || err.status === 422 ? 'O arquivo mudou várias vezes seguidas. Tente de novo.' : explainError(err);
      return { enviadas: 0, restantes: fila.length, erro: estado.erro };
    }
  }
}

// Ao voltar a internet, envia o que ficou na fila (só com a gestão aberta neste aparelho).
window.addEventListener('online', () => { if (ativo && fila.length) sincronizar(); });
// "Sair da gestão" em access.js apaga o armazenamento; aqui zeramos a memória.
window.addEventListener('fiadosair', () => { base = null; fila = []; visao = vazio(); ativo = false; estado = { sincronizando: false, erro: '', ultimaSync: '', rejeitadas: [], semCache: true }; });
