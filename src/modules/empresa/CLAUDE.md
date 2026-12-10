# empresa

Ajustes de la empresa (marca, datos legales, país, formato regional, zona horaria, políticas), monedas y tipos de cambio nombrados con historial, integraciones activables.

## Entra y sale

- Entra: Configuración › Empresa (sub-rutas Datos, Monedas, Integraciones; «Comprobantes» es de `cotizaciones`), la vigencia de Configuración ›
  Orígenes, Perfil › «Ayuda», el menú del perfil, la barra superior (tipos de cambio), la marca del menú lateral y
  `/tipos-de-cambio/{texto,imagen}`.
- Sale: `getAjustes()` (una lectura por request, sin sesión; **nunca tumba**: si la base no responde, identidad neutra con registro cerrado; el
  logo del menú lateral, con `logoDelMenu()` de `shell.ts`); `leerAjustes()` y `leerAjustesDeCotizacion()` fallan en vez de dar lo de fábrica
  (pantalla y PDF de una cotización); `leerVistaDeCompartir()` (la de la empresa, para `/perfil`; nula si no se puede leer); el asistente de IA
  (`redactarConElAsistente`: quien llama comprueba antes el acceso a lo que se redacta). `client.ts` saca `guardarTipoCambio` (la action exige
  `empresa.tipos_cambio.gestionar`) y las reglas del SVG para `artes`.
- No depende de ningún módulo.

## Archivos clave

- `infra/revalidacion-prueba.ts` y `infra/asistente-ia/proveedor.ts`: **las dos únicas excepciones del cliente admin**. Comprueban sesión y permiso,
  leen con el cliente de quien pide, validan la dirección guardada y arman el pedido antes de crear el admin, que sólo llama
  `integracion_secreto(<clave>)`. `http.ts` hace el `POST` (sin redirecciones, 20 s, sin caché) y nunca loguea la clave ni el cuerpo.
- `features/empresa/guardar-con-logo.ts`: commit diferido contra puertos (`guardarConLogos()`).
- `infra/compartir/fuentes/`: las Geist del `ImageResponse`, llevadas al despliegue por `outputFileTracingIncludes` de `next.config.ts`.

## Tablas

Sólo lectura para la app; todo se escribe por RPC con `actualizado_en` esperado: `ajustes_empresa` (fila única), `monedas`, `tipos_cambio`,
`tipos_cambio_historial` (lo escribe `tipos_cambio_historial_trg`), `integraciones` (`config` lo no secreto; el secreto en Vault), `asistente_ia_usos`
(sólo `asistente_ia_contar_uso()`), `enlaces_de_ayuda` (hasta 30), `enlaces_de_ayuda_personales` (hasta 20, RLS: sólo las propias) con
`enlaces_de_ayuda_versiones` aparte (la cascada de un enlace quitado no la hace retroceder), `logos_empresa` (hasta 12; «Principal» y «Para fondo
oscuro» reservados; `storage_refcount()` la suma; `logo_variante_usos()` cuenta ventanas de cámara, tarjetas y el menú lateral;
`menu_logo` y `menu_mostrar`, sólo `empresa_guardar_menu_lateral()`). Las RPC de listas (enlaces, logos) devuelven la lista entera; errores 22023
con el campo, `tope` o `archivo` en `hint`. `web.ajustes_acceso` es lo único que lee `anon`.

## No se rompe

- Toda edición manda `actualizado_en`; otra es `PT409`. La fila de ajustes la comparten Datos, íconos, ajustes de cotización, la leyenda y la vista
  por defecto de compartir: la versión llega por props al abrir el modal, nunca en su `key`, y cada apertura (`useApertura()`) parte de lo guardado.
- Cada tarjeta manda sólo lo que cambió (`cambiosDeLaTarjeta()`); la RPC no toca lo ausente. Un `?panel=` sin permiso se avisa y se limpia.
- **Mientras guarda, el modal no se edita** (`enCurso` apaga los campos; el `<fieldset>` no basta con Base UI): lo tecleado se perdería.
- El borrador de Datos legales (`sessionStorage`) guarda sólo lo cambiado; quien no puede editar no tiene borrador.
- Los íconos se dibujan desde el logo **guardado**; su dirección es el hash y cambia al regenerar.
- El logo se sube al guardar: si la fila no se guarda se descarta el subido, si se guarda el anterior, siempre por `storage_refcount` (también el
  oscuro, en el mismo `guardarConLogos()`). Un logo no pasa por `comprimirImagen()`: el SVG sube tal cual; un raster > 1024 px se reduce a PNG.
