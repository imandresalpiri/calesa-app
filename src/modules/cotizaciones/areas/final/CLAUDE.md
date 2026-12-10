# cotizaciones › final

El área `final` de `cotizaciones`: marcar la cotización final de un vehículo y quitársela. Ficha del módulo: `../../CLAUDE.md` › «Áreas».

## Qué es

Una **final** es la cotización elegida de un vehículo: a lo sumo una activa por vehículo (`cotizaciones_final_por_vehiculo`). Marcarla vincula el vehículo
al lead de la cotización, manda a la papelera las demás del vehículo (la final anterior, que baja a preventa, y las preventas) y pasa el lead a la clase
cliente; además la hace la **aprobada** y completa el lead o el vehículo que le falten. Crearla final con `cotizacion_crear`, lo mismo. Una final no
se edita (glosario: «Final bloqueada»): se le **quita la final**. `client.ts` e `index.ts` vacíos: lo del área sale por sus `pantallas/`.

## En la pantalla

Los textos de lo que pasa los arman `frasesDeMarcar()` y `frasesDeQuitar()` (`entities/final/efectos.ts`) con lo que lee `cotizacion_final_efectos()`.
Los buscadores de lead y de vehículo y la lectura con nombres los pone `src/app` por contexto (`ContextoDeLasAyudasDeLaFinal`,
`pantallas/final-ayudas.ts` → `src/app/(app)/cotizaciones/final/`): toda pantalla que monte un diálogo de la final va dentro de `<ConAyudasDeLaFinal>`.

**En la guardada** (`pantallas/final-cotizacion.ts` → `HUECOS_DE_FINAL_EN_LA_GUARDADA`; quién ve cada cosa se decide en el servidor):

- `Principal`: el botón «Marcar final» de la cabecera, en una preventa y con `cotizaciones.final.gestionar` del origen.
- `BajoLaCabecera`: la franja de una final, con «Quitar final…» (sin la clave, a quién pedirlo). La hoja va en sólo lectura para todos (`seEdita()`).
- `Acciones`: los dos `<Confirmar>`, pedidos con `diferido()` al abrirse (el JS en frío de `/cotizaciones/[id]` está al tope). Sus líneas del «⋯» no se
  dibujan: están a la vista (`A_LA_VISTA_EN_LA_GUARDADA`).

**En el listado y las fichas** (`pantallas/final-listado.ts`): «Marcar final…» o «Quitar final…» del «⋯» de cada fila abre el mismo diálogo en
`?panel=marcar-final|quitar-final&para=<id>` (`<DialogoDeMarcarFinalDeLaFila>`, `<DialogoDeQuitarFinalDeLaFila>`).

**Marcar** (`?panel=marcar-final`): lo que falte se elige ahí; elegir relee los efectos y «Marcar final» se enciende cuando no falta nada y ninguna otra del
vehículo tiene comprobante vigente. La action `marcarFinal({ id, leadId?, vehiculoId? })` (sin versión) no llama a la base sin la clave en algún origen y
revalida `/cotizaciones`; un rechazo del lead o del vehículo vuelve con su `causa` (`causaDeMarcar()`) y marca su campo. `marcarLaFinal()` (función, no
hook) cierra la URL, avisa con «Ver la papelera» y recién vuelve: al entrar la página se redibuja y el diálogo se desmonta. El 23505 del índice (otra final
se confirmó antes) es «Otra cotización de este vehículo ya es la final. Recarga para verla.». Con una privada suma `AVISO_AL_MARCAR_FINAL`.

**Quitar** (`?panel=quitar-final`): motivo obligatorio y la lista de lo que se deshace. La action `quitarFinal({ id, actualizadoEnEsperado, motivo })`
devuelve `FinalQuitada` (`entities/final/quitar.ts`), con la que `avisoDeQuitada()` arma el aviso; un PT409 se dice en `<AvisoDeConflicto>`.

**El estado de la cotización** (`?panel=estado-de-la-cotizacion`): el modal que abre el paso «Hoja» de la nueva (`pantallas/final-cotizar.ts` →
`EstadoDeLaNueva`) y de la guardada (`EstadoDeLaGuardada`). Qué dice lo deciden en el servidor `estadoDeUnaNueva()` y `estadoDeUnaGuardada()`
(`entities/final/estado.ts`, con todos sus textos en `TEXTOS_DEL_ESTADO`); «Marcar final…» cambia el panel a `marcar-final` y se apaga con cambios
sin guardar. Quién y cuándo la marcó lo lee la página de la actividad (`[id]/estado-de-la-guardada.tsx`, sólo con `actividad.ver`).

Los `<Confirmar>` están registrados en `scripts/guardas/confirmar-con-url-papelera.ts`.

## En la base

Orden de candados, uno solo para marcar, crear una final y quitarla: **lead → vehículo → la cotización y las vivas del vehículo** (en una pasada por id).

