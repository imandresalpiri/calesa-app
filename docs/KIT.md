# El kit de proyecto

La plantilla de la que se crea cada proyecto nuevo: una app Next 16 + Supabase + Tailwind 4 sin dominio, con el flujo de trabajo de
`calesa-app` ya armado. Un proyecto nace con **una sola forma de trabajar**: una rama, un PR con auto-merge que decide el CI y, para una
tanda de tareas que corre sola, el orquestador (`docs/FLUJO.md`, `scripts/orquestador/README.md`; varios en una máquina se reparten el
límite de Claude: `scripts/orquestador/README.md` › «Uno por proyecto»). No trae piloto, coordinador, compuertas ni los agentes
`planificador` y `auditor`.

## Qué trae

- **`scripts/flujo/`** — estado, publicar con auto-merge y seguir la cola de integración, limpiar ramas, cerrar la construcción.
- **`scripts/orquestador/`** — la cola en los issues `cola`: un carril, una sesión de `claude -p` y un PR por tarea.
- **`.github/workflows/ci.yml`, `.github/acciones/`** — el CI por niveles, también en la cola de integración (`merge_group`);
  `Listo · todo en verde` es el único check que `main` exige. La cola pide un repo público de una organización (o Enterprise); sin
  ella el auto-merge integra sin probar el PR combinado con `main` ni proteger el orden de las migraciones.
- **`.claude/`** — settings, hooks (bloquean lo peligroso, lintean, verifican al terminar), reglas, skills `entregar`, `feature`,
  `revisar` y el agente `revisor` (sin poder editar).
- **`scripts/guardas/`, `scripts/nivel.mjs`, `scripts/e2e-dirigidos.mjs`, `scripts/e2e-afectados.mjs`** — guardas de `pnpm test` y
  qué e2e corre un PR (CI) y la sesión (local).
- **`scripts/lib/stack-local.mjs`, `scripts/worktree/`** — los puertos por bloque y por carril (a, b, c) y el worktree con su stack.
- **`.proyecto/proyecto.yaml`, `scripts/proyecto/manifiesto.mjs`** — quién es el repo (abajo).
- **`scripts/contratos/`** (`pnpm contrato:generar`, `probar`, `tipos`, `usar`) — los contratos de base entre repos (abajo).
- **`src/shared`, `design/tokens.css`, `supabase/`, `e2e/`** — la app base: entorno con Zod, clientes de Supabase, `safe-action`,
  paginación, fechas y formato, correo; tokens OKLCH; una migración base y las pruebas `rls-en-todo`, `privilegios-de-anon`, `escala`,
  `humo`.
- **No viajan:** `scripts/proyecto/proyecto.sh`, `nuevo-proyecto.mjs` y `publicar-proyecto.mjs` de `scripts/kit/`, `scripts/semilla/`
  y `docs/semillas/` (validador, semilla de ejemplo v2 —turnero: app y web—, sus lecciones, plantilla del manifiesto).

**El CI del kit prueba lo que sale del kit.** Los jobs de proyecto (`base`, `e2e-build`, `e2e`) se saltan en la plantilla (salida
`plantilla` del job `cambios`, por `.kit/plantilla`). En su lugar, «kit · proyecto de ejemplo» corre las pruebas del generador y del
validador de semillas (`SEMILLA_EXIGE_PYYAML=1`), genera los dos repos de `scripts/semilla/ejemplo/` en una raíz temporal y corre en
cada uno `pnpm install`, `lint`, `typecheck`, `test` y `db:probar`.

## El manifiesto del proyecto

Cada repo sabe quién es leyendo **sólo** su copia `.proyecto/proyecto.yaml` (esquema `proyecto/v1`: la copia es el manifiesto entero).
El esquema vive en `docs/semillas/proyecto.plantilla.yaml` del kit y lo comprueba
`python3 _herramientas/kit/scripts/semilla/validar_semilla.py --manifiesto <archivo>`; `scripts/proyecto/manifiesto.mjs` revisa lo que
el kit usa y, si falla, dice el campo y ese comando. El kit lleva uno de ejemplo (`proyecto: cambiar-slug`) que el generador reemplaza.

