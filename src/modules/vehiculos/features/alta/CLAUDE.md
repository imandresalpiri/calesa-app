# vehiculos/features/alta

El alta y la edición de un vehículo. El alta es un modal ancho con las tarjetas del acomodo de su origen (docs/GLOSARIO.md › «Acomodo
del alta»), como «Nuevo lead»: el mismo en el inventario (`?panel=nuevo`, le sigue «Vehículo creado», `?panel=vehiculo-creado&para=<id>`)
y en la hoja de cotizar (`?panel=nuevo-vehiculo`, elige lo creado). La edición (`?editar=<id>`) es ese modal y ese formulario con lo guardado.

## Entra y sale

- `PanelesDeVehiculo` (inventario y ficha) monta los tres una vez por pantalla, diferidos con `useAbiertoAlgunaVez()`; la tecla `N` vive ahí
  (`use-nuevo-con-n.ts`), no en el modal. `AltaDelInventario` llega de la página: permiso, apibara, la preferencia de quien crea para ese origen,
  `paraCotizar` (armado en `src/app`: `vehiculos` no importa `cotizaciones`) y el creado que leyó el servidor tras recargar.
- La hoja de cotizar monta `ModalDelAlta` y `CuerpoDelAlta` desde `panel-para-cotizar/components/alta-al-cotizar.tsx`. Lo que cambia entre las
  dos entradas viaja en `DestinoDelAlta`: qué hacen cerrar y guardar y, al cotizar, lo precargado, lo pegado a la subasta y que sin red no se crea.
- `useLecturaDelAlta()` lee en el navegador la fila de `vehiculos_alta_por_origen` (acomodo, campo activo y enlaces por alta; un minuto en memoria; `olvidarAltaDelOrigen()` la tira; si
  falla, el de fábrica sin avisar). Mientras, `EsqueletoDelAlta` del tamaño del formulario de fábrica.
- Crea con `crearVehiculo` (`vehiculo_crear`, `p_contexto`); edita con `guardarVehiculo` (`components/edicion-de-vehiculo.tsx` → `cuerpo-de-la-edicion.tsx` →
  `edicion-cargada.tsx`): sin «Traer de la subasta», sin el paso «creado» y, sin red, no guarda.

## Archivos clave

- `components/modal-del-alta.tsx`: el modal queda montado; `cuerpo-del-alta.tsx` (esqueleto o formulario) cambia adentro y el pie va al del modal
  (`EnElPie`). `alta-de-vehiculo.tsx` es el del inventario.
- `components/formulario-del-alta-de-vehiculo.tsx` y `controles.ts`: un control por clave del acomodo (los comunes, los campos del layout, «Traer
  de la subasta»). El foco del campo activo, con `foco-del-alta.ts` de `shared/ui/acomodo` (`#pegado-de-subasta` para lo pegado), al llegar leído.
- `hooks/use-al-guardar-del-alta.ts`: Enter y «Crear vehículo» → «Vehículo creado»; `Ctrl/Cmd+S` → cierra y avisa con «Abrir ficha»;
  `Ctrl/Cmd+Enter` y, con más de un enlace por alta, un pegado de varias líneas → queda abierto en el campo activo. Enter en el campo de una
  línea de «Traer de la subasta» (1 enlace por alta, `features/subasta/components/pegado-de-subasta.tsx`) trae y no crea. Lo que sigue a guardar sale por `use-tras-el-envio.ts`.
- `hooks/vehiculo-creado-en-memoria.ts`: «Vehículo creado» se dibuja sin esperar al servidor; tras recargar, con lo que lee la página.

## No se rompe

- Del alta a «Vehículo creado» y de vuelta se **reemplaza** la URL (ningún modal sobre otro; «atrás» no reabre el alta).
- Cerrar con algo escrito pregunta en el pie del modal; el borrador y las verificaciones (VIN, lote) son los de siempre.
