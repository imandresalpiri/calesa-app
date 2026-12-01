# artes/features/editor

El editor de artes a pantalla completa (`/artes/<id>`): riel, «Agregar» y «Capas», el lienzo de Konva y el panel derecho («Diseño» y «Textos»), con atajos, deshacer, borrador local, guardar con versión, exportar PNG y, en Carta y A4, la **Tira de páginas** y «Descargar PDF»; reglas puras en `entities/editor/` y `entities/datos/`.

## Entra y sale

- Sale por `pantallas/artes-plantilla`. `MarcoDelEditor` es el marco en frío con las medidas de `rejilla.ts` (el `enFrio` del diferido, el
  `loading.tsx` y la cáscara de `(editor)`); `PantallaDelEditor` avisa bajo 1024 px y pide `EditorDeArtesDiferido`.
- Entra `PropsDelEditorDeArtes` (`tipos.ts`): la plantilla con su documento, los logos (`conArchivo(leerLogos())`, armados por la página: el
  módulo no lee `empresa` en el servidor), el motivo de sólo lectura y lo de `datos-del-editor.ts` (sin `vehiculos.ver`, el disparador apagado).
- El vehículo de ejemplo se lee con `fetch` de `src/app/(app)/artes/ejemplo/*` (`use-busqueda-de-vehiculos.ts`, `use-lectura-del-ejemplo.ts`,
  `use-cotizaciones-de-ejemplo.ts`).
- «Descargar PDF» (`use-descarga-del-pdf-del-arte.ts`, también en sólo lectura): termina el texto abierto, manda lo que se ve con
  `eleccionDelEjemplo()`, un pedido a la vez, apagado sin conexión, y avisa si salió en blanco o sin alguna imagen.

- El «⋯» (`entities/editor/menu-del-editor.ts`, `hooks/use-menu-del-editor.ts`): lo de hoy y, para dejar la plantilla, `use-dejar-la-plantilla.ts`
  (nueva, reemplazar y guardar antes por `?panel=`), `use-eliminar-desde-el-editor.ts` y `use-vaciar-la-plantilla.ts`; sus tres `<Confirmar>`
  son `components/barra/confirmaciones-al-dejar-la-plantilla.tsx` y «Nueva plantilla» es el modal de `plantillas` con `alCrear` y `reemplaza`.
  Le llegan `quien`, `origenes` y `porDefecto` (de quien mira) por `PropsDelEditorDeArtes`.

## Archivos clave

- `components/editor-de-artes.tsx` — la raíz diferida: arma el estado y lo reparte por props (`tipos.ts` es el contrato entre las partes).
- **Páginas**: `EstadoDelEditor.paginaId` es la elegida y toda acción escribe en ella (`paginaDe()`, `conPagina`); `hooks/use-paginas.ts`;
  `components/paginas/` (dnd-kit de costado; con el teclado, Espacio toma y suelta). RePág y AvPág cambian de página.
- `components/lienzo/miniatura-de-la-pagina.tsx` — un `Stage` chico por página (`listening={false}`, `memo`, la elegida con `useDeferredValue`).
  **La miniatura de la plantilla** sale del lienzo si muestra la página 1; si no, de la miniatura de la página 1.
- `components/lienzo/arte-dibujado.tsx` y `paginas-dibujadas.tsx` — el dibujo fuera del editor para compartir: `Stage` a escala 1 fuera de la
  vista, la misma `CapaDeContenido`, una página a la vez; salen por `client.ts` sólo diferidos (`diferidos-de-compartir.tsx`).
- **Las fuentes del PDF:** en un formato de PDF el lienzo usa `FUENTE_DEL_PDF` (`use-fuentes-listas.ts`) y mide como Konva con
  `nodos/medir-en-el-navegador.ts`, con la versión de las fuentes cargadas (lo medido con el respaldo no vale).
- `hooks/use-arte-con-datos.ts` — en orden: el ejemplo y el catálogo del origen, el documento (`use-documento-del-editor.ts`: inicio, historial,
  guardado con su motivo y borrador) y los datos de la página (`useDatosDelEditor`).
- `hooks/use-vehiculo-de-ejemplo.ts` — la elección recordada (`ejemplo-recordado.ts`); en `use-lectura-del-ejemplo.ts` una lectura nueva anula
  la anterior (`turno`).
