# vehiculos/features/perfil

La fila «Nuevo vehículo abre en» de Preferencias en `/perfil` y su modal (`?panel=nuevo-vehiculo-abre-en`): un select por origen activo donde la
persona da de alta (`vehiculos.crear` o `vehiculos.crear.desde_cotizar`), con el campo que abre activo para ella (docs/GLOSARIO.md › «Campo que
abre activo»).

## Entra y sale

- `src/app/(app)/perfil/nuevo-vehiculo.ts` arma la fila: los orígenes (`origenesDondeDaDeAlta()`), la preferencia de cada uno
  (`vehiculos.alta.campo_activo.<origen>`) y el layout sólo de los que tienen algo elegido. `leerNuevoVehiculoDelPerfil()` (`lecturas.ts`, por
  `index.ts`) lee el alta de esos y devuelve el texto de la fila, lo elegido que sigue en el alta (con su nombre) y cuántos orígenes hay.
- La fila la dibuja `equipo` (`nuevoVehiculo` de `TarjetasDelPerfil`: el texto y el panel); su «⋯» abre el panel. El modal sale por `pantallas/perfil`
  (`NuevoVehiculoAbreEn`, diferido: lo pide la primera apertura).
- Al abrir, el modal lee la lista con `leerOrigenesDelPerfil()` (`actions/`, de sólo lectura) y cada select, el layout (`useLayoutActivo()` de
  `origenes`) y el alta de su origen (`useLecturaDelAlta()`, la misma memoria de un minuto que el alta). Guarda con `guardarPreferencia()` de
  `equipo`, sólo los orígenes cambiados y de a uno; nulo borra la preferencia (manda el origen). Tras guardar, `olvidarAltaDelOrigen()` de cada
  uno y `router.refresh()`.

## No se rompe

- La opción nula dice qué pone hoy el origen («Lo que pone el origen (Marca)»): `campoQueAbreActivo()` sin la elección propia.
- Una elección que ya no está en el alta se muestra como «Lo que pone el origen» y no se borra (la resolución la salta).
- La lista de orígenes no viaja en el documento de `/perfil` (con 100 orígenes lo pasaría de su presupuesto): sólo la fila, lo elegido y cuántos.
