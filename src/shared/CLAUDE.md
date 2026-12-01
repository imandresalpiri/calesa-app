# shared

Infraestructura transversal sin reglas de negocio: clientes de Supabase, permisos, errores como valores, formato de números y fechas, configuración y los componentes de interfaz que usan todos los módulos.

## Entra y sale

- Entra: nada de `src/modules` ni de `src/app` (`shared` sólo importa `shared`). Sale: lo consumen `app/` y las tres capas de cada módulo.
- Locale, moneda, zona, nombre, logo, color y densidad entran por props desde `app/`. La lista de archivos, en `docs/MAPA.md`.

## Archivos clave

- `lib/supabase/server.ts` (`createClient()`, uno por request); `admin.ts` (secret key, salta la RLS: ver «Ojo»).
- `lib/safe-action.ts`: `actionClient` (exige sesión; `ctx` con `supabase`, `usuarioId`, `permisos`) y `actionClientPublico`. Toda mutación.
- `lib/errores.ts`: `Resultado<T>`; `errorDePostgrest()` traduce `PT409` → conflicto y `42501` → sin_permiso.
- `lib/claves-de-nuevo.ts`: las claves de «Nuevo» (`CLAVES_DE_NUEVO`), `accionRapidaEfectiva()` y `PANEL_ACCION_RAPIDA`; el `check` de `menu.accion_rapida`
  repite la lista (`scripts/guardas/accion-rapida-y-su-check.test.ts` las compara).
- `lib/permisos.ts`: `puede()`, `CLAVES_PERMISO`; las claves de nivel (`esClaveDeNivel()`) las crea la empresa.
- `lib/formato.ts`, `lib/fechas.ts`: todo número y fecha, en el locale y la zona de la empresa; una fecha de otra zona (la de una subasta)
  con `ciudadDeLaZona()` y `abreviaturaDeZona()`. `leerNumeroTipeado()` (`lib/numero-tipeado.ts`) es el único lector de un número
  tipeado; `redondear()` (`lib/redondeo.ts`) es el `round(x::float8::numeric, n)` de Postgres bit a bit.
- `lib/paginacion.ts` (tamaños y keyset; el cursor lleva `instante`) y `lib/conteo.ts`: cómo se usan, `.claude/rules/escala.md`.
- Espejos de la base, con test: `claveDeCatalogo()` = `_catalogo_clave()` (`lib/catalogos/propios.ts`, contra PGlite); `nombreLimpio()` y
  `claveDeNombre()` = `_nombre_limpio()` y `_nombre_de_catalogo()` (`lib/catalogo/`); `lib/campos/rango.ts` = `_valor_fuera_de_rango` y
  `_campo_rango`; `lib/iconos.ts` = `_iconos_del_catalogo()`.
- `lib/catalogos/propios.ts`: lo propio de un origen o compartido: `loQueUsaElOrigen()`, `tapadoPor()` (el propio que tapa a un
  compartido), `loQueUsanLosOrigenes()`.
- `lib/email/`: `enviarEmail()`, la única puerta del correo (`EMAIL_PROVEEDOR`: `mailpit`, `resend`, `cloudflare`; `pnpm email:probar`).
- `config/esquemas.ts`: el entorno en Zod (`entornoPublico()`, `entornoDelServidor()`, `pnpm env:check`).
- `ui/diferido.tsx`: `diferido()`, con el código pedido en un efecto y puesto con un `setState` (un `lazy` revela a ≥ 300 ms); con `aviso: 'aqui'`, `respaldo(props)` se dibuja bajo «Sin conexión» si el código no llega.
- Diálogos por URL: `ui/modal.tsx`, `ui/confirmar.tsx`, `ui/drawer.tsx` (`desplazamiento="propio"`, `alto="ajustable"`, `alCostado`: no
  modal, tocar afuera no cierra). `useEnvioConVersion()`: envío con versión y conflicto («Recargar»).
- `ui/modal-de-creado.tsx`: `<ModalDeCreado>`, lo que sigue a crear desde un alta («Lead creado», «Vehículo creado»): salidas de menor a mayor
  (la última, principal, con el foco) y «Crear otro…».
- `ui/vuelta-del-foco.ts`: `abrirConVuelta()` y `useVueltaDelFoco()`: «atrás» devuelve el foco a quien abrió el panel (marca en
  `history.state` y en `sessionStorage`, porque `shallow: false` la borra); la usa `usePanelPorUrl()`.
- `ui/bloque.tsx`: `<Bloque>` es siempre una `<section>` a la vista con su `h3`, nunca plegable; el anidado (`h4`) sólo lo usa el panel
  de una fase en Configuración.
- `ui/lista/`: el patrón de toda lista (`UnaSolaVista`, `TablaDeLista`, `TarjetaDeLista`, `ConmutadorDeVista`) y `CajaDeLaLista` (la lista de
  un `<FilterShell>` que se desplaza por dentro; sus clases en `caja-de-la-lista.estilos.ts`, que comparte `<EsqueletoListado>`; su posición
  por URL en `use-posicion-de-la-caja.ts`).
- Modo Live: `lib/modo-live.ts` (cookie `modo-live`), `ui/live.ts` (`useLive()`), `ui/proveedor-del-live.tsx` (`useConmutarElLive()`).
  Qué oculta lo decide `equipo`; `shared` sólo sabe si está encendido.
- `lib/rejilla/` y `ui/rejilla/`: la rejilla libre de 12 columnas de los editores de la hoja de cotizar y del acomodo del alta
  (`ui/rejilla/CLAUDE.md`).
