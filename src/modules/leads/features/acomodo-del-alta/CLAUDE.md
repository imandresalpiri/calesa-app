# leads/features/acomodo-del-alta

El acomodo de «Nuevo lead» en Configuración › Leads › Formulario de alta (`/configuracion/leads/alta`, `leads.configurar`): el editor compartido
(`src/shared/ui/acomodo/`) con el modelo de leads (`entities/modelo-del-acomodo.ts`) y sus controles de muestra.

## Entra y sale

- Sale por `pantallas/acomodo-del-alta`: `AcomodoDelAltaDiferido` (trae dnd-kit) con `DatosDelAcomodo` (lectura y versión de `leerAjustesDeLeads()`, el
  layout y lo de muestra de `leerContextoDeAlta()`: tipos, orígenes, máximo de extras).
- Guarda con `guardarAcomodoDelAlta` (`actions/`: `leads.configurar`, `alta_acomodo_guardar` con la versión); nulo restablece el de fábrica. Tras guardar,
  `olvidarDatosDelAlta()`: el próximo alta lo lee. El borrador de la pestaña: `acomodo-del-alta:<versión>`.

## Archivos clave

- `components/acomodo-del-alta.tsx` — arma el modelo con el layout y entrega a `<AcomodoEditable>` la action, el borrador y `<ControlDeMuestra>`.
- `components/controles-de-muestra.tsx` — cada control de «Nuevo lead» como lo dibuja el alta, con `valorDeMuestra()` e ids `muestra-*`.

## No se rompe

- Lo que se guarda pasa por `validarElAcomodo()` con los obligatorios de leads (nombre y teléfono): el espejo de `_alta_acomodo_motivo()`.
