# E9 · Cadastro de produto por link de anúncio (aprovado pelo Paulo em 03/12/2026)

**Modelo:** Sonnet 5.5 (construção) e Haiku 5.5 (uso mecânico) · **Esforço:** médio na construção, baixo no uso · **Sessão nova:** sim, uma por subetapa

Depende de: E6 (fluxo de cadastro) e E4 (`site/js/share/art.js`). Só produtos (área Produtos, marca Tech The).

## Ideia em uma frase
O Paulo passa um link de anúncio (Mercado Livre, Amazon ou AliExpress). O Claude usa o anúncio só como **referência**, monta um cadastro próprio do produto, gera um **kit de anúncio** para a OLX e redes sociais e acrescenta a linha do produto no catálogo.

## 1. Onde roda (recomendação)
- **Recomendado:** uma skill do Claude Code no projeto, `.claude/skills/produto-por-link/`, usada pelo Paulo no app do Mac ("cadastra este produto: <link>, preço R$ X"). A skill lê o anúncio pelo **navegador do app** (o mesmo que o Paulo vê), grava a linha em `site/data/produtos.csv`, as fotos em `site/img/items/` e o kit em `kits/<id>/`.
- Um script local `tools/kit/make_kit.py` (Python com Pillow, já instalado no Mac; nada a instalar) faz as imagens. A skill só chama o script: a parte cara (pensar) fica no texto; a parte repetitiva fica no script.
- **O que NÃO dá para fazer:** o site no GitHub Pages não lê páginas de outros sites (bloqueio de CORS) e não pode guardar chave de API; não haverá botão "colar link" no site. Também não dá para rodar isso pelo celular sem o Mac (a não ser numa sessão do Claude na nuvem, sem o navegador do app).

## 2. Extração por loja
| Loja | Como ler | Observação |
|---|---|---|
| Mercado Livre | Navegador do app (título, fotos, ficha técnica, descrição) | A API `/items` hoje pede token de aplicativo; não vale criar app só para isso. Fica como melhoria futura. |
| Amazon | Navegador do app | Costuma mostrar captcha a robôs. O Claude **não resolve captcha**: se aparecer, o Paulo resolve na tela ou usa o plano B. |
| AliExpress | Navegador do app | Página pesada e com pop-ups; ficha técnica às vezes só aparece rolando. Mesmo plano B. |

**Plano B (sempre aceito):** o Paulo cola o texto do anúncio no chat e/ou manda prints e fotos. A skill segue igual a partir daí.

## 3. Texto próprio (regras)
- Reescrever com palavras próprias; **nunca copiar** a descrição do anúncio. Tom da Tech The: objetivo, comercial, sem exagero.
- **Não inventar** especificação: só entra o que estava no anúncio. Dado duvidoso vai para a lista "conferir" do kit.
- Não citar a loja de origem nem o link no texto.
- **Preço vem do Paulo**, nunca do anúncio. Sem preço, a linha entra com `ativo=nao`.
- Estado (novo, lacrado, usado) vem do Paulo; padrão sugerido "novo" só se ele confirmar.
- Categoria: usar as já existentes em `produtos.csv`; propor nova só se nenhuma servir.

## 4. Imagens
- O Claude **não gera foto por IA**. As artes são **composições** a partir das fotos de referência (ou das fotos do Paulo).
- Peças do kit, feitas por `make_kit.py`:
  1. Capa: foto do produto em fundo limpo da Tech The, moldura e logo, selo de destaque ("Novo", "Lacrado", "Bluetooth 5.3"...).
  2. 2 a 3 fotos de detalhe, padronizadas (mesmo fundo e margem).
  3. Ficha de características: 4 a 6 itens em lista, com ícones simples.