- `components/agregar/seccion-texto.tsx` — «Texto» y un solo «Texto con datos» (el `BuscadorDeDatos` de `shared`, que agrega la capa con su `{clave}`) con seis atajos; las fotos de «De la cotización» son las de `FOTOS_DE_EJEMPLO` (1 a 5, `public/artes/ejemplo/`).
- `components/aviso-de-datos-que-faltan.tsx` — sólo con un vehículo real; cerrado hasta que cambie la elección o lo que falta.
- `hooks/use-atajos-del-editor.ts` y `acciones-del-teclado.ts` — los atajos en `window` (`accionDeLaTecla()`); Esc, Ctrl+S y «?» por `useAtajo`.
- `components/lienzo/` — el `Stage`, los nodos en `memo` y la capa `name="interfaz"` (Transformer, guías, asas), oculta al exportar.

## No se rompe

- Konva sólo pinta las líneas de `disposicionDelTexto()`: `e2e/artes-pdf-contra-el-lienzo.spec.ts` compara el PNG de la página con el PDF.
- La tira tiene alto fijo y cada miniatura caja fija (`ALTO_DE_LA_MINIATURA`): cambiar, agregar o quitar páginas no mueve el lienzo
  (`e2e/artes-pdf.spec.ts`). Nunca se quita la última página; en sólo lectura la tira sólo se mira y elige.
- Konva y react-konva sólo dentro del árbol diferido (`components/lienzo/**` y la raíz); la página en frío no los pide
  (`e2e/artes-editor-aviso.spec.ts`).
- Ningún `Konva.Image` recibe una URL de otro origen: todo entra por `fuenteDeLaCapa()`, sin `crossOrigin` (si no, el lienzo se tiñe y exportar
  falla). Lo que no carga queda vacío en su caja y se suma a lo que falta.
- Lo elegido como ejemplo no entra al documento ni al historial; con un vehículo real (`ejemplo-con-datos.ts`) lo que falta nunca se llena de
  ejemplo, y con los clientes apagados en el Modo Live ningún nombre de lead llega al lienzo.
- Con una variable desconocida, «Guardar» se apaga con su motivo («Corrige {x} para guardar.»); el borrador se anota igual.
- Ni el Transformer ni «Duplicar en otro formato» tocan `tamano`: el Transformer cambia la caja y el texto se vuelve a medir (`medirTexto`).
- Un guardado a la vez con la versión del anterior (`useUnEnvioALaVez`): si no, `PT409` contra uno mismo.
- Guardar y exportar llaman antes a `terminarElTexto()` (Ctrl+S vale dentro del campo): si no, guardaría sin lo escrito.
- Columnas de ancho fijo y barra de alto fijo (`rejilla.ts`, las mismas en frío): elegir, editar, cambiar de pestaña o de vehículo no cambia el
  lienzo (`e2e/artes-editor-sin-saltos.spec.ts`, `artes-editor-con-datos.spec.ts`); los avisos van encima (`ENCIMA_DEL_LIENZO`).
- A 1024 px la barra entra entera (`ANCHOS_DE_LA_BARRA`): lo de la derecha no se encoge y se corta el nombre (`artes-editor-con-datos.spec.ts` ›
  «a 1024 px»).
- Eliminar y reemplazar mandan la versión guardada de ahora (`guardado.version`), no la de la página: guardar antes no da `PT409` contra uno mismo
  (`e2e/artes-editor-menu.spec.ts`).
- En sólo lectura el reducer no cambia el documento, sólo hay mover y mano, y no hay borrador.

## Ojo

- La rueda se escucha nativa con `{ passive: false }` (si no, Ctrl+rueda acerca la página del navegador).
- Los eventos de arrastre burbujean al `Stage`: `use-arrastre-de-capas` atiende sólo el del nodo de la capa; la cámara se mueve con la mano,
  nunca arrastrando el `Stage`.
- Un SVG sin medidas no se dibuja en Firefox: quien lo carga le pone `width` y `height` de su fila.
- `window.Konva.stages` incluye las miniaturas: un e2e filtra por el `Stage` de `section[aria-label="Lienzo"]` (`textosDelLienzo`).
- Exportar espera fuentes e imágenes (hasta 10 s), lleva el `Stage` a la identidad, oculta `.interfaz` y lo repone en el `finally`; en un PDF
  exporta la página elegida.
- Copiar y pegar van por `localStorage` (`CLAVE_DEL_PORTAPAPELES`), no por el portapapeles del sistema.
- Borrador (`claveDelBorrador`) y elección del ejemplo (`claveDelEjemplo`) viven en `localStorage` por persona y plantilla, siempre en try/catch;
  guardar borra el borrador y lo recordado que da 404 se suelta en silencio.
- El alto de un texto no cuenta para «Cambios sin guardar»: cambia al llenarse con otro vehículo.