Quién lo lee:

- **`scripts/lib/stack-local.mjs`** (`baseDelRepo`, `proyectoDelRepo`) **y `scripts/worktree/preparar.sh`** — `puertos.bloque` o
  `puertos.heredado` (calesa-app, 546xx: no se mueven) y el `nombre` del repo para la pila de cada carril
  (`<proyecto>-<rol>-<carril>`: con el slug solo, app y web chocarían). **Sin manifiesto: el bloque 5 y un aviso por stderr.**
- **`scripts/flujo/publicar.sh`, `estado.sh`, `scripts/orquestador/orquestador.sh`** — la cuenta de `github` para el token de `gh`
  (sin manifiesto, la del remoto); el orquestador toma además `PROYECTO` (`<proyecto>-<rol>`) si `config.env` o `config.local.env` no
  lo fijan.
- **`scripts/kit/nuevo-proyecto.mjs`** — lo escribe (el `z_<slug>/proyecto.yaml` suelto y la copia de cada repo); a cada repo nuevo,
  el primer bloque de `[5,6,7,8,9,1,2,3]` que no use ningún `<raíz>/z_*/proyecto.yaml`.
- **`scripts/contratos/`** (`manifiesto.ts`) **y el job `contrato`** — `provee`, `consume` y `contratos[]` (`tipo`, `vigentes`,
  `proveedor`, `consumidores`), revisados aparte: un contrato mal escrito no tumba los puertos ni el orquestador.

- El repo propio es el que se llama como el remoto `origin` (o su carpeta); si no, el de ese nombre en `github` o ese `rol` (un repo
  recién creado vive en `z_<proyecto>/<rol>` sin remoto). Un manifiesto de un solo repo no necesita el nombre.
- Dos manifiestos con el mismo bloque, o un `--bloque` ocupado, hacen fallar al generador nombrando los archivos.
- Sin manifiesto, el nombre de la pila sale del `project_id` de `supabase/config.toml` (con aviso); sin ninguno, falla.

## Contratos entre repos

Un repo provee un contrato de base (vistas, RPC, tipos y permisos de un esquema propio) y otro lo consume; ninguna CI mira la base de
otro repo. El orden de un cambio, quién escribe cada archivo y qué rompe una versión: `.claude/rules/contratos.md`. Lo que decide
`scripts/contratos/`:

- La introspección es **una** `select` sobre `pg_catalog` que devuelve `jsonb`, sin `set` de sesión: la corre el psql del contenedor
  (`docker exec`) y, en las pruebas, PGlite, con el mismo SQL. Sin `pg` (pediría `@types/pg`).
- Nombres de tipo desde `nspname` (los de `pg_catalog` con `format_type`), nunca según el `search_path`; orden en JS por código, nunca
  `localeCompare`. Texto `JSON.stringify(…, null, 2)` con claves en orden fijo: la guarda de versiones publicadas compara bytes, así que
  `contratos/`, `.proyecto/contratos/` y `src/shared/types/contratos/` van en `.prettierignore` (los tipos, también fuera de ESLint).
- Permisos efectivos (`has_*_privilege`, con PUBLIC y pertenencia a roles): lo que vive quien llama.
- `contrato:probar` revisa `vigentes` ∪ {la de `provee`} y compara los tipos contra todos los del esquema; `contrato:usar` sólo lo
  encadenado a `.schema('<esquema fijado>')`. `generar` y `probar` exigen el esquema en `[api] schemas` de `supabase/config.toml`: sin
  él todo daría verde y el consumidor recibiría un 404.
- `ci-cambios.sh` dispara `contrato` y `contrato-uso` también con lo que esos jobs corren (sus scripts, el lector del manifiesto, la
  pila, el CI, las dependencias) y lee el diff con `--no-renames`.
