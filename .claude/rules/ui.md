---
paths:
  - 'src/app/**/*.tsx'
  - 'src/modules/**/features/**/*.tsx'
  - 'src/shared/ui/**'
---

# Interfaz

Antes de construir una pantalla, lee su fila en `docs/UX.md` (patrón, roles, estados propios).

## Estados y formularios

- Toda vista de datos resuelve: cargando (esqueleto de `src/shared/ui/esqueletos/` si tarda > 300 ms),
  vacío por primera vez, vacío por filtro, error con reintentar y sin permiso. Usa
  `src/shared/ui/estados/`; no inventes uno por pantalla.
- Filtros, orden, pestaña, vista y registro abierto viven en la URL con `nuqs`
  (`useQueryStates`, `shallow: false`), nunca en estado local ni zustand.
- Si el envío falla, los valores quedan y el foco va al primer error; un formulario de más de 6 campos
  guarda borrador en `sessionStorage` por clave de formulario.
- Envío deshabilitado mientras la acción está en curso (`useAction`); nunca doble envío. Un
  formulario que se reemplaza al llegar lo guardado (`key` con la versión) apaga sus campos mientras guarda.
- Un solo nivel de secciones por pantalla o panel, a la vista, cada una con su título (`h2` o `h3`, sin uno anidado debajo). Ningún
  acordeón, bloque plegable (`<details>`), sección dentro de otra ni tarjeta dentro de otra. Lo vigila `scripts/guardas/sin-acordeones.test.ts`. Lo secundario va en un drawer o un modal con su
  URL (`?panel=`), abierto desde un botón con verbo o desde el «⋯». El cuerpo de una sección es una grilla `minmax(0, 1fr)`. Las páginas de
  ajustes de Configuración (Empresa, Integraciones, Comprobantes, Sitio web › Ajustes y Legales, Cola web › Política, Leads) y el perfil
  (`/perfil`) son `<TarjetasDeAjustes>` con un `ModalDeFormulario` por tarjeta (`@/shared/ui/tarjetas-de-ajustes`, `useEnvioConVersion()`).
  Ahí (y en `/perfil`) toda tarjeta y toda fila lleva **sólo su «⋯»** con la lista única de sus acciones —una sola, también—: nada de
  «Editar», «Gestionar» o «Subir» sueltos; tocar la tarjeta (un botón con nombre, hermano del «⋯») abre la primera, y una destructiva nunca
  es la primera de un toque.
- **Sin saltos de interfaz:** lo que cambia de contenido dentro de un área (cargar, editar, cambiar de vista, mostrar un aviso) no cambia el
  tamaño del área: alto fijo o reservado, y el esqueleto mide lo mismo que el contenido. Se comprueba en el e2e midiendo con `boundingBox()`
  antes y después.
- `<Bloque>` no se pliega y en Configuración tampoco queda nada plegable ni una sección dentro de otra: un grupo de tarjetas (un par de monedas,
  «Para todos los orígenes») es `<div role="group">` con su título, y las tarjetas son las secciones.

## Destructivas, paneles y modales

- Reversible: hacer + toast con «Deshacer» (sonner). Irreversible: `<Confirmar>` que nombra el objeto.
  Masiva irreversible: confirmación tipeada. Nunca `window.confirm`.
- Todo `<Confirmar>` tiene su URL (`?panel=` con `usePanelPorUrl()`; dentro de un panel, `?eliminar=`),
  se revisa al abrir con `useRevisionAlAbrir()` y se monta una vez por pantalla. Lo vigila
  `scripts/guardas/confirmar-con-url.test.ts`.
- Todo `<Drawer>` avisa de cambios sin guardar con `useCambiosSinGuardar()` (o `<CambiosSinGuardar>`);
  un pie dentro del cuerpo es `<PieDelPanel>` o `<PieConSalida>`. Lo vigila
  `scripts/guardas/drawers-con-salida.ts`.
- Ningún modal abre otro modal: el segundo nivel es `<Drawer>` o página. Un `<Drawer>` o `<Modal>` tiene su URL.
- Un `<Drawer>` que debe deslizarse se monta cerrado y no se vuelve a montar mientras lee; un cuerpo que
  cambia (esqueleto, error, formulario) cambia dentro del mismo drawer.
- Los avisos (`<Toaster>`) no tapan contenido ni el pie de un panel: `useAvisosSobreElPie()`,
  `data-pie-de-panel`. Se comprueba con `avisoNoTapaElPie()` de `e2e/soporte/recorrido.ts`.

## Avisos con acciones

- Todo aviso (error, advertencia o bloqueo) que tenga una salida la ofrece: de 1 a 3 acciones, la que destraba primero, con verbo + objeto
  («Quitar el vínculo»), nunca «Aceptar».
- Se declaran como datos en `entities/` a partir de `ErrorApp.causa` y se filtran con `resolverAcciones()` (`@/shared/lib/acciones-del-aviso`).
- Sin permiso para la acción que resuelve, el aviso dice a quién pedírselo (`pedidoDe()`) en vez del botón; la que sólo informa no se muestra.
- Se dibujan con `avisarError(error, { acciones })`, `<AccionesDelAviso>` (dentro de `<Aviso>`) o líneas `accion` del «⋯».
- Un aviso bloqueante lleva el foco a la principal (`enfocar`); en el celular la principal va a lo ancho, a 44 px.

## Listas

