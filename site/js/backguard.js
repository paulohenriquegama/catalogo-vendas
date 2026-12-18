// Botão Voltar do celular com uma janela aberta: fecha só a janela, em vez de sair da tela que está atrás.
// Ao abrir a janela, entra uma entrada no histórico (mesmo endereço); o Voltar consome essa entrada.
export function backGuard(onBack) {
  let active = false;
  const pop = () => { if (!active) return; active = false; window.removeEventListener('popstate', pop); onBack(); };
  const arm = () => { if (active) return; active = true; history.pushState({ janela: 1 }, '', location.href); window.addEventListener('popstate', pop); };
  arm();
  return {
    /** Depois de um Voltar que não deve fechar a janela (há texto digitado): recoloca a entrada. */
    rearm: arm,
    /** A tela mudou por conta própria (hashchange): não mexe mais no histórico. */
    abandon() { active = false; window.removeEventListener('popstate', pop); },
    /** Fecha a janela por dentro: devolve o histórico ao que era e avisa quando assentou. */
    release() {
      if (!active) return Promise.resolve();
      active = false; window.removeEventListener('popstate', pop);
      return new Promise(res => {
        let t;
        const done = () => { window.removeEventListener('popstate', done); clearTimeout(t); res(); };
        t = setTimeout(done, 400);
        window.addEventListener('popstate', done);
        history.back();
      });
    },
  };
}