- `lib/acomodo/` y `ui/acomodo/`: el acomodo de un alta («Nuevo lead», el alta de vehículo de cada origen): su forma, su validación (espejo de
  `_acomodo_del_alta_motivo()`), el `ModeloDelAcomodo` que pone cada alta y el editor (`ui/acomodo/CLAUDE.md`).
- `ui/monto.tsx` (`<Monto>`), `ui/monto-en-texto.ts` (`useMontoEnTexto()`), `<MontoConDecimales>` (redondea antes como la base).
- `ui/use-salida-con-cambios.ts`: `useSalidaConCambios()` frena los enlaces y `beforeunload`; el «atrás» no se frena.
- `types/database.types.ts`: lo genera `pnpm db:types`; no se edita.

## No se rompe

- `permisos.ts` espeja la tabla `permisos` de `supabase/seed.sql` (un test lo compara). `puede()` decide qué se muestra; protege la base.
- `toFixed` está prohibido por lint; un número se escribe con `formato.ts`.
- `<Monto>` manda al DOM el monto con y sin moneda (`formatearMontoSinMoneda()`) y elige el CSS por la clase `live`: nunca un símbolo
  antes de hidratar.
- Un monto fuera del DOM (`title`, `aria-label`, aviso, título de un `<Confirmar>`) sale de `useMontoEnTexto()`, nunca de un `live ? … : …`.
- `cssDeMarca()` sólo recibe colores que pasaron por `tokensDeMarca()`: a un `<style>` nunca llega texto libre.
- `<Marca>` con `logoOscuroUrl` dibuja los dos logos y el tema elige por CSS (`data-logo`), nunca por JS.
- Registro obligatorio: cada `<Confirmar>` en `scripts/guardas/confirmar-con-url.ts`, cada `<Drawer>` en `drawers-con-salida.ts`, cada
  `<Modal>` con algo escrito en `modales-con-salida.ts`; toda lista usa `ui/lista` (`listas-con-patron.ts`).
- Cada `history: 'push'` de `src/` usa `abrirConVuelta()` y `useVueltaDelFoco()` (`scripts/guardas/paneles-con-vuelta.test.ts`).
- Sin `transition-all`: nada anima `font-size` ni el alto (`scripts/guardas/sin-transition-all.test.ts`).
- `lib/iconos.ts` es un catálogo cerrado: se guarda la clave, nunca un nombre libre ni un SVG.
- `ui/ir-a-una-fecha.tsx` y `ui/desde-una-fecha.tsx` entregan un día `YYYY-MM-DD`: el instante lo arma quien lee.

## Ojo

- `admin.ts` importa `server-only`; el lint sólo deja crearlo en los cuatro archivos que nombra `eslint.config.mjs`.
- Ningún archivo se llama `resend.ts`: el lint prohíbe importar algo llamado `resend`.
- `use-instalacion.ts` pone sus oyentes (`beforeinstallprompt`) al evaluarse el módulo, no en un efecto: el navegador avisa una sola vez.
- Esc en un diálogo lo atiende Base UI (cierra el de arriba y detiene el evento): `<Modal>` no registra el atajo «cerrar».
- Un `<Modal>` abierto desde un `<Drawer>` se dibuja dentro de los hijos del Drawer.
- Un `<fieldset disabled>` no apaga los `Switch` de Base UI: pásales `disabled`.
- `useAtajo()` responde el último registrado; con Alt, la letra sale de `KeyboardEvent.code` (en macOS Option cambia `key`).
- `nuqs` es `'use client'`: `lib/filtros` lee la URL a mano (`CLAVE_DE_CURSOR`, `CLAVE_DE_PANEL`). Con `NuqsTestingAdapter`, `waitFor`.
- Un cambio `shallow: true` con otra navegación pendiente la pisa; `useFiltros().cerrarPanel` va al servidor si la lista se está pidiendo.
- Un campo de texto en la URL no lleva `key` atada a su valor (pierde el foco): `useTextoDeUrl()`.
- `useVistaYOpciones().cerrarYLuego`: lo que abre otro panel corre al terminar de cerrarse.
- Lo creado desde un combo no revalida: `useConLosCreados()` lo sostiene en la lista hasta que la lectura lo trae.
- `avisarError()`: `no_autenticado` ofrece «Ingresar» (no redirige), `conflicto` «Recargar»; con `acciones` o `alReintentar` queda hasta
  cerrarlo.
- El `<Toaster>` no recibe el puntero: sólo los `<Button>` (`<AccionesDelAviso>`); otro control necesita `pointer-events-auto`.
- `<EsqueletoDeFichaEnDosColumnas>`: el `loading.tsx` lo importa por su ruta, no por el barril.
- Safari devuelve PNG si le pides WebP: `comprimirImagen()` reintenta en JPEG; la extensión sale de `extensionDe(blob.type)`.
- `entornoPublico()` valida al primer uso; las `NEXT_PUBLIC_*` se leen con el nombre literal.
- shadcn usa variables (`bg-primary`) que `globals.css` apunta a los tokens. Los `MENSAJE_*` de `errores.ts` también hablan de tú.
- `vitest` no limpia entre pruebas: un test que monta diálogos usa `afterEach(cleanup)`.
- La vuelta del foco se prueba con `probarLaVuelta()` (`ui/vuelta-del-foco.soporte.tsx`): cuatro por función que abre.
