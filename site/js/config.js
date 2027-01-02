// Configurações fixas do site.
// Enquanto a planilha não for publicada, usa cópias locais em site/data/.
// Depois de publicar (docs/planilha-modelo/COMO-PUBLICAR.md), troque pelos links CSV do Google.
export const SHEET_CSV = {
  livros: 'data/livros.csv',
  produtos: 'data/produtos.csv',
  config: 'data/config.csv',
};
export const SELLER_CODE = 'paulo2026'; // código do modo vendedor (#/?vendedor=<codigo>)
export const GITHUB = { owner: 'paulohenriquegama', repo: 'catalogo-vendas', branch: 'main' }; // onde o modo vendedor grava as edições
// Gestão de fiado (§5.11): repositório PRIVADO, separado do catálogo. Nada de cliente vai para o repositório público.
export const FIADO = { owner: 'paulohenriquegama', repo: 'catalogo-fiado', branch: 'main', path: 'fiado.json' };
// Vendas à vista: mesmo repositório PRIVADO, em arquivo separado para não quebrar fiado.json v1.
export const VENDAS = { owner: 'paulohenriquegama', repo: 'catalogo-fiado', branch: 'main', path: 'vendas.json' };
export const DEFAULT_WHATSAPP = ''; // somente dígitos com DDI; usado se a aba config não trouxer "whatsapp"
export const WHATSAPP_GREETING = 'Olá, Paulo! Vim pelo catálogo.';
