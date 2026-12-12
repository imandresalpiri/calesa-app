# logistica

Operación diaria del flujo: cadena, mover con vista previa, documentos con aprobación y vencimiento, embarques y contenedores, aduana, gastos y pagos, notas, alertas por demora y margen.

Tarea de oro: `e2e/logistica-tarea-de-oro.spec.ts`.

## Entra y sale

- Entra: acciones en `/logistica/*`, subidas, pagos por confirmar, cron de alertas
- Sale: la unidad (`leerUnidad`: nula si no existe, está en la papelera o no se ve), `rutaDeLaUnidad(id, clave?)` (`?hueco=<tarjeta>`; `pagos` → `dinero`), `CLAVE_DE_ORIGEN_DE_LOGISTICA` (la única clave de URL del origen), `leerTelefonosDelCliente` (decide la RPC; `estaEnLogistica` es la pista para pedirla) y la lectura de cada área, para `tablero`, `vehiculos`, `web` y `repuestos`.
- Depende de `vehiculos`, `origenes`, `empresa`, `equipo`, `flujos` y `agenda` («Pedirlo»: `leerQuienesPuedenRecibir` y `darTareaVinculada`, funciones de servidor; ningún componente de `agenda` entra al JS).
- No importa `repuestos` ni `vehiculos/relacionados`: `src/app/(app)/` compone «Relacionados» (`relacionados?: ReactNode`), el hueco «Repuestos» (`logistica/huecos-de-la-unidad.tsx`) y el panel de un ítem (`repuestos/item-abierto.tsx`, con `pantallas/unidad-item.ts`).

## Áreas

- `nucleo` (unidad, panel, huecos, tarjetas, selección del lote, catálogos), `cadena`, `mover`, `documentos`, `transporte`, `aduana`, `dinero` y `alertas`; en `features|entities|infra/<área>/`, `areas/<área>/` y `pantallas/<área>*.ts`.
- La raíz sólo hace `export *`. Un área no importa otra y el núcleo no importa ningún área (`scripts/guardas/areas-de-logistica.test.ts`): lo compartido va al núcleo.

## Archivos clave

- **Hoy** (`/logistica`): un `abrirLaPestana` y dos `Suspense` (cadena y bandeja del día); en el Modo Live la bandeja ni se lee. La fila se mueve sin Zod.
- **Huecos:** cada área declara los suyos en `pantallas/` (`HUECOS_DE_<ÁREA>_EN_LA_UNIDAD`; `-grupo`, `-enlace`, `-catalogos`) y sólo `src/app` los junta. Se dibuja con alguna de sus claves **en el origen de la unidad** y su regla de `flujos_reglas` activa; el orden es `ORDEN_DE_HUECOS`.
- **Tarjetas** (`docs/GLOSARIO.md` › «Tarjeta de la unidad»): `TARJETA_DEL_HUECO` es un `Record` (una clave nueva exige tarjeta); «Qué falta» va al costado, sin tarjeta. La tarjeta monta sus huecos sólo al abrir `?hueco=<tarjeta>` y deja desde el primer render un ancla `data-bloque-del-hueco` por hueco (`abrirHueco` la encuentra). Su resumen lo lee el servidor con tope y lo arma una función pura `entities/<área>/resumen.ts`; si falla, `resumenQueNoSeLeyo` y la tarjeta se abre igual.
- Cada hueco va en su `LimiteDelHueco` y su `diferido()` con `aviso: 'aqui'`. La página de la unidad cambia de disposición sólo por CSS (`@container/unidad`): el mismo DOM en todo ancho. `useEnLaPagina()` dice si un área está en la página o en un drawer.
- `pantallas/unidad-esqueletos.ts` es para `loading.tsx`: el barril de `unidad-pagina` bajaría su chunk dos veces.
- Claves de URL y `data-*` entre áreas: `entities/nucleo/paneles-de-la-unidad.ts`.
- **Barra:** `src/app/(app)/logistica/barra-de-logistica.tsx` en cada página, no en el layout (un layout no recibe `?origen=`). Sin `?origen=`, el último origen (`logistica.ultimo_origen`), sin redirigir; la unidad marca el de su vehículo y no lo guarda. Cada pestaña de área es un `EnlaceDeLogistica`.
- **Ítem de repuesto:** el panel abre una `UnidadAbierta` con su `flujoId` (`esUnidadDeVehiculo` estrecha). Un hueco sin variante `repuesto` no va en un ítem. En el panel de un ítem, un hueco se abre con `?seccion=` (`CLAVE_DE_SECCION_DEL_ITEM`): un `?panel=` lo cerraría. Su «Qué falta» es el renglón «Paso» (`PasoDelRepuesto`, datos en `delPaso`). Su historial es la línea de tiempo de 5 cambios (`HistorialDelItem`, `pantallas/mover-item.ts`) con «Ver todo» en `?seccion=historial`. Su transporte: el popover «Transporte del repuesto» (`pantallas/transporte-del-repuesto.ts`), `guardarTransporteDelItem` (`p_repuesto`; oferta, `contenedores_para_el_item`) y `seguirAlVehiculo` (vacía lo propio).

