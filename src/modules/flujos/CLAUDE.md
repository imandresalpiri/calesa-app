# flujos

Motor único de flujos: fases, transiciones, requisitos (documento | dato | espera), roles por fase y transición, reglas por flujo, jubilar/eliminar, revisión de coherencia y la RPC `cambiar_fase` que mueve vehículos y repuestos.

Lo abierto, en `docs/PENDIENTES.md`.

## Entra y sale

- Entra: la pestaña Fases de cada origen (logística o `?flujo=repuestos`) y Repuestos › Configuración («Sin vehículo»), cada una con un **flujo fijo** (`FlujoFijo`; `{ origenId }` es sólo logística); mover desde `logistica` y `repuestos`.
- Sale: las fases de un origen (`leerFasesDeOrigen`, también jubiladas; vacía en un origen recién creado), `leerFlujoDeOrigen` con sus `reglasActivas`, «Qué falta» (`leerParaMoverDe`, que `logistica` envuelve) y las actions de mover; API en `docs/MAPA.md`.
- Mover pide `flujos.mover` o `flujos.mover.cualquiera` en el origen; un ítem de repuesto, `repuestos.mover` global (`puedeMoverUnRepuesto`), nunca `flujos.mover`. El lote y `destinosDeLaFase` son sólo de vehículos.
- No importa ningún módulo: `<PantallaDelFlujo>` recibe de `src/app` orígenes y roles.

## Áreas

- El núcleo (`areas/nucleo/`, `entities/flujo.ts`, `entities/fase.ts`, `infra/queries/`, `features/configuracion/`) y siete áreas: `fases`, `transiciones`, `requisitos`, `reglas`, `documentos`, `revisar`, `mover`.
- La raíz sólo hace `export *`; un área no importa otra ni la raíz, el núcleo no importa áreas (`scripts/guardas/areas-de-flujos.test.ts`).
- **Huecos** (`HuecosDelFlujo`): las áreas se enchufan al editor en `src/app/(app)/configuracion/_flujo/huecos.ts`; los contextos son del núcleo y sin proveedor no marcan, ordenan, crean ni vinculan nada.

## Archivos clave

- **Diagrama:** `disponerDiagrama`, `entities/posiciones-del-diagrama.ts` (la guardada gana; `cambiosAlMover` guarda también las que no tenían, para que nada salte), `entities/edicion-del-lienzo.ts`. Arrastrar una caja **no cambia el orden**.
- Sólo `components/diagrama/` importa `@xyflow/react`, y sólo por `import()` desde `diferidos.tsx` (`scripts/guardas/xyflow-diferido.test.ts`).
- Todas las escrituras del lienzo van por una cola (`use-escritura-del-lienzo.ts`): una a la vez, con la última versión conocida; un `PT409` descarta lo pendiente con su aviso.
- **Espejos de la base, con test:** `entities/fases/reglas-de-fase.ts` ↔ `_fase_validar()` (PGlite), `entities/requisitos/claves.ts` ↔ `claves_dato_requisito(ámbito)`, `entities/reglas/catalogo.ts` ↔ el check y `_flujo_regla_admitida`, `claveDeCatalogo` ↔ `_catalogo_clave`, `quienMueve` ↔ `_puede_mover` (sólo UX: el candado es `cambiar_fase`).

## No se rompe

