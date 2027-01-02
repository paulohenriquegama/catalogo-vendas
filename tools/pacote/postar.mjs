#!/usr/bin/env node
// Comando único: escolhe o item do dia, deixa a postagem pronta no grupo e registra o que já foi postado.
// NUNCA envia: o script do WhatsApp para na prévia e quem clica em enviar é o Paulo.
//
// Uso (da raiz do projeto):
//   node tools/pacote/postar.mjs --grupo "MORADA BUSINESS"              # primeiro item do dia ainda não postado no grupo
//   node tools/pacote/postar.mjs --grupo "MORADA BUSINESS" --item P002  # item escolhido
//   node tools/pacote/postar.mjs --grupo "MORADA BUSINESS" --ordem 3    # item pela posição no pacote do dia
//   node tools/pacote/postar.mjs --grupo "MORADA BUSINESS" --simular    # só mostra a escolha, não toca no WhatsApp
//   node tools/pacote/postar.mjs --grupo "MORADA BUSINESS" --marcar P001  # registra um item como postado, sem rodar nada
//   node tools/pacote/postar.mjs --listar                               # histórico de postagens
// Opções: --dias N (janela para não repetir o mesmo item no mesmo grupo; padrão 7), --repetir (ignora o histórico).
//
// O histórico fica em pacotes/postados.json (fora do git).

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HISTORICO = path.join(ROOT, 'pacotes', 'postados.json');
const hoje = new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD no fuso local

const arg = (nome, padrao = '') => {
  const i = process.argv.indexOf(`--${nome}`);
  return i > -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : padrao;
};
const flag = nome => process.argv.includes(`--${nome}`);
const falha = msg => { console.error(`Erro: ${msg}`); process.exit(1); };

function lerHistorico() {
  try { return JSON.parse(fs.readFileSync(HISTORICO, 'utf8')); } catch { return { grupos: {} }; }
}
function gravarHistorico(h) {
  fs.mkdirSync(path.dirname(HISTORICO), { recursive: true });
  fs.writeFileSync(HISTORICO, JSON.stringify(h, null, 2) + '\n');
}
function registrar(grupo, id) {
  const h = lerHistorico();
  (h.grupos[grupo] ||= []).push({ id, data: hoje, hora: new Date().toLocaleTimeString('sv-SE').slice(0, 5) });
  gravarHistorico(h);
}
function diasAtras(data) {
  return Math.round((new Date(hoje) - new Date(data)) / 86400000);
}

if (flag('listar')) {
  const h = lerHistorico();
  const grupos = Object.keys(h.grupos);
  if (!grupos.length) { console.log('Nenhuma postagem registrada ainda.'); process.exit(0); }
  for (const g of grupos) {
    console.log(g);
    for (const r of h.grupos[g].slice(-15)) console.log(`  ${r.data} ${r.hora}  ${r.id}`);
  }
  process.exit(0);
}

const grupo = arg('grupo');
if (!grupo) falha('informe o grupo, por exemplo --grupo "MORADA BUSINESS".');

if (flag('marcar')) {
  const id = arg('marcar');
  if (!id) falha('use --marcar <ID do item>, por exemplo --marcar P001.');
  registrar(grupo, id);
  console.log(`Registrado: ${id} em ${grupo} (${hoje}).`);
  process.exit(0);
}

// 1. Pacote do dia (gera se ainda não existe ou se falta a arte de grupo)
const pasta = path.join(ROOT, 'pacotes', hoje);
const manifesto = path.join(pasta, 'manifest.json');
function lerManifesto() {
  try { return JSON.parse(fs.readFileSync(manifesto, 'utf8')); } catch { return null; }
}
let m = lerManifesto();
const completo = m && m.itens?.length && m.itens.every(i => i.group && fs.existsSync(path.join(pasta, i.group)));
if (!completo) {
  console.log('Gerando o pacote do dia...');
  const r = spawnSync('node', [path.join(ROOT, 'tools/pacote/pacote.mjs')], { cwd: ROOT, stdio: 'inherit' });
  if (r.status !== 0) falha('não consegui gerar o pacote do dia.');
  m = lerManifesto();
}
if (!m?.itens?.length) falha('o pacote do dia está vazio.');

// 2. Escolha do item
const historico = lerHistorico().grupos[grupo] || [];
const dias = Number(arg('dias', '7'));
const postadoRecente = id => historico.some(r => r.id === id && diasAtras(r.data) < dias);
let item;
if (arg('item')) {
  item = m.itens.find(i => i.id.toLowerCase() === arg('item').toLowerCase());
  if (!item) falha(`o item ${arg('item')} não está no pacote de hoje (${m.itens.map(i => i.id).join(', ')}). Gere com: node tools/pacote/pacote.mjs --ids ${arg('item')}`);
} else if (arg('ordem')) {
  item = m.itens.find(i => i.ordem === Number(arg('ordem')));
  if (!item) falha(`não há item na posição ${arg('ordem')} do pacote de hoje.`);
} else {
  item = m.itens.find(i => !postadoRecente(i.id));
  if (!item) falha(`todos os itens de hoje já foram postados em ${grupo} nos últimos ${dias} dias. Use --item <ID> --repetir para postar de novo.`);
}
if (postadoRecente(item.id) && !flag('repetir')) {
  const ultimo = [...historico].reverse().find(r => r.id === item.id);
  falha(`${item.id} já foi postado em ${grupo} em ${ultimo.data}. Use --repetir para postar de novo.`);
}

const arte = path.join(pasta, item.group);
const legenda = path.join(pasta, item.legenda);
console.log(`Item: ${item.id} · ${item.nome}`);
console.log(`Grupo: ${grupo}`);
if (flag('simular')) { console.log('(simulação: o WhatsApp não foi tocado)'); process.exit(0); }

// 3. Deixa a postagem pronta (o script do WhatsApp para antes de enviar)
const r = spawnSync('osascript', [path.join(ROOT, 'tools/pacote/preparar-grupo.applescript'), grupo, arte, legenda],
  { cwd: ROOT, encoding: 'utf8' });
const limpa = t => (t || '').split('\n').filter(l => l.trim() && !l.includes('JP2')).join('\n');
if (r.status !== 0) {
  console.error(limpa(r.stderr).split('\n')[0].replace(/^.*execution error: /, 'Erro: ').replace(/ \(-?\d+\)$/, ''));
  process.exit(1);
}
console.log(limpa(r.stdout));

// 4. Registro: só depois que o Paulo confirma que enviou
if (process.stdin.isTTY) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const resp = (await rl.question('Você enviou? (s = sim, qualquer outra tecla = não) ')).trim().toLowerCase();
  rl.close();
  if (resp === 's' || resp === 'sim') { registrar(grupo, item.id); console.log(`Registrado: ${item.id} em ${grupo}.`); }
  else console.log('Não registrado. Se enviar depois: node tools/pacote/postar.mjs --grupo "' + grupo + '" --marcar ' + item.id);
} else {
  console.log(`Depois de enviar, registre com: node tools/pacote/postar.mjs --grupo "${grupo}" --marcar ${item.id}`);
}