- `cotizacion_marcar_final(p_cotizacion, p_lead, p_vehiculo)` (`security definer`, de `authenticated`):
  - **Completa lo que le falta** (`p_lead`, `p_vehiculo`; nunca cambia el que tiene). Sus rechazos: `docs/COTIZADOR.md` › «Marcar final».
  - **Sin candado:** la cotización viva y visible (si no, «No tienes acceso a esta cotización.»), `cotizaciones.final.gestionar` del origen, el vehículo,
    el lead vivo (en la papelera: 23514) y en la cartera con `leads.editar`, y que quien marca pueda mandar a la papelera todas las demás vivas del vehículo
    (si no, 42501 «Este vehículo tiene preventas que no puedes mandar…»).
  - **Candados:** el lead `for no key update`, el vehículo `for key share`, la cotización y las vivas del vehículo. El vehículo se escribe recién en
    `_final_aplicar`, con todo tomado.
  - **Reintento:** si lo tomado ya no está vivo o cambió (otro vehículo u otro lead), otra vuelta desde el principio (subtransacción con `PF425`); a la
    tercera, PT409. Con todo tomado vuelve a mirar el lead, ver, las preventas y el vínculo, éste releído después de la pasada (otro lead: 23514).
- `_final_aplicar(c, p_tomadas)` (de nadie; no toma candados y escribe cotizaciones sólo por id): si otra tomada tiene un comprobante vigente, 23514 (con
  sólo anulados baja a preventa y queda viva, fuera del lote); la final anterior baja a preventa, `c` pasa a final, las preventas tomadas van a **un** lote
  de la papelera de quien marca, el vehículo sin lead queda con el de `c` (con otro lead, 23514), el lead pasa al primer tipo activo de clase cliente por
  `orden, nombre`, y la actividad `cotizacion.final`. Además `c` es la aprobada, lleva lo completado (su hermana también) y queda su **anotación**
  (`cotizaciones_final_anotaciones`); las otras tomadas pierden la suya.
- `cotizacion_quitar_final(p_cotizacion, p_actualizado_en_esperado, p_motivo)` (`security definer`, de `authenticated`): los candados de marcar, luego el
  lote, la aprobada y el comprobante; deshace con la anotación el lote, el lead, la aprobada y el comprobante (`_comprobante_anular_nucleo`). Detalle:
  `docs/COTIZADOR.md` › «Quitar la final».
- `cotizacion_final_efectos(p_cotizacion, p_lead, p_vehiculo)` (`security definer`, sólo lee): lo que hará marcar una preventa o quitar la final, para
  decirlo antes de confirmar. Pide ver la cotización y `cotizaciones.final.gestionar`; quien decide es la base al confirmar.
- `cotizaciones_final_anotaciones`: una fila por final, sin grants ni policies. Una final de antes de la tabla tiene una parcial (`con_anotacion = false`):
  quitarla dice `sin_anotacion`.
- `_limpieza_ancla` devuelve `'cotizacion_final'` con una final activa y viva. `vehiculo_vincular` no desvincula ni reemplaza con una final activa con lead.
- `cotizacion_crear(…, p_clase := 'final')` deja el estado de marcarla:
  - **Sin candado:** la final sin vehículo (22023), el lead en la cartera con `leads.editar`, que vea el vehículo (antes que nada que lo delate) y, en
    `_final_crear_mirar(vehículo, lead, ids)` (de nadie, sin candados), otra final activa (23505: se rechaza, no se reemplaza), las preventas que no puede
    mandar a la papelera (42501) y el vínculo de otro lead (23514).
  - **Candados:** el lead `for no key update` → el vehículo (`_cotizacion_vehiculo`, `for key share`) → la fórmula → después del cálculo, las vivas del
    vehículo por id. Con todo tomado, otra vez la cartera y la ayudante (relee el vínculo). Sin vuelta `PF425`. Inserta y llama a `_final_aplicar`.
  - La preventa no cambia (lead `for key share`, nada de lo de arriba).

## Pruebas

- La pantalla: `entities/final/{acceso,efectos,estado,marcar,quitar}.test.ts`, `features/final/actions/{marcar,quitar}-final.test.ts`,
  `features/final/components/{marcar-final,modal-de-estado}.test.tsx` y `e2e/cotizaciones-final-marcar.spec.ts` (en `escritorio` y `movil`).
- `supabase/tests/areas/final/`: `marcar.sql`, `marcar-candados.sql` (el orden en el cuerpo, el ayudante, los privilegios), `ancla-y-desvincular.sql`,
  `crear.sql` (crear la final deja lo mismo que crear la preventa y marcarla), `crear-candados.sql`, `marcar-completa.sql`, `bloqueada.sql`,
  `quitar*.sql`, `efectos.sql`; la aprobada de la final, en `areas/aprobada/final.sql`; una sola: `SOLO=areas/final/<x>.sql pnpm db:probar`.
- Carreras de marcar (`carreras.mjs`, `carreras-de-candados.mjs`), de crear una final (`carreras-crear*.mjs`) y de quitarla (`carreras-quitar.mjs`), con
  `carreras-comun.mjs` y dos conexiones a la base local: las corre `pnpm db:carreras` (`carrerasDeFinal` en `scripts/carreras.mjs`), junto a las de
  guardar y crear que llaman a marcar («fin2», «fin3», «g11*», «g14», en `scripts/carreras/cotizaciones*.mjs`).