- Tipos TS con la forma de `Database` (`Database & Contrato<Id>`); `Json` sólo si se usa (el consumidor corre con `noUnusedLocals`).
- `contrato` levanta la pila sólo si el repo provee algo (paso `rol`: `cambios` no instala dependencias); `contrato-uso` no usa base.
  Los dos se saltan en la plantilla. `src/shared/types/contratos/` no dispara `shared` del Nivel 2.

## Crear un proyecto

Con la skill `/semilla-a-repo <slug>` (`.claude/skills/semilla-a-repo/SKILL.md`): guardas, ensayo, una ronda (effort y GitHub), crear y
verificar, tipos con Docker, GitHub, la cola y la protección; al final, el comando para encender cada orquestador, que corre la
persona. Lo determinista son dos CLI, en orden:

```bash
node scripts/kit/nuevo-proyecto.mjs <slug> [--sumar <rol>] [--en-seco] [--raiz <dir>] [--bloque N]
node scripts/kit/publicar-proyecto.mjs <slug> secretos|crear|cola|proteger [--rol <rol>] [--actualizar <rol>] [--privado] [--aunque-rojo]
```

- **Rutas calculadas.** Semilla en `<raíz>/z_<slug>/semilla/` (`comun.md`, `repos/<rol>/semilla.md` y `plan.yaml`, `registro.md`);
  manifiesto en `z_<slug>/proyecto.yaml`; cada repo en `z_<slug>/<rol>/`. La raíz es dos arriba de la principal del kit
  (`git rev-parse --git-common-dir`: desde un worktree, `<kit>/../..` caería en `.orquestador/`). `--raiz` la mueve (pruebas y CI).
- **`nuevo-proyecto.mjs`** valida la semilla (`scripts/semilla/validar_semilla.py`) y el contrato de tokens y escribe el manifiesto
  **antes** de crear los repos (un corte deja los bloques reservados). Crea los repos en construcción sin carpeta; uno fuera del
  manifiesto entra con `--sumar <rol>`; uno en mantenimiento fuera del manifiesto va a mano (sus puertos no se adivinan). Arma en
  `z_<slug>/.<rol>.creando-<pid>` y renombra al final; `--en-seco`, todo en memoria.
- **`publicar-proyecto.mjs`** (con `GH_TOKEN` de la cuenta dueña) — `secretos` revisa lo versionado; `crear` hace el repo (público:
  con GitHub Free un privado no tiene auto-merge ni protección), ajustes, `origin` y etiquetas (`scripts/kit/github.mjs`); `cola`, un
  issue por paso más el cierre, sin duplicar (por el `paso:` del yaml, sólo de autores con permiso; `--actualizar <rol>` suma los de una
  semilla nueva); `proteger` protege main si su primer CI dio verde (75 si sigue corriendo).
- **De un paso a un issue** (`scripts/kit/plan-a-cola.mjs`): rama `<tipo>/<pid>-<tema>` (el tipo sale del verbo del título; feat por
  omisión); `depende` con `T<n>` en el mismo repo y `<slug>-<rol>:<rama>` para otro; `conflicto` = el carril; `nivel`, `effort` y
  `planificar` del ruteo; `paso: P07`. El cuerpo lleva las decisiones con su texto del registro y los estados de «Experiencia».
- **El primer push de main** lo hace la skill con git: única excepción del hook (`primer_push_de_main` en
  `.claude/hooks/bloquear-peligrosos.sh`: `origin` existe y no tiene main).
- Se prueba con `pnpm test:generador` (`gh` falso de varios repos, `scripts/kit/prueba/gh-falso.mjs`) y
  `pnpm exec vitest run scripts/semilla`.

### Lo que el generador reemplaza

- **El nombre** — `<slug>-<rol>` en `project_id` de `supabase/config.toml` (contenedores `supabase_*_<project_id>`), `name` de
  `package.json`, `{{NOMBRE}}` y `cambiar-slug-app` de los archivos del flujo (`cambiar-slug` suelto pasa a `<slug>`).
