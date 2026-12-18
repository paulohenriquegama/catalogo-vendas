// Barra de abas do sistema do Paulo (DESIGN.md › Barra de abas e botão "Vender").
// Fica no <body>, fora de #app, e só existe nas rotas #/admin com a gestão destrancada.
const I = d => `<svg class="sy-ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const TABS = [
  { key: 'hoje', href: '#/admin', label: 'Hoje', icon: I('<path d="M4 11l8-6.5 8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>') },
  { key: 'fiado', href: '#/admin/fiado', label: 'Fiado', icon: I('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 10h8M8 14h5"/>') },
  { key: 'vender', label: 'Vender', icon: I('<path d="M12 5v14M5 12h14"/>') },
  { key: 'catalogo', href: '#/', label: 'Catálogo', icon: I('<path d="M5 4h6v16H5zM13 4h6v16h-6z"/>') },
  { key: 'divulgar', href: '#/admin/divulgar', label: 'Divulgar', icon: I('<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/>') },
];

let onSell = () => {};

/** Mostra a barra com a aba ativa. `sell` abre a nova venda (o formulário vem do fiado). */
export function renderSystemNav(active, sell) {
  onSell = sell || onSell;
  let nav = document.getElementById('system-nav');
  if (!nav) {
    nav = document.createElement('nav');
    nav.id = 'system-nav';
    nav.className = 'sy-nav';
    nav.setAttribute('aria-label', 'Sistema');
    nav.innerHTML = TABS.map(t => t.href
      ? `<a class="sy-tab" data-tab="${t.key}" href="${t.href}">${t.icon}<span>${t.label}</span></a>`
      : `<button type="button" class="sy-tab sy-sell" data-tab="${t.key}"><span class="sy-sell-dot">${t.icon}</span><span>${t.label}</span></button>`).join('');
    nav.querySelector('.sy-sell').addEventListener('click', () => onSell());
    document.body.appendChild(nav);
  }
  nav.querySelectorAll('a.sy-tab').forEach(a => {
    if (a.dataset.tab === active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.body.classList.add('has-sy-nav');
}

export function removeSystemNav() {
  document.getElementById('system-nav')?.remove();
  document.body.classList.remove('has-sy-nav');
}