- Formato OLX: **1200 × 900 (4:3)**, JPG, produto centralizado com margem para não cortar na miniatura. Até **6 imagens** por anúncio (limite mais citado para a conta comum; conferir no app na primeira vez).
- Status (1080 × 1920) e feed (1080 × 1350): **reaproveitar o que já existe** no site (`art.js`, botão de compartilhar), já que o produto entra no catálogo. Não duplicar esse layout no script.
- "Fundo limpo" só quando a foto de referência já vem em fundo branco (comum no ML e na Amazon). Recorte automático de fundo fica fora desta etapa.
- **Risco:** fotos de anúncio de terceiros têm dono (vendedor ou fabricante). Usar foto alheia pode violar direito autoral e as regras da OLX, que pede fotos reais do item e pode remover o anúncio. **Recomendação:** usar as fotos de referência só como rascunho e, sempre que o produto estiver em mãos, trocar por **foto própria** (o kit aceita a pasta de fotos do Paulo e refaz as artes com o mesmo comando). Foto de divulgação oficial do fabricante é o meio-termo aceitável.

## 5. Saída
Pasta `kits/<id>/` (fora de `site/`, não publicada):
- `01-capa.jpg`, `02-...jpg` até no máximo `06-ficha.jpg`.
- `olx.txt` com: título (até **90 caracteres**), descrição pronta para colar (até 6.000 caracteres, com preço e estado), categoria OLX sugerida e lista "conferir".
- `referencia.md` com o link de origem e os dados brutos lidos (só para o Paulo; não vai para o site).

No catálogo: uma linha nova em `site/data/produtos.csv` (colunas da §4.2, próximo `P0xx`) e `site/img/items/<id>.jpg` (maior lado 1200 px, JPG 82, como na E6).

**Postagem na OLX continua manual.** A OLX só oferece integração (importação de anúncios) para contas profissionais e parceiros em categorias específicas, como veículos e imóveis; para o vendedor comum não existe forma oficial de postar automaticamente, e automatizar o site da OLX pelo navegador vai contra os termos.

## 6. Subetapas de execução
| # | O quê | Modelo | Esforço |
|---|---|---|---|
| E9a | `tools/kit/make_kit.py` + modelo visual das artes OLX (cores e fontes da Tech The vindas de `tokens.css` e `site/fonts/`) | Sonnet 5.5 | médio |
| E9b | Skill `produto-por-link` (leitura pelo navegador, plano B, regras de texto, gravação no CSV, chamada do script, pasta do kit) | Sonnet 5.5 | médio |
| E9c | Teste real com 1 link de cada loja e ajuste fino | Sonnet 5.5 | baixo |
| Uso | Cada produto novo: "cadastra este produto: <link>, R$ X, novo" | Sonnet 5.5 (texto pede bom senso) | baixo |
| Uso | Só refazer artes com fotos próprias: "refaz o kit do P007 com as fotos de <pasta>" | Haiku 5.5 | baixo |

## Ler (na execução)
- `CLAUDE.md`, esta ficha, `docs/ESPECIFICACAO.md` §4.2, §5.3, §7.1 e §7.2.
- E9a: `site/css/tokens.css` (só o bloco `techthe`) e o cabeçalho de `site/js/share/art.js`.

## Critérios de aceite
- [ ] Com um link do Mercado Livre, sai em uma rodada: linha no CSV, foto no site e `kits/<id>/` completo.
- [ ] Amazon ou AliExpress bloqueado: a skill avisa e pede o plano B, sem travar.
- [ ] Título com até 90 caracteres; descrição sem trechos copiados do anúncio; nenhuma especificação que não estava na fonte.
- [ ] Preço só do Paulo; sem preço, o item fica `ativo=nao`.
- [ ] Até 6 imagens 1200 × 900, legíveis no celular, com a identidade da Tech The.
- [ ] Refazer o kit com fotos próprias funciona com um comando.
- [ ] `kits/` não é publicado (fora de `site/`).

## Prompt para colar
```
Execute a subetapa E9a (ou E9b, E9c) do projeto, seguindo exatamente docs/etapas/E9-cadastro-por-link.md.
```
