# origenes

Orígenes de vehículos configurables (subasta/apibara o manual), su layout de campos, sus datos clave y sus categorías. Al crear uno nacen, por trigger y en la misma transacción, sus dos flujos, de logística y de repuestos (con sus reglas, sin fases; «Usa repuestos» apagado), y los campos de su tipo. Uno de subasta nace con **un campo por cada dato normalizado que devuelve apibara** (el catálogo), todos encendidos. **No** nace una fórmula: «fórmula pendiente» es no tener una fila `publicada`.

## Entra y sale

- `/configuracion/origenes`: sólo los orígenes que quien mira abre (tope 100 con aviso); cada tarjeta es un enlace «Abrir <origen>» con su «⋯»
  hermano (`accionesDeLaTarjeta()`, eliminar en `?panel=eliminar-origen&origen=<id>`). En el Modo Live, `ListaDeOrigenes soloLectura`.
- La página del origen (`[id]/(pestanas)/fases|planilla|hoja|tarjeta|campos|alta|categorias`): `src/app` arma migas, selector, cabecera y pestañas con
  su ⚠ (`faltaDeCadaPestana()`); Fases, Planilla, Hoja y Tarjeta son de `flujos` y `cotizaciones`, y Alta de `vehiculos`, que este módulo no conoce. `/[id]`
  sin pestaña va a la última abierta (`equipo`: «Última pestaña del origen»). Los datos del origen, en el drawer `?panel=datos`
  (`PANEL_DATOS_DEL_ORIGEN`).
- **La puesta en marcha** (glosario): `src/app` arma cada paso con el editor de su pestaña (`puesta-en-marcha/abrir.ts`, una vez por pedido).
  `entities/puesta-en-marcha.ts`: lo hecho se deriva de lo que hay, nada guarda un «paso actual». «Seguir la puesta en marcha»
  (`[id]/seguir-la-puesta-en-marcha.ts`) lee la fórmula de trabajo sólo si el origen está activo, sin fórmula activa y con el permiso del cotizador.
- **Para cotizar y mover** (glosario, `entities/pasos.ts`): Fórmula y Tarjeta miran la fórmula **activa** (`origenes_resumen().formula_publicada`,
  `tarjeta_publicada`); a dónde lleva cada paso y su motivo, `src/app/(app)/configuracion/origenes/pasos.ts`; las pestañas, `acceso.ts` y `pestanas.ts`.
- `leerLayout()` trae también los campos desactivados: quien consume filtra `activo`. `leerDatosClave()` resuelve la lista con los de fábrica si
  está vacía; las claves comunes son columnas de `vehiculos` en snake_case (`anio`, `categoria_id`, `url_origen`). `useLayoutActivo()` los trae ya resueltos.
- **«Usa repuestos»** (`entities/usa-repuestos.ts`, `pantallas/origen-repuestos.ts`): se escribe sólo por `origen_usa_repuestos_guardar` (`origenes.gestionar`,
  versión; al apagar, más abiertos que los confirmados da `PT409`); cuántos, `origen_repuestos_abiertos` (201). Lo dibuja `src/app` en Fases.
- Depende de `equipo` (`origenes.gestionar`). **No** depende de `empresa`, `flujos` ni `vehiculos`: lo trae la página por props o lo cuenta
  `origenes_resumen()`. `equipo` nunca importa este módulo.

## Archivos clave

- Espejos del SQL con test: `entities/datos-clave.ts` (`errorDeDatosClave()` ↔ `_origen_datos_clave_error()`, `DATOS_CLAVE_DE_FABRICA` ↔
  `_origen_datos_clave_de_fabrica()`, juego común `casos-de-datos-clave.json` para Vitest y `db:probar`), `entities/origen.ts`
  (`motivoParaNoEliminar()` ↔ `origen_eliminar()`), `entities/preconfiguraciones.ts`, `entities/catalogo-apibara.ts` (`_apibara_catalogo()`,
  también contra `e2e/fixtures/apibara/`) y `CLAVES_RESERVADAS` (`_origen_clave_reservada()`).
- **El motor de campos es de `shared`** (`lib/campos`, `ui/campos`); `CampoDeLayout` = `CampoBase` + lo del origen.
  `features/campos/components/editor-de-campos.tsx` le suma las casillas de dato clave (`hooks/use-datos-clave.ts`) y los «Comunes».

## Tablas

