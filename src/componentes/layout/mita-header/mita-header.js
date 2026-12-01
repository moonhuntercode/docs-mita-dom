// @ts-check
import { rutaActual } from 'mita-dom';
import { MitaElement } from '../../../utils/MitaElement.js';
import htmlTemplate from './mita-header.html?raw';
import './mita-header.css';

import { estadoTemaGlobal } from '../../../store/temaStore.js';
import { estadoSidebar } from '../../../store/layoutStore.js';

export class MitaHeader extends MitaElement {
  async render() {
    this.innerHTML = htmlTemplate;
    this.iniciarLogica();
  }

  iniciarLogica() {
    // 1. Modo Oscuro / Claro con Signal `.get()` + limpieza automática
    const $btnTema = this.querySelector('#btn-tema');
    if ($btnTema) {
      const alClickTema = () => {
        const nuevoTema = estadoTemaGlobal.get() === 'oscuro' ? 'claro' : 'oscuro';
        estadoTemaGlobal.set(nuevoTema);
      };
      $btnTema.addEventListener('click', alClickTema);
      this.registrarLimpieza(() => $btnTema.removeEventListener('click', alClickTema));

      this.escucharEstado(estadoTemaGlobal, (tema) => {
        if (tema === 'claro') {
          document.body.classList.add('tema-claro');
          $btnTema.textContent = '🌙 Modo Oscuro';
        } else {
          document.body.classList.remove('tema-claro');
          $btnTema.textContent = '☀️ Modo Claro';
        }
      });
    }

    // 2. Resaltado reactivo de ruta activa en la barra superior
    const enlacesRapidos = Array.from(this.querySelectorAll('.header-nav-rapida a[data-header-ruta]'));
    this.escucharEstado(rutaActual, (ruta) => {
      enlacesRapidos.forEach((enlace) => {
        const base = enlace.getAttribute('data-header-ruta') || '/';
        const esActiva =
          base === '/'
            ? ruta === '/'
            : ruta === base || ruta.startsWith(`${base}/`);
        enlace.classList.toggle('nav-activo', esActiva);
        if (esActiva) enlace.setAttribute('aria-current', 'page');
        else enlace.removeAttribute('aria-current');
      });
    });

    // 3. Menú Móvil (Sidebar)
    const $btnMenu = this.querySelector('#btn-menu-mobile');
    if ($btnMenu) {
      const alClickMenu = () => {
        const estadoActual = estadoSidebar.get();
        estadoSidebar.patch({ abierto: !estadoActual.abierto });
      };
      $btnMenu.addEventListener('click', alClickMenu);
      this.registrarLimpieza(() => $btnMenu.removeEventListener('click', alClickMenu));
    }
  }
}

if (!customElements.get('mita-header')) {
  customElements.define('mita-header', MitaHeader);
}
