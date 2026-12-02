# vehiculos/features/acomodo-del-alta

La pestaña «Alta» de un origen (`/configuracion/origenes/<id>/alta`, `origenes.gestionar` en ese origen): la tarjeta «Campo que abre activo» y el acomodo
del alta de vehículo de ese origen en el editor compartido (`src/shared/ui/acomodo/`), con el modelo de `entities/modelo-del-alta.ts` y sus controles de
muestra.

## Entra y sale

- Lee `leerLaPestanaAlta()` (`lecturas.ts`, por `index.ts`): la fila de `vehiculos_alta_por_origen` y, armado en el servidor, lo que dice la tarjeta
  (`campo-activo-de-la-pestana.ts`: lo guardado si sigue en el alta, las opciones en el orden de las tarjetas y el nombre del de fábrica).
- Sale por `pantallas/origen-alta`: `TarjetaDelCampoActivo` (su modal, `?panel=campo-activo`, diferido) y `AcomodoDelAltaDeVehiculoDiferido` (trae
  dnd-kit) con el layout entero del origen, sus categorías y si la consulta de subastas está encendida.
- Guarda con `guardarAcomodoDelAltaDeVehiculo` y `guardarCampoActivoDelOrigen` (`actions/`: `origenes.gestionar` en el origen; las RPC
  `vehiculo_alta_acomodo_guardar` y `vehiculo_alta_campo_activo_guardar`, cada una con su versión). Nulo vuelve el de fábrica. Tras guardar,
  `olvidarAltaDelOrigen()`: el próximo alta de esa pestaña del navegador lo lee. El borrador del editor: `acomodo-del-alta-de-vehiculo:<origen>:<versión>`.

## Archivos clave

- `components/acomodo-del-alta-de-vehiculo.tsx` — arma el modelo y entrega a `<AcomodoEditable>` la action (con el origen), el borrador y `<ControlDeMuestra>`.
- `components/control-de-muestra.tsx` — cada control del alta como lo dibuja el modal, con datos de prueba e ids `muestra-*`; «Traer de la subasta» es el
  pegado apagado o, con la consulta apagada, su aviso.

## No se rompe

- El acomodo y el campo activo se escriben sólo por sus RPC, con versión: no chocan entre sí (dos versiones). La base valida la forma
  (`_vehiculo_alta_acomodo_motivo()`) y que el campo activo esté en el alta de ese origen.
- La tarjeta del campo activo se edita en todo ancho; el acomodo, desde 1.024 px (debajo, en sólo lectura, lo decide el editor compartido).
