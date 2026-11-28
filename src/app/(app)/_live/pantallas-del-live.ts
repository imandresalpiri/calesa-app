import type { AreaDelLive } from '@/modules/equipo'

// El área del Modo Live de cada `page.tsx` y `route.ts` de `(app)` (rutas relativas a `src/app/(app)`). Cada archivo llama a
// `ocultoEnElLive('<área>')`, `<SiSeVeEnElLive area="<área>">` o `rutaOcultaEnElLive('<área>')` con la de acá
// (`scripts/guardas/live-en-las-paginas.test.ts`). `siempre-visible`: lo que no muestra nada sensible (los tipos de cambio, que la barra
// ya enseña).
export const PANTALLAS_DEL_LIVE: Readonly<Record<string, AreaDelLive | 'siempre-visible'>> = {
  'page.tsx': 'inicio',
  'tablero/page.tsx': 'tablero',

  'vehiculos/page.tsx': 'vehiculos',
  'vehiculos/[id]/page.tsx': 'vehiculos',
  'vehiculos/papelera/page.tsx': 'siempre-oculto',

  'cotizaciones/page.tsx': 'cotizaciones',
  'cotizaciones/nuevo/page.tsx': 'cotizaciones',
  'cotizaciones/[id]/page.tsx': 'cotizaciones',
  'cotizaciones/comparar/page.tsx': 'cotizaciones',
  'cotizaciones/[id]/compartir/route.ts': 'cotizaciones',
  'cotizaciones/[id]/compartir/fotos/route.ts': 'cotizaciones',
  'cotizaciones/[id]/compartir/arte/route.ts': 'cotizaciones',
  'cotizaciones/[id]/compartir/arte/[plantilla]/route.ts': 'cotizaciones',
  'artes/page.tsx': 'cotizaciones',
  'artes/imagenes/[id]/route.ts': 'cotizaciones',
  'artes/logos/[variante]/route.ts': 'cotizaciones',
  'artes/fotos/[vehiculo]/[foto]/route.ts': 'cotizaciones',
  'artes/ejemplo/vehiculos/route.ts': 'cotizaciones',
  'artes/ejemplo/vehiculos/[id]/route.ts': 'cotizaciones',
  'artes/ejemplo/vehiculos/[id]/cotizaciones/route.ts': 'cotizaciones',
  'artes/ejemplo/cotizaciones/[id]/route.ts': 'cotizaciones',
  'artes/[id]/pdf/route.ts': 'cotizaciones',
  'cotizaciones/[id]/imagen/route.ts': 'cotizaciones',
  'cotizaciones/[id]/pdf/route.ts': 'cotizaciones',
  'cotizaciones/papelera/page.tsx': 'siempre-oculto',

  'leads/page.tsx': 'clientes',
  'leads/[id]/page.tsx': 'clientes',
  'leads/importar/page.tsx': 'clientes',
  'leads/exportar/route.ts': 'clientes',
  'leads/papelera/page.tsx': 'siempre-oculto',

  'logistica/page.tsx': 'logistica.cadena',
  'logistica/aduana/page.tsx': 'logistica',
  'logistica/bandeja/page.tsx': 'logistica',
  'logistica/bandeja/[grupo]/page.tsx': 'logistica',
  'logistica/embarques/page.tsx': 'logistica',
  'logistica/embarques/[id]/page.tsx': 'logistica',
  'logistica/fase/[fase]/page.tsx': 'logistica',
  'logistica/gastos/page.tsx': 'logistica',
  'logistica/vehiculo/[id]/page.tsx': 'logistica',

  'repuestos/page.tsx': 'repuestos.estadisticas',
  'repuestos/[id]/page.tsx': 'repuestos',
  'repuestos/[id]/cotizaciones/[cotizacion]/page.tsx': 'repuestos',
  'repuestos/configuracion/catalogos/page.tsx': 'repuestos',
  'repuestos/configuracion/cotizador/page.tsx': 'repuestos',
  'repuestos/configuracion/flujo/page.tsx': 'repuestos',

  'configuracion/inicio/page.tsx': 'origenes.lectura',
  'configuracion/origenes/page.tsx': 'origenes.lectura',
  'configuracion/origenes/[id]/route.ts': 'origenes.lectura',
  'configuracion/origenes/[id]/(pestanas)/planilla/page.tsx': 'origenes.lectura',
  'configuracion/origenes/[id]/(pestanas)/hoja/page.tsx': 'origenes.lectura',
  'configuracion/origenes/[id]/(pestanas)/tarjeta/page.tsx': 'origenes.lectura',
  'configuracion/origenes/[id]/(pestanas)/campos/page.tsx': 'siempre-oculto',
  'configuracion/origenes/[id]/(pestanas)/categorias/page.tsx': 'siempre-oculto',
  'configuracion/origenes/[id]/(pestanas)/fases/page.tsx': 'siempre-oculto',
  'configuracion/origenes/[id]/puesta-en-marcha/route.ts': 'siempre-oculto',
  'configuracion/origenes/[id]/puesta-en-marcha/campos/page.tsx': 'siempre-oculto',
  'configuracion/origenes/[id]/puesta-en-marcha/datos/page.tsx': 'siempre-oculto',
  'configuracion/origenes/[id]/puesta-en-marcha/flujo/page.tsx': 'siempre-oculto',
  'configuracion/origenes/[id]/puesta-en-marcha/formula/page.tsx': 'siempre-oculto',
  'configuracion/origenes/[id]/puesta-en-marcha/listo/page.tsx': 'siempre-oculto',
  'configuracion/origenes/[id]/puesta-en-marcha/publicar/page.tsx': 'siempre-oculto',
  'configuracion/origenes/[id]/puesta-en-marcha/tarjeta/page.tsx': 'siempre-oculto',
  'configuracion/origenes/nuevo/page.tsx': 'siempre-oculto',
  'configuracion/cola-web/page.tsx': 'siempre-oculto',
  'configuracion/empresa/page.tsx': 'siempre-oculto',
  'configuracion/empresa/comprobantes/page.tsx': 'siempre-oculto',
  'configuracion/empresa/integraciones/page.tsx': 'siempre-oculto',
  'configuracion/empresa/monedas/page.tsx': 'siempre-oculto',
  'configuracion/equipo/page.tsx': 'siempre-oculto',
  'configuracion/leads/page.tsx': 'siempre-oculto',
  'configuracion/leads/campos/page.tsx': 'siempre-oculto',
  'configuracion/modo-live/page.tsx': 'siempre-oculto',
  'configuracion/roles/page.tsx': 'siempre-oculto',
  'configuracion/web/page.tsx': 'siempre-oculto',
  'configuracion/web/ajustes/page.tsx': 'siempre-oculto',
  'configuracion/web/faqs/page.tsx': 'siempre-oculto',
  'configuracion/web/guias/page.tsx': 'siempre-oculto',
  'configuracion/web/guias/[id]/page.tsx': 'siempre-oculto',
  'configuracion/web/legales/page.tsx': 'siempre-oculto',
  'configuracion/web/testimonios/page.tsx': 'siempre-oculto',

  'agenda/page.tsx': 'siempre-oculto',
  'chat/page.tsx': 'siempre-oculto',
  'actividad/page.tsx': 'siempre-oculto',
  'actividad/reciente/page.tsx': 'siempre-oculto',
  'datos/page.tsx': 'siempre-oculto',
  'datos/exportar/route.ts': 'siempre-oculto',
  'notificaciones/page.tsx': 'siempre-oculto',
  'perfil/page.tsx': 'siempre-oculto',

  'tipos-de-cambio/imagen/route.ts': 'siempre-visible',
  'tipos-de-cambio/texto/route.ts': 'siempre-visible',
}

// Lo mismo para `(editor)` (rutas relativas a `src/app/(editor)`): las pantallas a pantalla completa, fuera del marco de `(app)`.
export const PANTALLAS_DEL_LIVE_DEL_EDITOR: Readonly<
  Record<string, AreaDelLive | 'siempre-visible'>
> = {
  'artes/[id]/page.tsx': 'cotizaciones',
}
