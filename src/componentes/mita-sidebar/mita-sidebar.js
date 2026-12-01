// @ts-check
import { rutaActual } from 'mita-dom';
import { MitaElement } from '../../utils/MitaElement.js';
import html from './mita-sidebar.html?raw';
import './mita-sidebar.css';
import { estadoSidebar } from '../../store/layoutStore.js';
import { estadoConfiguracion } from '../../store/configStore.js';

export class MitaSidebar extends MitaElement {
  constructor() {
    super();
    this.backdrop = null;
  }

  async render() {
    this.innerHTML = html;

    const $sidebar = /** @type {HTMLElement | null} */ (this.querySelector('#sidebar'));
    const $btnCerrar = /** @type {HTMLElement | null} */ (this.querySelector('#btn-cerrar-sidebar'));
    const $grupoDemos = /** @type {HTMLDetailsElement | null} */ (this.querySelector('#sidebar-group-demos'));
    const enlaces = Array.from(this.querySelectorAll('a.sidebar-link'));

    // 1. Patrón Teleport: Crear el Backdrop e inyectarlo en document.body
    this.backdrop = document.createElement('section');
    this.backdrop.id = 'vt-backdrop';
    this.backdrop.className = 'vt-backdrop';
    this.backdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.backdrop);

    const cerrarMenu = () => estadoSidebar.patch({ abierto: false });
    this.backdrop.addEventListener('click', cerrarMenu);
    if ($btnCerrar) $btnCerrar.addEventListener('click', cerrarMenu);

    // Auto-cerrar en móvil al elegir una ruta (sin interferir con inputs ni accordions)
    const alClickSidebar = (e) => {
      const target = /** @type {HTMLElement | null} */ (e.target);
      if (target?.closest('input') || target?.closest('summary') || target?.closest('button[data-chip]')) {
        return;
      }
      if (target?.closest('a') || target?.closest('button')) {
        if (window.innerWidth < 715) {
          estadoSidebar.patch({ abierto: false });
        }
      }
    };
    $sidebar?.addEventListener('click', alClickSidebar);

    // 2. Reactividad al Layout Store
    this.escucharEstado(estadoSidebar, ({ abierto }) => {
      if ($btnCerrar) {
        const esMobile = window.innerWidth < 715;
        $btnCerrar.style.display = abierto && esMobile ? 'inline-flex' : 'none';
      }
      if ($sidebar) {
        $sidebar.classList.toggle('sidebar-cerrado', !abierto);
        this.aplicarTransform($sidebar, abierto);
      }
      if (this.backdrop) {
        this.backdrop.classList.toggle('open', abierto);
      }
    });

    // 3. Reactividad a la Configuración (Izquierda / Derecha)
    this.escucharEstado(estadoConfiguracion, (config) => {
      if (!$sidebar) return;
      const abierto = estadoSidebar.get().abierto;
      if (config.posicionMenu === 'right') {
        $sidebar.style.left = 'auto';
        $sidebar.style.right = '0';
      } else {
        $sidebar.style.left = '0';
        $sidebar.style.right = 'auto';
      }
      this.aplicarTransform($sidebar, abierto);
    });

    // 4. Resaltado automático de ruta activa + colapso contextual en /docs y /laboratorio
    this.escucharEstado(rutaActual, (ruta) => {
      enlaces.forEach((link) => {
        const href = link.getAttribute('href') || '/';
        const esActiva =
          href === '/'
            ? ruta === '/'
            : ruta === href || ruta.startsWith(`${href}/`);
        link.classList.toggle('sidebar-link-activo', esActiva);
        if (esActiva) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });

      if ($grupoDemos) {
        const enPortalProfundo =
          ruta.startsWith('/docs') ||
          ruta.startsWith('/laboratorio') ||
          ruta === '/glosario' ||
          ruta === '/tutorial-cero' ||
          ruta === '/referencia' ||
          ruta === '/ssr';
        if (enPortalProfundo) $grupoDemos.removeAttribute('open');
        else $grupoDemos.setAttribute('open', '');
      }
    });

    this.registrarLimpieza(() => {
      $sidebar?.removeEventListener('click', alClickSidebar);
      if ($btnCerrar) $btnCerrar.removeEventListener('click', cerrarMenu);
      if (this.backdrop) {
        this.backdrop.removeEventListener('click', cerrarMenu);
        if (this.backdrop.parentNode) this.backdrop.parentNode.removeChild(this.backdrop);
        this.backdrop = null;
      }
    });
  }

  aplicarTransform($sidebar, abierto) {
    const config = estadoConfiguracion.get();
    if (config.posicionMenu === 'right') {
      $sidebar.style.transform = !abierto ? 'translate(100%)' : 'translate(0)';
    } else {
      $sidebar.style.transform = !abierto ? 'translate(-100%)' : 'translate(0)';
    }
  }
}

if (!customElements.get('mita-sidebar')) {
  customElements.define('mita-sidebar', MitaSidebar);
}