- **`supabase/config.toml`** — los puertos, con `baseDelBloque(<bloque>)` de `scripts/lib/stack-local.mjs`.
- **`e2e/funciones.txt`** — las funciones edge que los e2e exigen servidas, de `funciones_edge` de la semilla (una por línea).
- **`.github/workflows/ci.yml`** — `{{API_PORT}}`, `{{DB_PORT}}` y `{{FUNCIONES}}`.
- **`.github/acciones/pila/action.yml`** — `{{PUERTOS_PILA}}`: los de la principal del bloque, del shadow al inspector (bloque 5:
  `55320-55329`).
- **Los archivos del flujo (`CON_NOMBRE`)** — el nombre del repo en el revisor, las tres skills, el README del orquestador y sus
  prompts (`PROYECTO` de `config.env` va vacío: sale del manifiesto). Vive en `scripts/kit/personalizar.mjs`, que usa también
  `actualizar.mjs`.
- **`.proyecto/proyecto.yaml`** — la copia del manifiesto entero. `provee` y `consume` nacen vacíos (un `provee` sin su
  `contratos/<x>.json` tumbaría `contrato` desde el primer PR): los escribe el paso que publica o adopta el contrato.
- **`.kit/version`** — el commit del kit del que salió (el `HEAD` de la principal: por eso la skill exige el kit en main y limpio).
- **`AGENTS.md`, `README.md`** — `{{NOMBRE}}`, `{{DESCRIPCION}}` y `{{SCOPES}}`.
- **`commitlint.config.mjs`** — `// {{SCOPES_MODULOS}}`, por los módulos (`src/modules/<x>/`) del `plan.yaml` del repo.
- **`src/shared/config/app.ts`** — `NOMBRE_APP` (el nombre del proyecto que ve quien usa la app), la descripción y los colores del
  manifest.
- **`design/tokens.css`** — el bloque entre `semilla:inicio` y `semilla:fin`, por el CSS de «Marca y sistema de diseño» de `comun.md`.
- **`docs/semilla/`** — `comun.md`, `registro.md`, y `semilla.md` y `plan.yaml` del repo, aplanados desde `repos/<rol>/` (cada repo
  ve sólo lo suyo).
- **`docs/UX.md`, `RENDIMIENTO.md`, `GLOSARIO.md`** — de «Experiencia» y «Escala y rendimiento» del repo y «Glosario» de lo común. Se
  editan con cada cambio: su cabecera nunca dice «no se edita a mano».
- **`package.json`** — sin los scripts `kit:*` ni `test:generador` (el generador no viaja).
- **`src/shared/types/database.types.ts`** — en el kit, escrito a mano; la skill corre `pnpm db:types` con Docker y lo commitea (si
  no, el job `base` cae).

El contrato con idea-a-semilla es el de su validador: títulos de sección exactos; en `comun.md`, un solo bloque ` ```css ` con `:root`
y `.dark` que incluye todos los tokens de `design/tokens.css`; `slug`, `repos[]` (rol, descripción, cuenta, etapa) y `contratos[]`. Si
la semilla no cumple, el arreglo vuelve a idea-a-semilla.

## El cierre de la construcción

La última tarea de la cola de cada repo nace de `scripts/orquestador/plantillas/cerrar-construccion.md` (la crea
`publicar-proyecto.mjs cola`). Lo determinista, `node scripts/flujo/cierre.mjs`:

- `pasos --etiqueta semilla-vN` — los issues de pasos (`paso:` en su yaml) ni integrados ni omitidos; si hay, la tarea se traba.
- `aplicar --etiqueta semilla-vN` — `docs/DECISIONES.md` desde `registro.md` (por la letra del ID), `docs/PENDIENTES.md` desde
  «Riesgos y supuestos» y las «Decisiones tomadas sin preguntar» de los PR, el borrador de `docs/ESTADO.md` (con «completar…» donde va
  criterio), «Para las semillas» en `docs/LECCIONES.md`, `etapa: mantenimiento` y `semilla: semilla-vN` (sólo esos dos valores del
  manifiesto) y fuera `docs/semilla/`. Se repite sin riesgo.
- `retro` — el borrador de `## Retro` del PR (trabadas con su respuesta, decisiones sin preguntar, pasos omitidos, rehechos o fuera del
  plan), cada línea por clasificar: hueco de la semilla, defecto del kit u otro.
