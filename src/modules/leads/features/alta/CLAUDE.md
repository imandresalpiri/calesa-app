# leads/features/alta

«Nuevo lead» (`?panel=nuevo-lead`), el alta del shell: un modal ancho con las tarjetas del lead en dos columnas, que abre en el **campo que
abre activo**, guarda con un solo botón («Crear lead») y sigue con **«Lead creado»** (`?panel=lead-creado&para=<id>`).

## Entra y sale

- Sale por `shell.ts`: `AltaDeLead` lo monta el layout `(app)` con `leads.crear`, y recibe `puedeEditar` (`leads.editar`) y
  `puedeConfigurar` (`leads.configurar`): dentro del módulo nadie pregunta por el rol. `useAbrirNuevoLead()` y `adelantarElAlta()`, también del
  shell; `useAbrirAltaParaElegir(clave)` para otra pantalla.
- Con `?elegir=<clave>` (cotizar, repuestos, vincular turno) guardar elige al creado (`elegirElCreado`, en `?<clave>=<id>`) y no abre «Lead creado».
- Lee en el navegador al abrirse (`leerDatosDelAlta`: contexto y layout, un minuto en memoria); tras recargar «Lead creado», `leerLeadCreado(id)`.
  Quien cambia el campo que abre activo (Configuración, el perfil) llama `olvidarDatosDelAlta()`.
- `/perfil` › Preferencias: `leerCampoActivoDelPerfil(propio)` (dos textos al documento) y `CampoActivoDelPerfil` por `pantallas/perfil` (diferido:
  lee las opciones al abrir el modal y guarda la preferencia con `guardarPreferencia`).

## Archivos clave

- `components/marco-del-alta.tsx` — el único `<Modal ancho="extenso">`, siempre montado; el formulario dibuja en sus ranuras (`EnElMarco`) y le
  dice qué cierra Esc, el campo activo y si está guardando (`useAjustesDelMarco`). `usePasoAOtroPanel()`: el foco no vuelve al cerrar.
- `components/alta-cargada.tsx` — el estado (`useAltaDeLead`), los atajos, el cierre con cambios y el foco (`hooks/foco-del-alta.ts`).
- `components/formulario-del-alta.tsx` — las tarjetas de `tarjetasDelAlta()` (`entities/tarjetas-del-alta.ts`), un `<Bloque>` cada una, en
  `@container/alta` con dos columnas desde 64 rem; el orden del DOM es el de las tarjetas (lo sigue el primer error).
- `hooks/use-envio-del-alta.ts` — `crear(despues)`: `'modal'` (el botón y Enter), `'otro'` (`Ctrl/Cmd+S`) o `'seguimiento'` (`Ctrl/Cmd+Enter`);
  `hooks/use-al-guardar-del-alta.ts` decide qué sigue.
- `components/modal-de-lead-creado.tsx` (diferido) — «Anotar el primer seguimiento» (principal, con `leads.editar` y el lead en la cartera),
  «Ver la ficha» y «Crear otro lead»; lo recién guardado sale de `hooks/lead-creado-en-memoria.ts` (uno tomado del limbo, de la base).

## No se rompe

- Lo escrito vive en `AltaCargada`, fuera del popup, y en el borrador `lead-nuevo` (con `extras`): cerrar no lo pierde; «Descartar» sí.
- Cerrar con algo escrito pregunta en el pie (`useCierreConCambios` + `ConfirmarDescarte`); mientras guarda no se cierra (`bloqueado`).
- «Lead creado» reemplaza la entrada del alta, e ir a la ficha reemplaza la suya: «atrás» vuelve a donde se estaba. Una sola
  `useVueltaDelFoco('panel')` para los dos.
- Sólo se navega tras guardar con `navigator.onLine`; sin red, `Ctrl/Cmd+Enter` abre «Lead creado».
- Lo que importa el shell (`alta-de-lead.tsx`, `marco-del-alta.tsx`, `use-panel-de-alta.ts`, `entities/lead-creado.ts`) no trae zod ni
  entidades pesadas: viaja en el JS de todas las pantallas (`e2e/presupuesto-js.spec.ts`).
