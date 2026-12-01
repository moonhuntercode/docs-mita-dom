// @ts-check
import { MitaElement } from '../../utils/MitaElement.js';
import { conectarFiltroAcordeones } from '../../utils/navFilter.js';
import { rutaActual } from 'mita-dom';
import { estadoDocActivo } from '../../store/docsStore.js';

import htmlTemplate from './mita-docs-nav.html?raw';
import './mita-docs-nav.css';

export class MitaDocsNav extends MitaElement {
  async render() {
    this.innerHTML = htmlTemplate;
    this.iniciarLogica();
  }

  iniciarLogica() {
    const enlacesNav = Array.from(this.querySelectorAll('#docs-nav a.btn-doc'));
    const acordeones = /** @type {HTMLElement[]} */ (Array.from(this.querySelectorAll('details.docs-accordion')));
    const inputBuscar = /** @type {HTMLInputElement | null} */ (this.querySelector('#docs-nav-search'));
    const avisoVacio = /** @type {HTMLElement | null} */ (this.querySelector('#docs-nav-empty'));
    const salidaConteo = /** @type {HTMLElement | null} */ (this.querySelector('#docs-nav-count'));
    const btnLimpiar = /** @type {HTMLButtonElement | null} */ (this.querySelector('#docs-nav-clear'));
    const todosLosItems = Array.from(this.querySelectorAll('.docs-accordion-list li'));

    const actualizarContadorBusqueda = () => {
      const termino = (inputBuscar?.value || '').trim();
      const visibles = todosLosItems.filter((li) => !/** @type {HTMLElement} */ (li).hidden).length;
      if (btnLimpiar) btnLimpiar.hidden = termino.length === 0;
      if (salidaConteo) {
        salidaConteo.textContent = termino
          ? `🔎 ${visibles} ${visibles === 1 ? 'guía encontrada' : 'guías encontradas'} para "${termino}"`
          : `📚 ${todosLosItems.length} guías • Pulsa un chip o busca`;
      }
    };

    this.escucharEstado(rutaActual, (ruta) => {
      const esRutaDocs =
        ruta.startsWith('/docs') ||
        ruta === '/glosario' ||
        ruta === '/tutorial-cero' ||
        ruta === '/referencia' ||
        ruta === '/ssr';
      this.style.display = esRutaDocs ? 'block' : 'none';
    });

    this.escucharEstado(estadoDocActivo, (idDoc) => {
      enlacesNav.forEach(($enlace) => {
        const href = $enlace.getAttribute('href');
        const esActivo = href === `/docs/${idDoc}`;
        if (esActivo) {
          $enlace.classList.add('activo');
          $enlace.setAttribute('aria-current', 'page');
          const acordeonPadre = $enlace.closest('details.docs-accordion');
          if (acordeonPadre) acordeonPadre.setAttribute('open', '');
        } else {
          $enlace.classList.remove('activo');
          $enlace.removeAttribute('aria-current');
        }
      });
    });

    const detenerFiltro = conectarFiltroAcordeones({
      inputBuscador: inputBuscar,
      acordeones,
      avisoVacio,
      extraerTexto: (li) => {
        const link = li.querySelector('a.btn-doc');
        return `${link?.textContent || ''} ${link?.getAttribute('href') || ''} ${link?.getAttribute('data-keywords') || ''}`;
      }
    });

    const alInput = () => actualizarContadorBusqueda();
    inputBuscar?.addEventListener('input', alInput);

    const alClickChip = (event) => {
      const target = /** @type {HTMLElement | null} */ (event.target);
      const chip = target?.closest?.('button[data-chip]');
      if (chip && inputBuscar) {
        inputBuscar.value = chip.getAttribute('data-chip') || '';
        inputBuscar.dispatchEvent(new Event('input', { bubbles: true }));
        inputBuscar.focus();
        return;
      }
      if (target?.id === 'docs-nav-clear' && inputBuscar) {
        inputBuscar.value = '';
        inputBuscar.dispatchEvent(new Event('input', { bubbles: true }));
        inputBuscar.focus();
      }
    };
    this.addEventListener('click', alClickChip);
    actualizarContadorBusqueda();

    this.registrarLimpieza(() => {
      detenerFiltro();
      inputBuscar?.removeEventListener('input', alInput);
      this.removeEventListener('click', alClickChip);
    });
  }
}

if (!customElements.get('mita-docs-nav')) {
  customElements.define('mita-docs-nav', MitaDocsNav);
}