- `comprobar --etiqueta semilla-vN --cuerpo <archivo>` — los cinco docs, ESTADO en 60 líneas, ningún «completar», sin `docs/semilla/`,
  el manifiesto cambiado y la retro clasificada.

La etiqueta la crea el orquestador al integrar (`al_integrar: etiquetar semilla-vN`, `scripts/orquestador/al-integrar.sh`) sobre el
padre del commit integrado: el PR saca `docs/semilla/` y la etiqueta lo conserva. Título del PR:
`chore(docs): cerrar la construcción (semilla-vN)` (se busca con `gh pr list --state merged --search 'cerrar la construcción in:title'`);
su `## Retro` la copia `proyecto.sh sincronizar` a `z_<slug>/semilla/retro.md`. Pruebas: `scripts/flujo/cierre.test.ts`,
`scripts/orquestador/al-integrar.test.ts` y `scripts/kit/cierre-ensayo.test.mjs`.

## El estado de un proyecto

Un repo se mira con `scripts/flujo/estado.sh`; un **proyecto** (varios repos, quizá de cuentas distintas), desde `proyectos/` con
`bash _herramientas/kit/scripts/proyecto/proyecto.sh <orden>`:

- **`estado <z_carpeta>|--todos`** — lee sólo `z_*/proyecto.yaml` y, por GitHub con el token de la cuenta de cada repo
  (`gh auth token --user`, nunca un `GH_TOKEN` suelto), dice por repo: PR abiertos (uno de `DIAS_DE_UN_PR` = 2 días va en rojo
  aunque esté verde), el CI de `main`, la noche, `cola:trabada` y `cola:pregunta` (rojo), `cola:urgente` y la cola con tope («más de
  99»). Sin token o sin red, lo dice y sigue. Sale con 0 (1 sólo si la carpeta no existe o no tiene manifiesto).
- **`sincronizar <z_carpeta>|--todos`** — trae al suelto, de la copia de cada repo en `main`, sólo lo que manda el repo (`etapa`,
  `semilla`, `provee` y sus `vigentes`); si difiere lo que manda el proyecto, abre en ese repo un issue `cola` «sincronizar el
  manifiesto» (uno por vez). `consume` no se compara (lo escribe `contrato:usar`). Copia la `## Retro` de cada cierre a
  `z_<slug>/semilla/retro.md`.
- **`reconstruir <z_carpeta> [--forzar]`** — rehace el suelto desde `z_<slug>/<rol>/.proyecto/proyecto.yaml`: la copia que lista más
  repos y contratos es la base y lo de cada repo sale de la suya. No pisa sin `--forzar` (deja `proyecto.yaml.anterior`).
- **`resumen --todos`** — un aviso de ntfy por proyecto (lo rojo o «Todo en verde») al `NTFY_TEMA` de
  `~/.config/orquestador/maquina.env`. **`instalar-resumen`** (lo corre la persona, una vez) deja `proyectos-resumen.timer` (08:00 de
  La Paz) con `sincronizar --todos` y `resumen --todos`.

Se prueba en `scripts/proyecto/proyecto.test.mjs` con un `gh` falso de dos cuentas (`proyecto-gh-falso.mjs`), un ntfy y un
`systemctl` falsos.

## El flujo entre el kit y los proyectos

