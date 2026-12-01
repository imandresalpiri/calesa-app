# artes

Plantillas de arte (un formato de redes o de PDF de 1 a 20 páginas, por origen, privadas o de la empresa), el editor de artes, el PDF con texto real que sale de ellas, la biblioteca de imágenes, los datos con que se llena un arte y la plantilla por defecto de cada persona para compartir una cotización.

## Entra y sale

- `/artes`: pestañas Plantillas e Imágenes (`?pestana=imagenes`, diferida); cambiar de pestaña borra filtros y paneles. «Ver más» va por Server
  Action (`leerMasPlantillasDeArte`, `leerMasImagenesDeArte`): supabase-js no viaja en frío. Tras una mutación la lista vuelve a la primera página.
- «Nueva plantilla» desde compartir: `rutaDeNuevaPlantilla()` (`?panel=nueva&origen=&ejemplo=<cotización>`); al crear queda elegida y abre el editor.
- `/artes/[id]`, en `src/app/(editor)/`: el editor (`features/editor/CLAUDE.md`); `datos-del-editor.ts` le pasa por props el texto base, el
  Mensaje del portal, lo fijo del arte y los motivos de sólo lectura. Sin verla, «No encontramos esta plantilla de arte.», sin redirigir.
- El **vehículo de ejemplo** y el PDF los arma `src/app/(app)/_arte/` (rutas GET JSON `SIN_MEDIO` y `_arte/pdf/`), con la sesión de quien pide y la
  guarda del Live: `artes` no importa `vehiculos`, `cotizaciones`, `web` ni `leads/index` (`cotizaciones` depende de `artes`); el módulo sólo
  define las formas (`entities/datos/respuestas.ts`, `DatosDelArte`).
- `POST /artes/[id]/pdf` (`rutaDelPdfDelArte()`, `pedirElPdfDelArte()`): recibe `{ documento, eleccion }` (`esquemaDelPedidoDelPdf`), sólo del mismo
  sitio (`vieneDelMismoOrigen()`); responde el PDF con `X-Imagenes-Que-Faltan`. `GET /cotizaciones/[id]/pdf` usa el mismo dibujo con
  `armarElPdfDeLaCotizacion()` y la plantilla de PDF por defecto del origen (o `?plantilla=`).
- Compartir una cotización: `leerArteParaCompartir` (la por defecto de quien mira si todavía la ve), `leerPlantillasParaCompartir`,
  `ArteDibujadoDiferido` / `PaginasDibujadasDiferidas` (el PNG de cada página) y `recordarElEjemplo()`.
- Quién entra: `cotizaciones.ver` de algún origen; sin ninguno, `MOTIVO_SIN_ARTES`. En el Modo Live sigue a «Cotizaciones».
- Usa de `empresa/client` las reglas del SVG (`medidasDeSvg`, `motivoDeSvgInvalido`, `PESO_MAXIMO_SVG`) y de `leads/client`
  `EditorDelMensajeDelPortal`; los logos los lee la página (`leerLogos()`) y la ruta de un logo, `archivoDelLogoDeArte`.

## Archivos clave

- `entities/formatos.ts` — `FORMATOS_DE_ARTE` (redes en px, PDF en puntos; «Personalizado» de 320 a 4.096 px), espejo de `_artes_medidas_validas()`
  y `_artes_tipo_del_formato()` (`scripts/guardas/formatos-de-arte.test.ts`).
- `entities/documento.ts` — versión 3 (`migrarDocumento()`), espejo de `_artes_documento_valido()`; `capas-del-documento.ts`, las capas.
- `entities/texto/disposicion-del-texto.ts` — **la regla de texto común** del lienzo y el PDF, con `medir` inyectado (`measureText` o fontkit).
- `entities/datos/` — variables por tipo de origen, sus valores, `resolverTexto()`, `capasConDatos()`, los datos del buscador (`datos-del-buscador.ts`: `gruposParaAgregar()` en una lista, con los atajos), el texto base (`texto-base.ts` ↔
  `artes_texto_base_guardar()`, `texto-base-inicial.ts` ↔ `_artes_texto_base_inicial()`) y `ejemplo-elegido.ts`.
- `entities/pdf/` (puro: geometría, imágenes, `PESO_MAXIMO_DEL_PEDIDO`, `MAXIMO_DE_LINEAS_POR_PAGINA`: la que pasa no se dibuja) e `infra/pdf/`
  (`server-only`: react-pdf, fontkit y `sharp` por `import()`, sólo pinta). Fuentes: los TTF de `public/fuentes/geist/`, los de la tarjeta.