## No se rompe

- El panel exige `logistica.ver` en el origen **y** que la RLS de `vehiculos` deje leer la fila.
- Los teléfonos del cliente sólo por `logistica_cliente_telefonos()`, nunca leyendo `leads` ni `leads_telefonos`; su `lead_id` (el enlace a la ficha) llega sólo con `logistica.cliente.ver` en el origen.
- Un vehículo se abre siempre en su página (`/logistica/vehiculo/[id]`), nunca en un drawer.
- Una subasta no ganada no cuenta (cadena, demoradas, «Por aprobar», `alertas_demora`): `vehiculos_cadena_idx` es parcial y toda consulta que lo usa lleva el literal `situacion <> 'no_ganada'` (`supabase/tests/areas/situacion/cuenta.sql`).
- «Qué falta»: las acciones de cada requisito se resuelven en el servidor (`resolverAccionesDeQueFalta`): ni permisos ni reglas viajan al navegador; `accionesADibujar` filtra sólo lo que sabe el DOM.
- Mover envía `faseEsperada = unidad.faseId`; un ítem no ofrece «Pedirlo».
- «Qué falta»: alto fijo (en un ítem, del renglón) y **un** modal que se aparta ante otra capa (`?dialogo=` en un ítem).
- Un documento no se aprueba en la fila de la bandeja: se aprueba mirando el archivo. Editar y eliminar: a quien aprueba o sube; decide la base.
- Se sube por hash (`<unidad>/<sha>.<ext>`) y recién entonces `registrarDocumentos`. Las URL de las miniaturas, juntas (`urlsDeLasMiniaturas`).
- `monto_base`, «pagada» y «faltan» de la aduana (pagada: todos sus vehículos con un gasto vivo de tributos; un comprobante no es un pago) y el estado de embarques y contenedores los calcula la base.
- Un pago confirmado nunca se edita ni se elimina; su sello lo pone el trigger (`pago_sellos`). `pago_anular` y `pago_eliminar` no dejan sin pago vivo a un proyecto con un ítem en una fase que pide `proyecto.pago_cliente`.
- El margen sin venta devuelve `null`: «Sin venta registrada», nunca $0; un 0 verdadero es un monto.
- Documentos, gastos, pagos, notas y el transporte (1:1) cuelgan **siempre** de la unidad (`vehiculo_id | repuesto_id`, uno y sólo uno). El embarque es dueño de naviera, puertos y fechas; sin embarque son del vehículo (`transportes_embarque_sin_propios`). Una unidad va en un contenedor o un embarque, no en los dos, y de su origen.
- En una fase no se quita lo que esa fase exige como bloqueante (triggers); si pasa igual, queda «fuera de regla», no se expulsa.
- Puertos, navieras y categorías de gasto se desactivan, no se eliminan.
- Las opciones del transporte y del gasto son lo que ofrece el origen **más lo ya guardado** (rotulado): nunca se vacía un campo.
- Los huecos de un grupo de embarques se ofrecen por permiso sin mirar la regla del flujo; la base exige por unidad.

## Tablas

`documentos`, `puertos`, `navieras`, `transportes` (se lee por `transportes_con_embarque`), `embarques`, `contenedores`, `tipos_contenedor` (fijo, por migración), `declaraciones_aduana`, `declaraciones_vehiculos`, `categorias_gasto`, `gastos`, `pagos`, `notas`. Buckets `documentos` (privado, URL firmada) y `comprobantes` (`comprobante_puede`).

- Catálogos, transporte, gastos y pagos se escriben sólo por RPC, con el id del intento al crear y la versión al guardar (`PT409` → «Recargar» conserva lo escrito). Las notas, directo bajo la RLS de `notas`, sin «Borrar» (la policy de lectura rechaza el borrado suave).
- La oferta de transporte (`flujo_oferta()`) y mover son de `flujos`.
- Alertas: `alertas_demora()` y `documentos_vencimientos()` (sus jobs) avisan con el menor alcance; `trg_alertas_cerrar_al_mover` cierra los `demora_fase` al mover.

## Ojo

- `entities/dinero/listas.ts` manda sólo las claves que acepta cada RPC: una de más da `22023`.
- `entities/dinero/reparto.ts` repite la aritmética de `gastos_prorratear` sólo para la vista previa; el `lote` es el id del intento.
- `ModalDondeViaja` va **fuera** del `<form>` del hueco: su `submit` subiría por el portal.
- «Visto»: registran la página de la unidad y la lista de gastos y pagos (`?vehiculo=`), no el drawer. Aduana no marca: su fila es una declaración.
- Aduana › «Agregar vehículos» (`?panel=agregar-vehiculos`): `declaracion_vehiculos_para_elegir()` en el navegador; se escribe la composición entera.
- Un requisito de dato con su regla apagada se pide en `flujos`, pero su hueco aquí no se dibuja.