- Toda lista de registros usa el patrón de `@/shared/ui/lista` (modelos: listado de leads e inventario
  de vehículos): una sola vista elegida en el servidor (`<UnaSolaVista>`: tabla desde 768 px, tarjetas
  debajo), nombre a la izquierda, `<MasAcciones>` a la derecha, tabla con `w-max min-w-full`.
- Toda tabla alterna el fondo de sus filas (cebra): las pares llevan `--color-fila-alterna`, ya puesto en `<TableRow>` y en las celdas pegadas de `TablaDeLista`; una tabla suelta lo pide con `even:bg-(--color-fila-alterna)`. Hover, elegida, «último visto» y los fondos de significado mandan sobre la cebra, que nunca es una señal. Quedan fuera la planilla de la fórmula y la hoja de cotizar.
- El clic en la fila abre su resumen (`?cotizacion=`) salvo casilla, «⋯», enlace o botón propio
  (`esClicPropio` de `src/shared/lib/clic-de-fila.ts`; `data-no-abre`). Con teclado, `<AbrirResumen nombre>`.
  En una lista con ficha y sin resumen (vehículos y leads) abre su ficha: `href` en la fila o la tarjeta y `<EnlaceDeLaFila>`
  en el nombre (Ctrl o el botón del medio abren otra pestaña; con texto elegido no navega).
  Lo vigila `scripts/guardas/listas-con-patron.ts`.
- En Configuración y Perfil las filas de una lista (`<ListaDeCatalogo>`) llevan «Subir» y «Bajar» en su «⋯» (apagadas con su motivo) y el foco vuelve al «⋯» de la fila movida (`useFocoTrasMover`).
- El «⋯» de una tarjeta de la lista va en `<EsquinaDeAcciones>` (`TarjetaDeLista acciones` ya la usa; sobrepuesto en la esquina, sobre una foto o sin ella, `sobreImagen`
  —`accionesSobrepuestas`; el título reserva su hueco—, y la casilla con `lado="izquierda"`), nunca suelto en el contenido ni en el pie; en la tabla, en `CeldaPegada lado="acciones"`.
- Un listado con filtros (`<FilterShell>`) dibuja su lista en `<ListaConPie>` (`arriba`; `pie`: paginación y barra de lo elegido, al final).
  Se desplaza la página, nunca una caja por dentro: la barra queda pegada y `<TablaDeLista>` pega su cabecera debajo. Lo pegajoso bajo la
  barra usa `lista/debajo-de-la-barra.estilos.ts`, y ningún envoltorio entre la página y la barra lleva `overflow` (corta el `sticky`). Lo
  que va arriba de la barra (pestañas, vistas) va en `encabezado`.
- Una lista de tarjetas no ensancha la página con el texto al 200 %: `<ul>` con
  `grid-cols-[minmax(0,1fr)]`, `<li>` con `min-w-0`, `flex-wrap` en barras que se parten. Se comprueba
  con `sinScrollHorizontal()` y `aLaVistaSinDesplazar()` de `e2e/soporte/recorrido.ts`.
- Una barra que se desplaza de costado usa `useDesborde()` y `<PistaDeDesborde>`; las pestañas de
  Configuración son `<PestanasConDesborde>`, no `<Tabs>`. El cuerpo de un `<Modal>` que se desplaza usa
  `<PistaVerticalDeDesborde>` y `useDesbordeVertical()`.

## Estilo y texto

- Ningún componente usa `transition-all` (`scripts/guardas/sin-transition-all.test.ts`); un botón o
  pestaña usa `transition`. El cambio de estado de un `<Badge>` es de golpe.
- Con el texto al 200 % nada se sale de su lugar: blancos táctiles de 44 px en px (no `size-11`),
  `<DropdownMenuContent>` con `max-w-(--available-width)`, `<Switch>` con pista y pulgar en rem, la barra
  del celular dibuja lo opcional sólo desde 24 rem (`@container`). Se verifica en e2e con
  `document.documentElement.style.fontSize = '200%'` y, para lo que se juzga mirando, con `E2E_CAPTURAS`.
- Montos, números y fechas con `src/shared/lib/formato.ts`; números a la derecha con `tabular-nums`;
  nunca `toFixed`. Todo monto pasa por `<Monto>` (respeta `useLive()`).
- Estados de entidad con `<Badge>` texto + color, nunca sólo color; los colores de fase y origen vienen de la fila.
- Las acciones visibles salen de `puede(permisos, clave, origenId)` de `@/shared/lib/permisos` y de la
  función de transiciones del flujo; no hay `if (rol === …)` en componentes.
- Fechas cruzan servidor a cliente como string ISO; nunca `Date` en props.
- Textos con los términos de `docs/GLOSARIO.md`, sin exclamaciones ni mayúsculas sostenidas, español
  neutro con tuteo (nunca voseo ni usted); igual para los `raise exception` de la base.
- Transiciones de página con `<Link>` + View Transitions; respeta `prefers-reduced-motion`. Objetivos
  táctiles ≥ 44 px en móvil; densidad desde `useDensidad()`.

## Microdecisiones

- Un texto, un espacio, un icono, el orden de dos botones o el tamaño de un vacío no se preguntan: se
  deciden con `docs/UX.md`, `docs/GLOSARIO.md` y el patrón más parecido que ya exista, y se dicen en
  el cuerpo del PR. Se pregunta sólo lo que cambia un flujo, lo que ve o puede un
  rol, o un dato que se guarda.
