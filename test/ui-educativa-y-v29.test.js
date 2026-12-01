import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  rutaActual,
  crearEstadoLocal,
  computado,
  observar,
  vincularModelo,
  validarSiguienteRutaSegura,
  crearRouterMemoria,
  esperarDatos,
  resolverManifiestoVite,
  crearCacheISR,
  crearSnapshotDevtools
} from 'mita-dom';
import { DOCS_MAP } from '../src/componentes/mita-docs/docsRegistry.js';
import { iniciarRouter, esperarNavegacionActual } from '../src/router/router.js';
import { estadoDocActivo } from '../src/store/docsStore.js';
import { Logger } from '../src/utils/logger.js';

describe('Calidad Educativa, Contraste UI, Anti-WIP e Integración MitaDOM v2.9.0', () => {
  let detenerRouter = null;

  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '<main id="app-container"><section id="vista-inicio"></section></main>';
    rutaActual.suscriptores.clear();
    vi.spyOn(Logger, 'info').mockImplementation(() => {});
    vi.spyOn(Logger, 'warn').mockImplementation(() => {});
    window.scrollTo = vi.fn();
  });

  afterEach(async () => {
    await esperarNavegacionActual();
    if (typeof detenerRouter === 'function') {
      detenerRouter();
      detenerRouter = null;
    }
    rutaActual.suscriptores.clear();
  });

  it('1. Cero documentos "Work in Progress" en toda la documentación sincronizada (DOCS_MAP)', () => {
    const entradas = Object.entries(DOCS_MAP);
    expect(entradas.length).toBeGreaterThanOrEqual(45);

    const conWip = entradas
      .filter(([, doc]) => /work in progress/i.test(String(doc?.contenido || '')))
      .map(([clave]) => clave);
    expect(conWip).toEqual([]);

    const muyCortos = entradas
      .filter(([, doc]) => String(doc?.contenido || '').trim().length < 400)
      .map(([clave]) => clave);
    expect(muyCortos).toEqual([]);

    expect(DOCS_MAP.ecosistema_vite?.contenido).toContain('mitaHmrPlugin');
    const docTutorialCero =
      DOCS_MAP['tutorial_desde_cero_cli_web_components_y_ciclo_de_vida_2026-11-30'] ||
      DOCS_MAP.tutorial_desde_cero_cli_web_components_y_ciclo_de_vida_2026_11_30;
    expect(docTutorialCero?.contenido).toContain('npx mita');
  });

  it('2. Portada index.html presenta MitaDOM v2.9.0 con 4 pasos guiados y seguimiento vivo', () => {
    const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
    expect(html).toContain('MitaDOM v2.9.0 LIVE en NPM');
    expect(html).toContain('href="/tutorial-cero"');
    expect(html).toContain('href="/glosario"');
    expect(html).toContain('href="/referencia"');
    expect(html).toContain('href="/ssr"');
    expect(html).toContain('href="/laboratorio"');
    expect(html).toContain('class="hero-steps-grid"');
    expect(html).toContain('class="hero-tracker-bar"');
  });

  it('3. CSS global define botones reales (.btn-primario/.btn-secundario) y variables WCAG AA en oscuro y claro', () => {
    const css = fs.readFileSync(path.resolve('src/style.css'), 'utf8');
    expect(css).toContain('--color-texto-secundario');
    expect(css).toContain('--color-primario-texto');
    expect(css).toContain('.btn-primario');
    expect(css).toContain('.btn-secundario');
    expect(css).toContain('.hero-step-card');
  });

  it('4. Atajo /tutorial-cero abre el Tutorial Desde 0 y actualiza document.title', async () => {
    detenerRouter = iniciarRouter();
    rutaActual.set('/tutorial-cero');
    await esperarNavegacionActual();

    expect(estadoDocActivo.get()).toBe('tutorial_desde_cero_cli_web_components_y_ciclo_de_vida_2026-11-30');
    expect(document.title).toContain('Tutorial Desde 0');
  });

  it('5. Vue 3 DX (v2.9.0): vincularModelo (v-model), computado y observar funcionan en DOM', () => {
    const input = document.createElement('input');
    document.body.appendChild(input);

    const texto = crearEstadoLocal('Mita');
    const longitud = computado(() => texto.get().length);
    const cambios = [];

    const stopModel = vincularModelo(texto, input, { trim: true });
    const stopWatch = observar(longitud, (nuevo, anterior) => cambios.push({ nuevo, anterior }));

    input.value = '  Bolivia  ';
    input.dispatchEvent(new Event('input'));
    expect(texto.get()).toBe('Bolivia');
    expect(longitud.get()).toBe(7);
    expect(cambios).toEqual([{ nuevo: 7, anterior: 4 }]);

    stopModel();
    stopWatch();
    longitud.destruir();
    texto.destroy();
  });

  it('6. Seguridad v2.9.0: validarSiguienteRutaSegura (safeNext) bloquea Open Redirects', () => {
    expect(validarSiguienteRutaSegura('/account/orders')).toBe('/account/orders');
    expect(validarSiguienteRutaSegura('//attacker.example')).toBeUndefined();
    expect(validarSiguienteRutaSegura('/\\attacker.example')).toBeUndefined();
    expect(validarSiguienteRutaSegura('https://evil.test')).toBeUndefined();
    expect(validarSiguienteRutaSegura('/sign-in')).toBeUndefined();
  });

  it('7. Data Router v2.9.0: crearRouterMemoria resuelve rutas anidadas y :params', async () => {
    const router = crearRouterMemoria([
      {
        id: 'root',
        path: '/',
        children: [
          { id: 'item', path: 'productos/:id', loader: ({ params }) => ({ id: params.id }) }
        ]
      }
    ]);
    await router.iniciar();
    await router.navegar('/productos/77');
    expect(router.obtenerDatosLoader('item')).toEqual({ id: '77' });
    router.destruir();
  });

  it('8. Suspense v2.9.0: esperarDatos muestra fallback y luego datos resueltos', async () => {
    const slot = document.createElement('section');
    document.body.appendChild(slot);

    const handle = esperarDatos({
      promesa: new Promise((r) => setTimeout(() => r({ ok: true }), 15)),
      contenedor: slot,
      fallback: '<p>Cargando...</p>',
      mostrar: (d) => `<p>Listo: ${d.ok}</p>`
    });
    expect(slot.textContent).toContain('Cargando...');
    await handle.listo;
    expect(slot.textContent).toContain('Listo: true');
  });

  it('9. Infraestructura v2.9.0: resolverManifiestoVite y crearCacheISR (MISS -> HIT)', async () => {
    const assets = resolverManifiestoVite(
      { 'src/main.js': { file: 'assets/main-1.js', css: ['assets/main-1.css'] } },
      'src/main.js'
    );
    expect(assets.scripts).toEqual(['/assets/main-1.js']);
    expect(assets.estilos).toEqual(['/assets/main-1.css']);

    const isr = crearCacheISR({ ttlSegundos: 60 });
    const r1 = await isr.obtenerORegenerar('/doc', () => '<h1>v1</h1>');
    const r2 = await isr.obtenerORegenerar('/doc', () => '<h1>v2</h1>');
    expect(r1.estadoCache).toBe('MISS');
    expect(r2.estadoCache).toBe('HIT');
    expect(r2.valor).toBe('<h1>v1</h1>');
  });

  it('10. DevTools v2.9.0: crearSnapshotDevtools retorna telemetría estructurada', () => {
    const snap = crearSnapshotDevtools({ hidratacion: { modo: 'HYBRID' } });
    expect(snap.hidratacion.modo).toBe('HYBRID');
    expect(typeof snap.timestamp).toBe('string');
    expect(Array.isArray(snap.signalsCompartidos)).toBe(true);
  });
});