- Un color sin contraste AA con el texto de los botones se rechaza con motivo, en el campo y en el servidor (`validarColorDeMarca()`). Locale y zona
  se validan contra `Intl`; con uno inválido, `formato.ts` usa el de fábrica.
- La moneda base no se cambia con datos cargados (UI y `empresa_guardar_ajustes()`). `vigencia_dias` sólo por `guardarAjustesDeCotizacion`;
  `compartir_vista` sólo por `guardarVistaDeCompartir` (`empresa_guardar_vista_de_compartir()`, su `PT409` dice quién y cuándo): `CambiosDeAjustes` no
  la lleva y `empresa_guardar_ajustes()` la rechaza; tampoco `menu_logo`, que nunca nombra una variante borrada (`logo_variante_quitar()` lo vacía).
- Un valor vigente por clave; el historial **no** altera cotizaciones guardadas (snapshot). Entre dos monedas un solo por defecto (marcar otro
  desmarca en la misma RPC); el por defecto, la base y las que usa un tipo activo no se desactivan. La clave de un tipo de cambio sale del nombre al
  crearlo y no cambia (la nombran las fórmulas). Nada se borra: se desactiva.
- «En la barra»: hasta `TOPE_EN_LA_BARRA` (3) activos marcados, en el mismo guardado que el valor; la base lo repite tras su candado consultivo,
  tomado antes que la fila. La barra muestra `tiposEnLaBarra()`: los activos marcados o, sin ninguno, el por defecto.
- El último cambio de un tipo (popover) sale del historial, no de `actualizado_*`, y lo ve toda persona activa con el nombre, nunca el correo.
- El PT409 del popover se arma en el cliente con lo releído: un monto escrito por la base esquivaría `<Monto>`. Los tipos de cambio pasan por `<Monto>`.
- El secreto de una integración entra una vez y no vuelve a salir. apibara: dirección sólo de `apibara.tech` y no se activa sin clave (Zod y RPC).
  «Probar» de la web pública manda un cuerpo fijo a la dirección **guardada**, no sigue redirecciones y devuelve sólo el código; la app rechaza redes
  internas y, con la base en la nube, el loopback (`esDireccionDeRevalidacion()`).
- La clave del asistente de IA nunca sale del servidor (ni a la interfaz, ni a un log, ni en un error): se ven la fecha y sus últimos 4
  (`clave_termina_en`, sólo la RPC del secreto). Cambiar el origen de la dirección borra la clave y apaga el asistente (`guardarBorraLaClave()` avisa
  antes). Un uso se cuenta sólo con una respuesta 2xx.
- `registro_abierto = false` lo aplica la base (trigger en `auth.users`); `registroDisponible()` lo repite: abierto **o** sin nadie (la primera cuenta
  nace siempre, y dueña).
- Compartir tipos de cambio sale del servidor con la sesión de quien pide, nunca con los ajustes de fábrica; ids no activos se omiten y ninguno es 404.
- Enlaces de ayuda: se guarda lo que la persona oculta y su orden, nunca una lista cerrada de visibles (`armarMisElementos()`); el menú los lee al
  abrir «Ayuda», nunca en el layout.

## Ojo

- `ajustes_empresa` sólo la lee `authenticated`; acceso y manifest corren como `anon`, por eso `getAjustes()` va por `web.ajustes_acceso()`. Una
  columna necesaria antes de ingresar se suma ahí, nunca con un grant a `anon`.
- No hay permiso de «ver»: abre Empresa quien tiene `empresa.ajustes.gestionar` o `empresa.tipos_cambio.gestionar` (`PERMISOS_DE_EMPRESA`); lo que
  no puede editar va deshabilitado con el motivo. Cada action revalida la sub-ruta dueña de su dato.
- Integraciones: dirección y clave comparten la versión de la fila, así que van en modales separados (encadenadas, la segunda daría `PT409`).
  Integración nueva: `CLAVES_INTEGRACION` y, con secreto, `esquemaGuardarSecreto`. Variables de entorno sólo para infraestructura.
- `web_publica` revalida el sitio desde la base (contrato en la ficha de `web`); `integracion_guardar` sólo acepta `revalidar_url` `https://` o
  `http://` de loopback (`hint = 'revalidar_url'`). `push_web` se enciende sin la clave pública (la tarjeta dice que falta).
- Un logo variante sube primero el archivo y, si la base lo rechaza, lo descarta por `storage_refcount`.
- Con algo sin guardar, guardando o esperando la red, el popover de la barra no se cierra al tocar afuera ni con Esc.
- `demora_dias_default` y `lead_dormido_meses` no tienen interfaz; la regla de la limpieza es de `vehiculos`.