- `src/app/(app)/_arte/pdf/` baja cada imagen por `deDondeSaleLaImagen()`, de a 4, con tope de peso y espera; la que no llega no va y se cuenta.
- `entities/permisos-de-artes.ts` (`QuienMira`), `acciones-de-la-plantilla.ts` y `acciones-de-la-imagen.ts` — cada «⋯» con su motivo.
- `features/imagenes/hooks/preparar-imagen.ts` (`comoSeGuarda()`) — opaca, WebP ≤ 1600 px; con transparencia, PNG o WebP tal cual si cabe, si no
  PNG; miniatura de 480 px. Un SVG pasa las reglas del de la marca y es su propia miniatura. `infra/subida.client.ts` sube por hash.

## Tablas

- `artes_plantillas` (el documento no se lee en las listas), `artes_imagenes`, `artes_plantillas_imagenes` (los usos), `artes_por_defecto` (la lee
  sólo su dueño), `artes_textos_base` (uno por origen, con versión; nace por `trg_origen_texto_base`). Permiso `artes.empresa.gestionar`.
- Bucket privado `artes` (`imagenes/<sha256>.<ext>`, `miniaturas/<sha256>.<ext>`), con URL firmada. RPC `artes_*` (`security definer`);
  `artes_imagen_usos` dice «más de 100» con 101. Pruebas: `supabase/tests/areas/artes/`.

## No se rompe

- Se escribe sólo por RPC (sin grant de escritura); cada una repite permiso y regla, y las de edición llevan la versión (`PT409`).
- Una plantilla se ve con `cotizaciones.ver` de su origen; nace privada y la privada la ve sólo su autor. La de la empresa la gestiona
  `artes.empresa.gestionar`; la propia, su autor.
- Una plantilla de la empresa sólo nombra imágenes de la empresa (`_artes_validar_imagenes()`, también al pasarla a la empresa).
- Una imagen con usos no se quita: la RPC cuenta también las plantillas que quien mira no ve. El documento pesa ≤ 512 KiB (`jsonb::text`).
- Un texto se parte y ubica sólo con `disposicionDelTexto()`: Konva recibe las líneas (`wrap="none"`) y react-pdf una por `<Text>`.
- Lo que un formato de PDF no dibuja igual (sombras, borde de texto, otra fuente) no se ofrece ni se dibuja: `efectosDelFormato()`.
- El PDF no usa datos del navegador: la ruta vuelve a leer plantilla, vehículo, cotización y lead por id; ninguna imagen llega a react-pdf por URL.
- El texto no se escala al cambiar de formato: `reacomodarEnOtroFormato()` ancla cada capa a su centro y deja `tamano` (test A → B → A).
- Las imágenes entran al lienzo sólo por las rutas del mismo origen, por id (o `public/artes/ejemplo/`), nunca una URL firmada en el documento;
  una foto sólo por `/artes/fotos/<vehiculo>/<foto>`, la tarjeta por `/cotizaciones/<id>/imagen`.
- Lo elegido como ejemplo no entra al documento (`localStorage`); la miniatura se arma sólo con los datos de ejemplo.
- Sin nada elegido, todo es de ejemplo; con un vehículo, todo real, sin mezclar: lo que falta se esconde (la línea entera de un texto).
- Una variable desconocida no se dibuja y no deja guardar (sí el borrador); `{lote}` y las de subasta en un origen manual quitan su línea sin trabar.
- Los grupos de capas son planos y contiguos.
- `storage_refcount('artes', …)` cuenta `ruta` y `miniatura_ruta` de `artes_imagenes` (la miniatura, sólo si su foto existe en Storage o es la
  foto misma, un SVG) y `miniatura_ruta` de `artes_plantillas`; quien borra una fila encola sus rutas (`_encolar_para_limpiar`).

## Ojo

- Safari no codifica WebP en un `<canvas>`: imagen y miniatura caen a JPEG (la base admite `jpg`).
- Miniaturas: URL firmada de 600 s (`SEGUNDOS_DE_LA_MINIATURA`) con `next/image` `unoptimized`; si falla, el marcador con la proporción del formato.
- Un SVG de la biblioteca se dibuja siempre como `<img>` (`MiniaturaDeArte`), nunca en línea: sólo pasó las reglas en el navegador.
- La base busca imágenes sólo en `paginas[*].capas[*]` de tipo `imagen` (`_artes_imagenes_del_documento()`): otro lugar amplía a la vez esa
  función, `imagenesDelDocumento()` y el esquema del documento.