Las mejoras del flujo viajan solas en los dos sentidos como tareas de la cola, probadas por el CI de quien las recibe: del kit
(`imandresalpiri/kit`) al proyecto, la tarea semanal con `actualizar.mjs`; del proyecto al kit, un issue que resuelve la skill
`traer-de-proyecto`. Nunca tocan `src/`, `supabase/` ni nada del producto.

- **Qué es flujo:** `scripts/kit/flujo.txt`, una ruta o patrón por línea (`**` cruza carpetas, `*` no), con un solo lector
  (`scripts/kit/flujo.mjs`). Nunca es flujo `src/`, `supabase/`, `design/` ni `docs/` salvo `FLUJO.md`, `LECCIONES.md` y `KIT.md`
  (`rutaProhibida`, diga lo que diga `flujo.txt`). Lo de `scripts/kit/` listado en `flujo.txt` (`actualizar.mjs` y lo que usa) viaja;
  el generador y la publicación, no. `nuevo-proyecto.test.mjs` exige que todo lo de `flujo.txt` viaje y nombre un archivo del kit.
- **`.kit/version`:** el commit del kit del que el repo trae el flujo; lo escribe el generador y lo avanza `actualizar.mjs`.
- **`.kit/omitir`:** lo que el proyecto no quiere del kit, con la sintaxis de `flujo.txt`. Un archivo de flujo borrado y no anotado
  ahí vuelve con la actualización siguiente (el resumen lo dice).

### Del kit al proyecto

`node scripts/kit/actualizar.mjs [--revisar] [--tomar-kit <ruta>]… [--dejar <ruta>]…`, desde la raíz del repo. Baja por GitHub
(`gh api repos/<kit>/tarball/<sha>`, nunca la carpeta hermana; con el token del dueño del kit o, sin su sesión, el del entorno) el kit
en `.kit/version` (base) y en main (nuevo), personaliza los dos con `scripts/kit/personalizar.mjs` (como el generador) y decide cada
archivo de flujo con `decidir` (`scripts/kit/mezcla.mjs`; b = base, n = nuevo, o = el del repo):

| Caso                                       | Qué hace                                                      |
| ------------------------------------------ | ------------------------------------------------------------- |
| En `.kit/omitir`                           | Nada                                                          |
| `--dejar`                                  | Nada (responde cualquier choque)                              |
| `--tomar-kit`                              | Escribe n (o borra si el kit lo borró), salvo los dos últimos |
| El kit no lo cambió (b = n)                | Nada; si se borró en el repo, lo restaura                     |
| El kit lo borró                            | Lo borra si el repo no lo cambió; si lo cambió, choque        |
| El kit lo creó                             | Lo escribe si no está; si está distinto, choque               |
| Los tres existen                           | o = b: escribe n · o = n: nada · si no, `git merge-file`      |
| Binario                                    | o = b: escribe n · si no, choque                              |
| n personalizado deja un marcador suelto    | Choque («quedaría el marcador X»)                             |
| `ci.yml` o `action.yml` en repo sin bloque | Choque (puertos heredados)                                    |

- **Todo o nada:** decide todo antes de escribir; con un choque no escribe nada (ni marcas `<<<<<<<`) y sale con 3. Sin choques escribe
  (con el bit de ejecución del kit), pone `.kit/version` en main y commitea sólo eso, con los hooks:
  `chore(kit): traer el flujo del kit <sha corto>`. Exige el árbol limpio.
- **Responder una trabada,** por ruta: `--tomar-kit <ruta>` (la del kit), `--dejar <ruta>` (la del repo, esta vez) o una línea en
  `.kit/omitir` (nunca más). Un marcador suelto o los puertos sin bloque sólo se resuelven con `--dejar` u `.kit/omitir`; el marcador
  suelto es un defecto del kit.
- **`docs/LECCIONES.md`** se mezcla con `--union` y pierde la línea `… (kit)` del repo que el kit absorbió con `(<repo>, PR #<n>)`.
- **`--revisar`** (la tarea semanal): atrás si el `compare` entre `.kit/version` y main cambió algún archivo de flujo del `flujo.txt`
  del repo (menos `.kit/omitir`) o cortó la lista en 300. Un kit que avanzó sólo fuera del flujo está al día.
