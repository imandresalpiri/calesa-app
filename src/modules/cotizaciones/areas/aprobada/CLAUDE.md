# cotizaciones › aprobada

El área `aprobada` de `cotizaciones`: la cotización aprobada de cada vehículo. Ficha del módulo: `../../CLAUDE.md` › «Áreas». Dominio y reglas:
`docs/COTIZADOR.md` › «La cotización aprobada».

## Qué es

Cada vehículo tiene a lo sumo una cotización **aprobada** (`cotizaciones_aprobadas`, una fila por vehículo con el primer resultado congelado). Nace aprobada la
primera activa; quien tiene `cotizaciones.aprobar` en el origen elige otra; si la aprobada se invalida o va a la papelera, la releva la más antigua activa.
No es la **Final**. `client.ts` vacío; `index.ts` sólo lleva las lecturas por página que unen las pantallas de `src/app`; `composicion.client.ts` (la lectura
de «De este vehículo») la importa sólo su hook.

## En la pantalla

- **La guardada** (hueco `Insignias`, antes de las de `comentarios`): todos los que ven la cotización ven la insignia «Aprobada»; quien tiene la clave ve
  «Aprobar» (una isla que al entrar pasa a la insignia). Sin vehículo, inválida o sin la lectura de la marca, el botón queda apagado con su motivo
  (`motivoParaNoAprobar`); sin lectura nunca se inventa una marca. Lo leído se le anota al núcleo (`anotarAprobada()`): «Hacer privada» sale apagada en la
  aprobada.
- **Una privada pregunta antes** (glosario: «Cotización privada»): aprobarla la hace pública y «Deshacer» no la vuelve privada. «Aprobar…» abre
  `<DialogoDeAprobarPrivada>` en `?panel=aprobar-privada&para=<id>&desde=fila|guardada|vehiculo|ficha|comparar` (`useAprobarPrivadaPorUrl(desde)`: `desde` evita
  que dos lugares de la misma pantalla abran dos); en la guardada avisa además que lo no guardado se pierde y, al entrar, `router.refresh()`. «De este
  vehículo», las tarjetas de la ficha y Comparar no preguntan por la marca leída: la base rechaza sin `p_hacerla_publica` (22023, `hint privada` →
  `CAUSA_PRIVADA`) y `alSerPrivada` abre la misma pregunta. Registrado en `scripts/guardas/confirmar-con-url-papelera.ts`.
- **Sin `<Confirmar>` para una pública:** aprobar es reversible. `aprobarLaCotizacion()` es una función, no un hook (sin `useAction`: el JS en frío de la
  guardada está al tope); aplica lo devuelto con `alCambiar` y avisa con «Deshacer» 10 s si llegó `anterior`. **La action no revalida ni refresca**
  (remontaría lo tipeado en la hoja).
- Errores: el texto de la base (PT409 con quién y cuándo + «Recargar», 42501, 22023, 23514); sin red, «Sin conexión: no se aprobó…»; inesperado tras llegar,
  «No sabemos si se aprobó: recarga para verlo.» + «Recargar». Ninguna cifra en un `aria-label` ni en un `title`.
- **Las lecturas por página**, de ≤ 100 ids y sin consultar si no hay ids: `leerAprobadasDeVehiculos(ids)` (el «Costo estimado» de `/vehiculos` y de la ficha
  del vehículo, RPC `cotizaciones_aprobadas_de_vehiculos`, con `modo` nulo sin modo o sin permiso) y `leerAprobadasDeCotizaciones(ids)` (el listado). El
  monto cruza como texto (`monto::text`).
