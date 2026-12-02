# vehiculos

Inventario de vehículos por origen con atributos dinámicos: listado, ficha, alta y edición, fotos, «Relacionados», vínculo a un lead, vitrina, papelera, alta y refresco desde una subasta (apibara) y la limpieza automática de lo importado que nadie compró.

## Entra y sale

- Entra: `/vehiculos`, `/vehiculos/papelera`, `/vehiculos/[id]`, la pestaña «Alta» de un origen (`features/acomodo-del-alta/`) y la fila
  «Nuevo vehículo abre en» de `/perfil` (`features/perfil/`); sale por sus entradas (`docs/MAPA.md`). El alta: `features/alta/CLAUDE.md`. Layout, categorías y orígenes (`origenes`), fases (`flujos`) y
  vistas guardadas (`equipo`) los lee la página y los pasa por props.
- No importa `cotizaciones`, `leads`, `logistica` ni `actividad`: lo suyo lo arma `src/app` (`href` de «La ganamos», `aprobadas` del «Costo estimado»,
  el título de la barra, los campos de `valoresParaCasar`, la ruta de actividad con `MARCADOR_DE_VEHICULO`). `leads` tampoco importa `vehiculos`:
  vínculo, interesados y «Relacionados» viven acá aunque se vean en la ficha del lead.
- «Compartir…» del «⋯» (`acciones-de-vehiculo.ts`, `hooks/compartir-el-vehiculo.tsx`) sólo abre `?panel=compartir-vehiculo&para=<id>`: el modal, las lecturas
  (`/vehiculos/[id]/compartir…`) y la cotización con que abre son de `cotizaciones`, unidos en `src/app`.
- `<BadgeDeSituacion>` sale por `client.ts` y lo importa `logistica`: nada pesado cuelga de ahí. `<ActualizarDatosEnElLugar>` (el ícono junto al
  botón de compartir una cotización, con su toque en un popover) va por `diferido()`: su consulta trae supabase-js. Quien lo monta vuelve a leer tras
  toda consulta que escribe, también sin datos nuevos (la base mueve la versión), y hasta que llega lo releído el ícono espera la versión que dejó la
  anterior (`useActualizarDatosDelVehiculo()`).

## Archivos clave

- `entities/filtros.ts` (`Condicion[]` neutras que `infra/` traduce), `comunes.ts` (único lugar con etiquetas fijas), `esquema.ts`
  (`validarVehiculo()`: formulario, action e importación de `datos`).
- `entities/acciones-de-vehiculo.ts` y `ofertas-del-menu-de-vehiculo.ts`: el «⋯», el mismo en la fila, la tarjeta y la ficha; «Ver ficha» (un enlace, `tipo: 'enlace'`) va primera sólo en la lista, nunca en la ficha.
- `src/app/(app)/vehiculos/[id]/bloques.ts`: los bloques de la ficha por permiso. `CLAVE_DE_EDICION` vive en `features/alta/claves.ts`,
  fuera de un `'use client'`.
- `features/subasta/hooks/use-cuenta-del-cierre.ts`: un solo temporizador por página; `DatosDelOrigen.ahora` (ISO del servidor) es el primer instante.

## Tablas

`vehiculos`, `vehiculos_imagenes`, `vehiculos_imagenes_version`, `vehiculos_interesados`, `vehiculos_vinculos`, `vehiculos_conservados`,
`vehiculos_alta_por_origen` (acomodo y campo activo del alta, una fila por origen; sólo por sus RPC, cada uno con su versión), `apibara_consultas`
y `limpieza_corridas` (sólo `service_role`), `cola_gc_*` (cola de Storage de todos los buckets), `lotes_papelera` (compartida). `vehiculos`,
`vehiculos_imagenes` y `vehiculos_interesados` son de sólo lectura para la app. Lectura `vehiculos_inventario()`. Job `situacion-al-cerrar` (`vehiculos_situacion_al_cerrar()`, 500 por corrida).

## No se rompe

- **La ficha se escribe sólo por RPC** (`vehiculo_crear`, `vehiculo_guardar`): lista cerrada de claves; `fase_id`, `publicado_web`, `lead_id` y `creado_por`
  se rechazan. `fase_id` lo escribe `cambiar_fase` y, al nacer, `vehiculo_crear` (única inicial sin nota ni requisitos; si no, «Sin fase»).
- **La situación real** (`situacion`) la calcula sólo la base (`_vehiculo_situacion()`, `trg_0_situacion`, `trg_fase_situacion`, el job): nunca una
  copia en TypeScript. El inventario siempre pide `CONDICION_POR_DEFECTO` (sin las no ganadas). El resultado (`subasta_resultado`, `subasta_resuelta_por|en`)
  sólo por RPC (`vehiculo_subasta_no_ganada`, `vehiculo_subasta_ganada`), nunca inferido de apibara. Fuera de `_vehiculo_en_tramo()` la situación es la fase.
  Cambiar sólo situación o resultado no mueve la versión ni se audita.
- **`cotizado_en`** la escribe sólo `trg_vehiculo_cotizado` (nunca retrocede; no mueve la versión ni audita). **`cierre_subasta_en`** es generada. En
  `vehiculos` no va un trigger `before` con un `when` que nombre la fila `new` entera o una columna generada.