`origenes` (`datos_clave`, hasta 4, `check` con `_origen_datos_clave_forma()`), `origenes_campos`, `origenes_campos_grupos`, `categorias`: sólo
lectura para la app, se escriben por RPC (`origen_*`, `categoria_*`, `origenes_resumen`, `categorias_con_uso`). El motor `_campo_*`, `_campos_*`,
`_atributos_*` lo comparten los leads. Triggers: `origen_crear_flujo`, `origen_preconfigurar_campos`, `origen_tipo_inmutable`,
`origen_datos_clave_de_fabrica`, `origen_campo_validar`, `origen_activo_requerido` (en `vehiculos` y `cotizaciones`).

## No se rompe

- Crear un origen es un solo INSERT. La clave sale del nombre en el servidor y no cambia.
- El **tipo** no cambia (decide campos, regla `aduana` y mapeo con apibara): equivocado y sin uso, se elimina y se crea de nuevo.
- Con vehículos, cotizaciones, proyectos de repuestos, esperas de otro flujo o fórmula publicada **no se elimina**: se desactiva (reversible); no recibe vehículos ni cotizaciones nuevos y sus
  fichas se siguen viendo.
- Un campo con datos no cambia de tipo ni se elimina: **quitar es desactivar** (el dato queda en `vehiculos.atributos`). Uno `es_sistema` no
  cambia de clave. Volver requerido no toca vehículos: el trigger valida al escribir.
- Toda edición manda su `actualizado_en` (nulo se rechaza). El orden es relativo («después de X») y renumera 10, 20, 30… sólo lo que cambia.
- **`clave_apibara` es una ruta** con puntos (`pricing.estimated_cost.median`), única por origen, sólo en subasta. Los 17 `es_sistema` llevan su
  ruta; los extra van sin tarjeta, sin filtro y **no públicos**. `cilindros`, `enciende_y_anda`, `nota_subasta`, `banderas_subasta` son manuales.
- **Un dato nuevo de la API no crea un campo solo:** Campos avisa, «Agregarlos» los crea y los vehículos
  se llenan al refrescarse.
- Un campo de origen no es `correo` ni `documento`. Marca, modelo, año, VIN, lote y precio son columnas de `vehiculos`; lo demás, `atributos`.
- `valor_defecto` sólo precarga el alta de un vehículo, la base nunca lo aplica; cambiar el tipo o quitar la opción lo limpia.
- **Campo principal**: activo y nunca `moneda`; marcar otro desmarca el anterior en la misma llamada (con su versión) y desactivarlo lo
  desmarca. `origen_campo_guardar` y `origen_campo_eliminar` toman el origen `for no key update` antes que el campo; un `23505` sale `PT409`.
- **Datos clave**: comunes del tipo (lote, plataforma y enlace sólo en subasta) o campos activos; se guardan enteros con la versión del origen
  (un campo inactivo da `PT409`). Desactivar o eliminar un campo lo quita de la lista en la misma llamada, sin mover la versión si no estaba.
  `DATOS_COMUNES` espeja `camposComunes()` de `vehiculos` (`src/app/(app)/configuracion/origenes/datos-comunes.test.ts`).
- El aviso de impacto va **dentro** del panel del campo; `origen_campo_impacto` cuenta la papelera.
- **Grupo de campos**: FK compuesta con `origen_id` (`origenes_campos_grupo_fkey`); lo que nace con texto pasa por
  `_origen_campo_grupo_asegurar()`; uno desactivado sólo vale para conservar el que el campo ya tiene. El combo del panel crea con
  `crearGrupoDelOrigen` sin revalidar (el campo está a medio llenar); el drawer `?panel=grupos` revalida `/configuracion/origenes` y sin
  `origenes.gestionar` se abre de sólo lectura.
- Categoría: un nivel de anidado, un nombre por lugar sin mayúsculas; con subcategorías activas no se desactiva; con subcategorías o vehículos no
  se elimina.
- Entra quien tiene `origenes.gestionar`; de sólo lectura, `flujos.configurar`, `cotizaciones.configurar` o `logistica.catalogos.gestionar`
  **en ese origen** (la base pide el permiso en algún origen; el filtro por origen es de `src/app`). Fases la abre `flujos.configurar` o
  `logistica.catalogos.gestionar` (sólo con los catálogos, el diagrama en lectura). No hay `origenes.ver`.
- Plataformas: las de `integraciones.config.plataformas` (techo) y `origenes.apibara_plataformas`; sin elegida, las de la integración.

## Ojo

- `pluralDe()` es una regla (vocal → s, consonante → es, z → ces, -ón → -ones); si falla, la salida es una columna `sustantivo_plural`.
- `<fieldset disabled>` no apaga el `Switch` de Base UI.
- Promover un atributo a columna es migración + fila en `origenes_campos`; no desde la UI.
- **No es el origen del lead** (`origenes_lead`, en `leads`).
