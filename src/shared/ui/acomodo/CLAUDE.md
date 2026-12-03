# shared/ui/acomodo

El editor del **acomodo del alta** (docs/GLOSARIO.md): un alta en un lienzo con datos de prueba, sus tarjetas en la **rejilla libre** de 12 y sus
controles en orden, como la hoja de cotizar. Lo usan «Nuevo lead» (`/configuracion/leads/alta`) y el alta de vehículo de cada origen
(`/configuracion/origenes/<id>/alta`). La forma y las reglas puras están en `src/shared/lib/acomodo/`.

## Entra y sale

- Entra por `acomodo-editable.tsx`: `<AcomodoEditable>` con `DatosDelEditor` (lo leído y su versión, el `ModeloDelAcomodo` del alta, `dibujarMuestra`
  y `ComoSeGuarda`: la Server Action, la clave del borrador y qué se olvida tras guardar). Desde 1.024 px el editor; debajo, sólo lectura a 412 px.
- `<RejillaDelAlta>`: las tarjetas colocadas en su rejilla (con las de abajo, en grupos de filas); la dibujan el alta de cada módulo y el lienzo.
- URL: `?pieza=tarjeta-<id>|campo-<clave>` (el inspector, `Drawer alCostado`), `?vista=escritorio|celular`, `?panel=restablecer-acomodo`.

## Archivos clave

- `use-editor-del-acomodo.ts` — el acomodo de trabajo (lo leído al día con los campos: `completarElAcomodo()`), la pieza elegida y cada edición: las
  reglas son puras en `lib/acomodo/edicion.ts` y `edicion-de-los-campos.ts` (lo que no se hace se anuncia con su porqué).
- `lib/acomodo/alineacion.ts` — de qué lado va cada pieza y en qué orden se lee (`colocarLasTarjetas()` lo aplica); `edicion-de-la-alineacion.ts` la cambia
  desde el inspector (`lados-del-editor.ts`: «Va» y «Campos, por defecto»).
- `controles-de-la-tarjeta.tsx` — los controles de una tarjeta en su sub-rejilla; con unos arriba y otros abajo, dos (`data-grupo-de-campos`).
- `use-guardar-acomodo.ts` — versión, lo guardado, `hayCambios`, el borrador de la pestaña (`<claveDelBorrador>:<versión>`) y los fallos (conflicto con
  «Si recargas, se pierde lo que no guardaste.»).
- `use-arrastre-del-acomodo.ts` + `caida-en-el-acomodo.ts` — dnd-kit: la tarjeta cae en una celda libre (`medirLaRejilla()`); el control, entre los
  de la tarjeta bajo el puntero (`data-control-del-alta`).
- `lienzo-del-acomodo.tsx` — la misma `<RejillaDelAlta>` del alta (con `lienzo`) dentro de `<MarcoEscalado>`; los controles los dibuja quien usa el
  editor (`dibujarMuestra`, ids `muestra-*`, nunca los del alta).

## No se rompe

- Nada se corre solo: una tarjeta va a un lugar libre o no se mueve; ningún campo se quita (se apaga en «Campos»); quitar una tarjeta pide que esté vacía.
- La fila del diseño se guarda, se elige y se anuncia; la dibujada (`lugarDibujado()`) va en la rejilla, la marca de soltar y los bordes.
- El orden sale de `colocarLasTarjetas()` (DOM, `Tab`, celular), nunca de `order`. Mover una pieza no cambia su «Va»: el control que sigue a su tarjeta
  sigue a la de llegada.
- Cada eslabón entre la tarjeta y sus controles estira (`grid`): si uno no, «Abajo» no se nota.
- El inspector aplica en el acto: no tiene formulario propio (`drawers-con-salida.ts`); lo no guardado lo cuida `BarraDeCambiosSinGuardar`.
- Lo que se guarda pasa antes por `limpiarParaGuardar()` y `validarElAcomodo()` con los obligatorios del modelo (el espejo de lo que valida la base).
- Ningún módulo entra aquí: lo propio de cada alta llega por el modelo y las props. dnd-kit viaja sólo en el diferido de cada página
  (`docs/RENDIMIENTO.md`).