- **Sale con** 0 (hecho o al día), 1 (sin acceso al kit, sin `.kit/version` o uno que el kit no tiene, árbol sucio, commit caído), 3
  (choques), 10 (`--revisar`: atrás) o 64 (uso).
- **Un repo sin el flujo al día** se pone una vez a mano desde su raíz: `node <kit>/scripts/kit/actualizar.mjs` (exige `.kit/version`).
- La tarea semanal: `scripts/orquestador/README.md` › «La tarea semanal del flujo del kit» (`KIT_SEMANAL`).

### Del proyecto al kit

- Al integrar un PR que toca flujo (o suma una lección `(kit)` o `(semilla)`), el orquestador crea en el kit un issue `cola` «traer
  de <repo> el PR #<n>» con el token del dueño del kit (`scripts/orquestador/README.md` › «Lo que sube al kit», `KIT_AVISAR`).
- En el kit lo hace la skill `traer-de-proyecto` con `scripts/kit/traer-de-proyecto.mjs`: una mezcla doble (sobre el kit
  personalizado y de ahí al genérico, para que lo no tocado conserve sus marcadores); un choque junto a un marcador lo aplica la
  sesión; `comprobar` falla si quedó un nombre del proyecto.
- **Lecciones:** una línea nueva de `docs/LECCIONES.md` que termina en `(kit)` va al `docs/LECCIONES.md` del kit, en su sección; una
  en `(semilla)`, a `docs/semillas/LECCIONES.md` › «Sugerencias de los proyectos». Las dos con `(<repo>, PR #<n>)` en lugar del sufijo.

### Lo que no hace

- `package.json` no es flujo: una mejora que pide una dependencia nueva traba la tarea (las sesiones no suman dependencias).
- Sin bucles: el aviso al kit se salta la rama `chore/flujo-del-kit-*`, y el kit (`.kit/plantilla`) no hace ninguno de los dos sentidos.
- Pruebas: `scripts/kit/mezcla.test.ts` (la tabla), `actualizar.test.ts` (repos de juguete), `scripts/orquestador/kit-semanal.test.ts`
  y `kit-aviso.test.ts` (con `prueba/gh-falso-git.mjs`).

## Lo que no está verificado

Probado sólo con dobles (`gh`, `claude`, `systemctl` falsos, PGlite, repos de juguete):

- **GitHub real:** crear el repo, ajustes, etiquetas, cola, primer push de main y protección; en `proyecto.sh`, `search/issues`, el
  `Accept: application/vnd.github.raw` de `contents` y `OnCalendar` con zona horaria.
- **La base con Docker** de un repo generado (`db:types`) y su primer CI con el e2e completo. Los e2e y `db:reset` no corren sin Docker.
- **Los contratos:** introspección probada en PGlite (Postgres 18) y una vez contra la pila de un carril (Postgres 17, misma salida
  byte a byte); el job `contrato` y `contrato:usar` sobre un `infra/` real, no.
- **`preparar.sh`, `quitar.sh` y el stack de un carril** en el kit: sólo `bash -n` (piden Docker y Supabase).
- **El techo de RAM** con más de 3 carriles: importadora llegó a 19,6 de 30 GB con 3 stacks y un e2e en cada uno.
- **Sin correr de verdad:** dos orquestadores en una máquina (`maquina.test.ts`), el aviso de la noche en un `schedule`
  (`noche-gh.test.ts`), un pedido con un `claude` real que termine en `SPEC:` o `PREGUNTAS:` (`pedidos.test.ts`), la etiqueta del cierre
  (`al-integrar.test.ts`), el tarball, `compare` y la primera mezcla del flujo del kit, y que el modo `auto` deje correr la tarea de
  dependencias (el hook con `ORQ_PERMITE` sí está probado).