- **De este vehículo** (`features/aprobada/components/de-este-vehiculo/`): en la guardada, la línea bajo la cabecera (`BajoLaCabecera`) y la sección bajo la
  hoja (`Debajo`) comparten `leerOtrasDelVehiculo()` (`cache()`); sin otras, sin vehículo visible o si falla, nada. La lista es una isla que pide su código y
  su primera página al acercarse y lee `cotizaciones_de_este_vehiculo` de a 10 hasta 100 (`useDeEsteVehiculo`, con `ultimo` como único guardián). En el
  resumen es la pestaña «De este vehículo» (`?pestana=vehiculo`, `pantallas/aprobada-resumen.ts`). `filasALaVista()` ordena: la que se mira («Esta»; si no
  entra en la primera página llega con `p_esta`), la aprobada y el resto. «Aprobar esta» va en las demás (`aprobarEn` lo manda el servidor;
  `motivoParaNoAprobarEsta()`: el permiso, inválida y, con una final a la vista, `HAY_FINAL`).
  Tras aprobar o deshacer relee su primera página y avisa a las otras islas del vehículo (`avisarAprobada()`, `useAlCambiarLaAprobada()`): «Aprobar» de la
  cabecera se pone al día sin refrescar la hoja.
- **Las casillas** (`conCasillas` con `volverA`): hasta 3, en el orden de la lista, se sueltan las que ya no están (`entities/aprobada/eleccion-para-comparar.ts`).
  El h2 lo dibuja el servidor con una ranura vacía (`ID_DE_LA_RANURA_DE_COMPARAR`) y la isla pone «Comparar» ahí con un portal: el título nunca se vuelve a
  montar y las casillas viajan sólo en el chunk diferido.
- **La ficha del vehículo** dibuja su fila de tarjetas (`TarjetasDelVehiculo` de `pantallas/aprobada-fichas.ts`, con la fila que le da el listado por hueco)
  y reutiliza `useDeEsteVehiculo`, `useAprobarEsta`, la casilla y «Comparar». La **cotización destacada** sale de esa misma lectura (la aprobada, que es la
  final cuando la hay); `ranuraDeLaFicha()` le dice a la ficha, antes de leer las tarjetas, qué reservar. La del lead suma
  `cotizaciones_destacadas_del_lead()` (`infra/listado/tarjetas-del-lead.client.ts`). El modal de un grupo del listado suma las casillas con
  `CompararDelGrupoDiferido` (`pantallas/aprobada-listado.ts`).
- **Desde el servidor:** `leerPaginaDeEsteVehiculo({ vehiculoId, cursor })` es la misma lectura con cursor opaco (uno que no se lee pide la primera); la usa
  el vehículo de ejemplo del editor de artes, con `filasALaVista()` y `tituloDeLaFila()`.
- **Comparar cotizaciones** (`/cotizaciones/comparar`, `pantallas/aprobada-comparar.ts`): `leerParaComparar(ids)` lee en paralelo una
  `cotizacion_hoja_guardada` por id (sin recálculo) y las marcas (`COLUMNAS_PARA_COMPARAR`); una columna que falla lleva su error, y si fallan las marcas
  falla la página. `veredictoDeComparar()` dice si se comparan (ningún 42501, un solo vehículo) y `compararCotizaciones()` arma en el servidor las filas
  alineadas por nodo, con «falta» y la diferencia contra la primera columna. `TablaDeComparar` mueve la aprobada sin recargar (`useAprobarEsta`).
- **El listado**: «Aprobar» del «⋯» llama a `aprobarLaCotizacion()` con la versión de la página y `alCambiar` refresca (no hay hoja que perder). No se
  ofrece en la que ya es la aprobada.

## En la base

`cotizacion_aprobar(id, versión)` y el mantenimiento al confirmar: `docs/COTIZADOR.md`. `cotizaciones_de_este_vehiculo()` y
`cotizaciones_aprobadas_de_vehiculos(ids)` son invocadoras y nombran el modo con `_nombre_del_modo()` (definer: a quien tiene `cotizaciones.ver` del origen;
una llamada por versión y modo). Pruebas: `supabase/tests/areas/aprobada/`, `scripts/carreras/cotizaciones-aprobada.mjs`,
`supabase/tests/medir-cotizaciones-aprobadas.sql` y `medir-cotizaciones-de-este-vehiculo.sql`.
