import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { iniciarRouter, esperarNavegacionActual } from '../src/router/router.js';
import { rutaActual } from 'mita-dom';
import { Logger } from '../src/utils/logger.js';
import { estadoDocActivo } from '../src/store/docsStore.js';

describe('Advanced Router (Lazy Loading & Guards)', () => {
    let detenerRouter = null;

    beforeEach(() => {
        vi.clearAllMocks();
        
        // Mock DOM Structure
        document.body.innerHTML = `
            <div id="app-container">
              <div id="vista-inicio"></div>
            </div>
        `;
        
        rutaActual.suscriptores.clear();
        vi.spyOn(Logger, 'warn').mockImplementation(() => {});
        vi.spyOn(Logger, 'info').mockImplementation(() => {});
        localStorage.clear();
        
        // Mock window.scrollTo
        window.scrollTo = vi.fn();
    });

    afterEach(async () => {
        // Esperar cualquier carga diferida de vista o layout antes de desmontar JSDOM
        await esperarNavegacionActual();
        if (typeof detenerRouter === 'function') {
            detenerRouter();
            detenerRouter = null;
        }
        rutaActual.suscriptores.clear();
    });

    it('Navigation Guard: Bloquea el acceso a /admin/logs si no hay token', async () => {
        // Redefinimos alert para que no trabe el test
        window.alert = vi.fn();
        
        detenerRouter = iniciarRouter();

        // Simulamos navegación a una ruta protegida sin token en localStorage
        rutaActual.set('/admin/logs');
        await esperarNavegacionActual();

        expect(Logger.warn).toHaveBeenCalledWith(
            expect.stringContaining('[Router Guard] Acceso denegado a /admin/logs')
        );
        expect(window.alert).toHaveBeenCalled();
        
        // No se debe haber inyectado la vista admin
        const $admin = document.querySelector('demo-admin-logs');
        expect($admin).toBeNull();
    });

    it('Navigation Guard: Permite el acceso a /admin/logs si HAY token', async () => {
        localStorage.setItem('mita_token', 'true');
        window.alert = vi.fn();
        
        detenerRouter = iniciarRouter();

        rutaActual.set('/admin/logs');
        await esperarNavegacionActual();

        // El Guard NO debe haberse disparado (no redirige a perfil)
        expect(Logger.warn).not.toHaveBeenCalledWith(
            expect.stringContaining('[Router Guard] Acceso denegado a /admin/logs')
        );
        
        // Se debe haber intentado cargar el chunk diferido
        expect(Logger.info).toHaveBeenCalledWith(
            expect.stringContaining('[Router] Lazy Loading Chunk: demo-admin-logs')
        );
    });

    it('Atajos semánticos /glosario, /referencia y /ssr resuelven su documento y actualizan document.title', async () => {
        detenerRouter = iniciarRouter();

        rutaActual.set('/glosario');
        await esperarNavegacionActual();
        expect(estadoDocActivo.get()).toBe('glosario_educativo_islas_vite_y_performance_2026-11-29');
        expect(document.title).toContain('Glosario Educativo');

        rutaActual.set('/referencia');
        await esperarNavegacionActual();
        expect(estadoDocActivo.get()).toBe('ref_overview_mitadom');
        expect(document.title).toContain('Referencia API');

        rutaActual.set('/ssr');
        await esperarNavegacionActual();
        expect(estadoDocActivo.get()).toBe('guia_ssr_hidratacion_tiempo_real_infra_y_vite_6_niveles_2026-11-29');
        expect(document.title).toContain('SSR 6 Niveles');
    });
});
