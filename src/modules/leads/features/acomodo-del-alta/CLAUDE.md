# leads/features/acomodo-del-alta

El editor del **acomodo del alta** (docs/GLOSARIO.md) en Configuración › Leads › Formulario de alta (`/configuracion/leads/alta`, `leads.configurar`):
«Nuevo lead» en un lienzo con datos de prueba, sus tarjetas en la **rejilla libre** de 12 y sus controles en orden, como la hoja de cotizar.

## Entra y sale

- Sale por `pantallas/acomodo-del-alta`: `AcomodoDelAltaDiferido` (trae dnd-kit) con `DatosDelAcomodo` (lectura y versión de `leerAjustesDeLeads()`, el
  layout y lo de muestra de `leerContextoDeAlta()`: tipos, orígenes, máximo de extras). Desde 1.024 px el editor; debajo, sólo lectura a 412 px.
- Guarda con `guardarAcomodoDelAlta` (`actions/`: `leads.configurar`, `alta_acomodo_guardar` con la versión); nulo restablece el de fábrica. Tras guardar,
  `olvidarDatosDelAlta()`: el próximo alta lo lee.
- URL: `?pieza=tarjeta-<id>|campo-<clave>` (el inspector, `Drawer alCostado`), `?vista=escritorio|celular`, `?panel=restablecer-acomodo`.

## Archivos clave

- `hooks/use-editor-del-acomodo.ts` — el acomodo de trabajo (lo leído al día con el layout: `completarElAcomodo()`), la pieza elegida y cada edición: las
  reglas son puras en `entities/edicion-del-acomodo.ts` y `edicion-de-los-campos.ts` (lo que no se hace se anuncia con su porqué).
- `hooks/use-guardar-acomodo.ts` — versión, lo guardado, `hayCambios`, el borrador de la pestaña (`acomodo-del-alta:<versión>`) y los fallos (conflicto con
  «Si recargas, se pierde lo que no guardaste.»).
- `hooks/use-arrastre-del-acomodo.ts` + `caida-en-el-acomodo.ts` — dnd-kit: la tarjeta cae en una celda libre (`medirLaRejilla()`); el control, entre
  los de la tarjeta bajo el puntero (`data-control-del-alta`).
- `components/lienzo-del-acomodo.tsx` — la misma `<RejillaDelAlta>` del alta (con `lienzo`: `data-rejilla`, `data-pieza`, la marca) dentro de
  `<MarcoEscalado>`; los controles salen de `controles-de-muestra.tsx` (ids `muestra-*`, nunca los del alta).

## No se rompe

- Nada se corre solo: una tarjeta va a un lugar libre o no se mueve; ningún campo se quita (se apaga en «Campos»); quitar una tarjeta pide que esté vacía.
- El inspector aplica en el acto: no tiene formulario propio (`drawers-con-salida.ts`); lo no guardado lo cuida `BarraDeCambiosSinGuardar`.
- Lo que se guarda pasa antes por `limpiarParaGuardar()` y `validarElAcomodo()` (el espejo de lo que valida la base).
- dnd-kit y la rejilla del lienzo viajan sólo en el diferido (`docs/RENDIMIENTO.md`).