- Toda edición manda `actualizado_en`; otra es `PT409` con quién y cuándo. En `atributos` nunca un nulo: vaciar quita la clave.
- Filtros: del layout (clave de `origenes_campos`, nunca de la URL); texto de la persona por `citar()` o `patronContiene()` antes de un `or()`. Cada filtro
  tiene dos copias, `aplicarCondiciones` y `_vehiculos_inventario_sql` (todo valor por `using`), atadas por `e2e/vehiculos-inventario-postgrest.spec.ts`.
  `buscarVehiculos()` no filtra por permiso (la RLS); `fuenteDelInventario()` es un camino, no un permiso.
- **Fotos:** elegir no sube; «Subir N» sube y **una** action registra. Sólo por RPC con la versión de las fotos (`vehiculos_imagenes_version`). Máx. 24 y una
  portada (la base), sin duplicados (hash). La app no borra objetos: eliminar encola en `cola_gc_storage` y «Deshacer» los saca.
- **Vitrina, sólo por** `vehiculo_vitrina` (estado entero, con versión, `vehiculos.vitrina` del origen). **Publicado no es «en vitrina»:** la regla vive
  en `interno.vitrina_vehiculos`, la app no la copia. Vista previa: `vehiculo_vitrina_previa()`.
- **Papelera, sólo por RPC y con resultado parcial** (versión por vehículo, lote ≤ 200). Lo que frena lo decide `_vehiculo_bloqueo()`; la causa viaja en
  `hint` y `rechazados[].causa` y `entities/avisos-de-vehiculo.ts` la vuelve acciones. Una final activa frena aunque no tenga lead. Restaurar vuelve sin
  publicar; purgar es irreversible. Se lee sólo por `vehiculos_papelera_listar()`. Un lead con vehículo vinculado no va a la papelera de leads.
- **Vínculo e interesados, sólo por RPC** (`vehiculo_vincular`, `p_lead` nulo desvincula; bloquea el lead y luego el vehículo; reemplazar exige tener el
  lead actual). El vínculo otorga permisos (con «propios», quien tiene el lead edita el vehículo). No se lee `leads`: los nombres llegan de las RPC.
- **«Relacionados»** sólo con `leads.ver`: lo que quien mira no ve llega contado (`ocultos`) y sin ningún dato; la papelera no cuenta; el cursor es una fila
  visible. Sus cuatro RPC `security definer` llevan `set random_page_cost = 1.1` o el plan genérico ordena todo un vehículo caliente.
- «Editar» y «Ver el lead» los decide la base (`editablesDe()`, `leadsVisiblesDe()`; en las RPC, `puede_vehiculo()`).
- **La limpieza automática es de la base** (`_limpieza_ancla()` y sus hermanas; `limpieza_el` calculada): nunca una copia en TypeScript. Sólo
  `importado_apibara` en origen de subasta. «Conservar» no mueve la versión.
- **apibara:** la llamada vive en la edge function; el bruto queda en `apibara_consultas` y alta y refresco sólo mandan su id (`p_consulta`). `precio`
  nunca sale de la puja; refrescar no pisa lo editado (`fusionarRefresco()`). Con 429 o clave rechazada no se consulta la línea siguiente. En el panel de
  la hoja, un VIN o lote se consulta sólo si su búsqueda volvió vacía (gasta cuota).
- «Compra directa» es el campo con `claveApibara` = `pricing.buy_now_usd`, nunca su clave.
- **El alta dice su contexto** (`p_contexto`, `PERMISO_DE_ALTA`): `suelto` (`vehiculos.crear`) o `cotizar` (`vehiculos.crear.desde_cotizar`); queda en
  `creado_desde`.
- Subasta en la lista: nombre, cuenta regresiva y «Costo estimado», en ese orden (`jerarquia-de-la-subasta.ts`; tabla: «Cierre» y el costo pegados al nombre).
- Tarjeta de la lista: nada crece sin tope (cada `dd` se corta) y `dt`/`dd` van directo en la grilla (tope de nodos).

## Ojo

- Bajo RLS los filtros sobre `atributos` no usan el GIN: lo barato es `vehiculos_origen_listado_idx`. Keyset `(creado_en, id)`; por cierre, `(cierre_subasta_en, id)`
  en el tramo 0. El cursor viaja como texto (`Date` pierde microsegundos).
- El VIN es único entre todos los vivos (puede chocar con uno que no ves); el lote, por origen y plataforma. El `id` del alta lo genera el navegador.
- En plpgsql nunca `if not (lead_id in (select mis_leads()))` (con nulo no levanta): `puede_vehiculo()`.
- `cotizacion_marcar_final` toma vehículo y luego lead, al revés que vincular: cuidar el orden de locks.
- Una foto < 480 px tiene `ruta = ruta_miniatura` (refcount 2 con una foto). Si no, la miniatura cuenta sólo si su foto existe en Storage:
  una **miniatura sin foto** la barre `storage-gc`.
- El listado dibuja una sola vista elegida en el servidor; los e2e buscan filas con `tbody tr, li article`.
- La barra de la hoja recibe `cotizado` como texto, sin `<Badge>` (arrastra Base UI a la carga en frío).
- `leerLeadVinculado()` nunca lanza y no distingue «sin vínculo» de «no se ve».
- e2e: borrar fases antes que el origen (`borrarFasesDe`) y lotes antes que la persona (`borrarLotesDePrueba`).