- `cambiar_fase` es la única que mueve (`fase_id` de vehículos e ítems): acceso antes del candado, `for no key update` de la unidad, vista previa, fase esperada (`PT409` que nombra a quien movió), rechazos `23514`, nota, historial y actividad. Todo rechazo lleva su código en `hint` (`acceso`, `unidad`, `conflicto`, `transicion`, `rol`, `requisitos`, `nota`) y la app lo muestra como campo (`porCampo`).
- Mover no toca `vehiculos.actualizado_en` ni audita `vehiculos.update` (consta como `unidad.fase_cambiada`). `cambiarFase` no revalida: la pantalla hace `router.refresh()`.
- `cambiar_fase_lote`: 1–200 unidades; sólo atrapa `PT409`, `23514`, `42501` y `22023`.
- `evaluar_requisitos` y `unidad_llego_a_fase` no son de `authenticated`: los llaman `definer` que ya miraron el acceso.
- Quitar lo que pide la fase actual (documento, declaración, transporte, pago confirmado, gasto de tributos) toma la unidad `for share` antes de mirar la fase (`supabase/tests/areas/{aduana,dinero}/`).
- Cadena y bandeja (`logistica_cadena_*`, `logistica_bandeja_grupo`, `logistica_unidad`) son `security definer`: alcance = el menor de `logistica.ver` y `vehiculos.ver` (`_logistica_alcance`); con «propios», parten de `_logistica_lo_propio`, no de un predicado por fila. Toda consulta empieza por `origen_id`, fuera de la papelera, sobre `vehiculos_cadena_idx`.
- `fase_desde` existe si y sólo si hay fase (`vehiculos_fase_desde_coherente`, `trg_0_fase_desde_coherente`); «Sin fase» es `fase_id` nulo.
- Una fase con historial o unidades (también en la papelera) no se elimina: se jubila. `fase_eliminar` y `fase_impacto` aplican la misma `_fase_uso()`; sus conteos llegan como tope + 1 (`conteoAcotado(n, 50)`).
- La versión de toda la configuración es `flujos.actualizado_en` (trigger `flujo_version()`). Toda RPC de configuración llama `_flujo_para_editar` antes de leer o escribir y `_flujo_tocar` al final, y devuelve esa versión; `authenticated` no ejecuta los dos.
- `authenticated` no escribe `fases`, `flujos` ni `flujos_reglas`: todo por RPC (lista cerrada de claves, `hint` = el campo, `23505` con mensaje humano).
- `flujos_reglas` (sin fila = apagada) sólo por `flujo_regla_cambiar`: apagar con uso → `23514`, también para `service_role` (trigger `flujo_regla_apagar_validar`). La app pregunta antes (`flujo_regla_impacto`, `en_uso`) y no escribe.
- La oferta de transporte vacía ofrece todo; filtra lo ofrecido y nunca invalida lo guardado.
- `fases.es_subasta` sólo en el flujo de un origen de subasta y nunca con `es_final`; puede haber varias (`supabase/tests/areas/flujos/fases-subasta.sql`).
- Un requisito nace informativo; volverlo bloqueante muestra cuántas unidades quedan «fuera de regla» y pide confirmar. `bloqueante` sólo lo manda el interruptor, nunca el formulario.
- Las esperas se evalúan al entrar a la fase y nunca mueven en cascada; una nueva mira el otro flujo de su origen (`fase_requisito_validar`).
- Un propio activo con la clave de un compartido lo **tapa** en su flujo: no se ofrece para algo nuevo, pero nada se reescribe.
- Sólo un tipo de documento sin uso se elimina; con uso se desactiva. El uso se pide sólo a quien puede cambiar el grupo (a los demás, `42501`).

## Tablas

`flujos`, `flujos_reglas`, `fases`, `fases_transiciones`, `fases_roles`, `fases_transiciones_roles`, `tipos_documento`, `fases_requisitos`, `historial_fases`, `flujos_transporte_oferta`. El flujo de repuestos de un origen lleva `origen_repuestos_id` (`origen_id` es sólo de logística); sin él es «Sin vehículo»: en repuestos nunca se busca «el» flujo por `ambito`. `puede_configurar_flujo` decide la clave.

## Ojo

- Editar una salida manda acción y nota y luego los roles **con la versión que devolvió la primera**; limitar a un rol que quien configura no tiene acota, no otorga.
- La clave de URL `eliminar` la comparten salidas, requisitos y agenda: cada hook abre sólo con su valor.
- «Deshacer» de las reglas usa la última versión conocida (`useEscrituraDeReglas`), no la del toast.
- El formulario de la fase se reinicia con `key` (`fase.id` + versión); la pestaña Reglas no se desmonta al guardar.
- Un aviso de «Revisar» (modal del botón «Avisos del flujo», `?panel=avisos-del-flujo`) abre su fase con un botón «Ir a la fase», nunca un `<Link>` ni `<AbrirResumen>`: los specs vecinos buscan `[data-abre-resumen]` y enlaces por nombre. `useFaseAbierta().abrir` limpia el `?panel=`: un solo paso que cierra el modal y abre la fase.
- Clave de dato nueva = caso en `_requisito_dato_cumplido()` **y** en `claves_dato_requisito()`, o la UI la ofrece y la RPC la rechaza.
- `fases.demora_dias`: nulo hereda `ajustes_empresa.demora_dias_default`, 0 apaga la alerta; un solo lector (`alertas_demora`).
- El vehículo nace en la fase inicial sólo si no hay nada que decidir (`vehiculo_crear`: una sola inicial activa, sin nota, sin bloqueantes ni roles que excluyan); si no, sin fase. Entrar al nacer no pide `flujos.mover`.
- La posición no se audita (`docs/LECCIONES.md`): una columna de `fases` va a la lista `update of` de `web_revalidar`, o renombrar no revalida la web; una sólo visual, a los `when`.
- Una columna de `fases`, `fases_requisitos` o `tipos_documento` que deba viajar en la copia va también a `flujo_copiar_fases`.
- `evaluar_requisitos` busca por `documentos_unidad_tipo_idx`, nunca con `is not distinct from` (recorre los de todas las unidades).
- `flujos.activo` no lo lee nadie: no filtres por él sin decidir qué apaga.
