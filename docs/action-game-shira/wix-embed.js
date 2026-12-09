// Wix custom element: <action-landing> — shows the Action! landing full screen over the Wix page.
class ActionLanding extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    // the fast path (Wix custom embed at body start) already put the landing on screen
    if (document.getElementById('al-frame')) { this.style.display = 'none'; return; }
    const root = this.attachShadow({ mode: 'open' });
    const qs = location.search || '';
    const inEditor = /editor\.wix|wixsite\.com\/.*editor|preview/i.test(location.hostname + location.pathname) || /editor/i.test(location.search);
    root.innerHTML = `<style>
      :host{display:block;width:100%;height:100vh;height:100dvh;background:#07061a}
      iframe{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;border:0;z-index:2147483647;background:#07061a}
      :host(.ed){height:600px}:host(.ed) iframe{position:static;width:100%;height:600px;pointer-events:none}
    </style><iframe src="https://action-game-shira.netlify.app/${qs}" title="אקשן! משחק קלפי אימפרו" allow="clipboard-write; fullscreen" loading="eager"></iframe>`;
    if (inEditor) this.classList.add('ed');
    // pass the landing's tracking events up to the Wix page (Meta pixel lives there)
    window.addEventListener('message', (e) => {
      if (e.origin !== 'https://action-game-shira.netlify.app' || !e.data || e.data.type !== 'al-track') return;
      if (typeof window.fbq === 'function') window.fbq('track', e.data.event, e.data.params || {});
    });
  }
}
if (!customElements.get('action-landing')) customElements.define('action-landing', ActionLanding);
