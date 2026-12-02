// Todo `<Drawer>` de `src/`, con lo que hace si la acción de un aviso que sale de la pantalla («Abrir ficha», `sale: true`) se pulsa
// con algo escrito en él (`.claude/rules/ui.md`, cierre 3). El `<Drawer>` sabe preguntar en su pie, pero cada formulario tiene que decirle
// que tiene algo escrito: `useCambiosSinGuardar()` o `<CambiosSinGuardar>` (los dos de `shared/ui`), o, en los dos paneles que
// preguntan por su cuenta, `useCierreConCambios()` con su `salida`. `scripts/guardas/drawers-con-salida.test.ts` falla si aparece un
// `<Drawer>` que no está acá, si uno registrado ya no lo es, o si un formulario no dice que tiene cambios.
//
// `formulario`: el archivo donde el panel dice que tiene algo escrito (a veces no es el del `<Drawer>`).
// `sinFormulario`: por qué ese panel no guarda nada tipeado.
import { DRAWERS_DE_LA_FORMULA } from './drawers-con-salida-formula'
import { sumarObjetos } from './registros-de-carriles'

export type RegistroDeDrawer =
  { formulario: string; mecanismo: 'contexto' | 'propio' } | { sinFormulario: string }

// Los del núcleo. Los de un área van en su archivo (`drawers-con-salida-formula.ts`, `areas-*/drawers-con-salida.ts`) y se suman abajo.
export const DRAWERS_DEL_NUCLEO: Record<string, RegistroDeDrawer> = {
  // --- vehiculos: «Relacionados» (T17). «Ver todos» de un grupo (`?relacionados=<tipo>`): sólo muestra filas y su «Ver más»; lo que se hace con una fila es de su «⋯» (acciones en el lugar o un enlace).
  'src/modules/vehiculos/features/relacionados/components/drawer-de-relacionados.tsx': {
    sinFormulario:
      'sólo muestra las filas de un grupo y su «Ver más»; lo que se hace con una fila es de su «⋯»',
  },
  'src/modules/vehiculos/features/relacionados/components/drawer-de-vinculos.tsx': {
    sinFormulario: 'sólo muestra el vínculo vigente de un vehículo y los anteriores',
  },
  // «Ver los vínculos anteriores» al pie del bloque «Vehículos» de la ficha del lead (`?panel=vinculos-anteriores`).
  'src/modules/vehiculos/features/vinculo/components/drawer-de-vinculos-anteriores.tsx': {
    sinFormulario: 'sólo muestra los vínculos ya cerrados de un lead, leídos con la ficha',
  },
  // --- actividad: «Ver detalle» de un cambio (`?cambio=<id>`).
  'src/modules/actividad/features/listado/components/drawer-del-cambio.tsx': {
    sinFormulario: 'sólo muestra quién hizo qué y cuándo y lo que cambió, leído al abrirse',
  },
  // --- leads
  'src/modules/leads/features/ficha/components/panel-de-edicion.tsx': {
    formulario: 'src/modules/leads/features/ficha/components/contenido-de-la-edicion.tsx',
    mecanismo: 'contexto',
  },
  'src/modules/leads/features/ficha/components/panel-de-telefono.tsx': {
    formulario: 'src/modules/leads/features/ficha/components/panel-de-telefono.tsx',
    mecanismo: 'contexto',
  },
  'src/modules/leads/features/embudo/components/panel-de-etapas.tsx': {
    formulario: 'src/modules/leads/features/embudo/components/panel-de-etapas.tsx',
    mecanismo: 'contexto',
  },
  'src/modules/leads/features/oportunidades/components/panel-de-oportunidad.tsx': {
    formulario: 'src/modules/leads/features/oportunidades/components/panel-de-oportunidad.tsx',
    mecanismo: 'contexto',
  },
  'src/modules/leads/features/cartera/components/panel-de-cartera.tsx': {
    formulario: 'src/modules/leads/features/cartera/components/panel-de-cartera.tsx',
    mecanismo: 'contexto',
  },
  'src/modules/leads/features/seguimientos/components/drawer-de-todos.tsx': {
    sinFormulario:
      'muestra la línea de tiempo o los recordatorios; lo que se escribe va en sus modales, que guardan su borrador',
  },
  // El panel de edición de la ficha de un lead (9i) es `PanelDeEdicion`, ya registrado; éste sólo es el panel que dice que los catálogos o la
  // ficha llegan, no llegaron o ya no se ven, sin formulario (lo usa la ficha).
  'src/modules/leads/features/ficha/components/panel-sin-formulario.tsx': {
    sinFormulario:
      'sólo dice que la ficha está llegando, que no se pudo leer o que el lead ya no se ve; el formulario es PanelDeEdicion, que pregunta por su cuenta',
  },
  // El panel del cliente de la hoja de cotizar (4.14-3b): elige un lead; lo único que se escribe es el texto de la búsqueda, que vive en la URL.
  'src/modules/leads/features/panel-para-cotizar/components/panel-del-cliente.tsx': {
    sinFormulario: 'elige un lead; no guarda nada tipeado (la búsqueda vive en la URL)',
  },
  // «Vincular a un lead» de un turno de la web (8.05-1): elige un lead con el buscador del panel del cliente; la búsqueda vive en la URL.
  'src/modules/leads/features/vincular-turno/components/panel-para-vincular.tsx': {
    sinFormulario: 'elige un lead; no guarda nada tipeado (la búsqueda vive en la URL)',
  },
  // El inspector del acomodo de un alta (`?pieza=`; «Nuevo lead» y el alta de vehículo de cada origen): cada cambio se aplica en el acto al acomodo de la
  // página, que avisa con su barra de cambios sin guardar.
  'src/shared/ui/acomodo/inspector-del-acomodo.tsx': {
    sinFormulario:
      'cada cambio se aplica en el acto al acomodo de la página; lo no guardado lo cuida su BarraDeCambiosSinGuardar',
  },
  // --- vehiculos
  // La edición de un vehículo (`?editar=<id>`); el alta es un modal (`modales-con-salida.ts`).
  'src/modules/vehiculos/features/alta/components/edicion-de-vehiculo.tsx': {
    formulario: 'src/modules/vehiculos/features/alta/components/edicion-de-vehiculo.tsx',
    mecanismo: 'propio',
  },
  'src/modules/vehiculos/features/vitrina/components/panel-de-vitrina.tsx': {
    formulario: 'src/modules/vehiculos/features/vitrina/components/formulario-de-vitrina.tsx',
    mecanismo: 'contexto',
  },
  // El mismo formulario de la vitrina, abierto desde el inventario (`?panel=vitrina&para=<id>`, T336).
  'src/modules/vehiculos/features/vitrina/components/panel-de-vitrina-de-la-lista.tsx': {
    formulario: 'src/modules/vehiculos/features/vitrina/components/formulario-de-vitrina.tsx',
    mecanismo: 'contexto',
  },
  // «Editar imágenes» del «⋯» (T336): la galería guarda cada cambio al instante; lo que se pierde al cerrar son las fotos elegidas y sin subir de la
  // bandeja, que no tiene borrador (`preguntaAlCerrar`).
  'src/modules/vehiculos/features/fotos/components/panel-de-imagenes.tsx': {
    formulario: 'src/modules/vehiculos/features/fotos/components/subida-de-fotos.tsx',
    mecanismo: 'contexto',
  },
  // La nota de un interés que se tipea y no se manda no tiene borrador: el panel pide `preguntaAlCerrar` (cierre 4) y pregunta
  // también al cerrar, con la pregunta en el pie del `<Drawer>`.
  'src/modules/vehiculos/features/vinculo/components/panel-agregar-vehiculo.tsx': {
    formulario: 'src/modules/vehiculos/features/vinculo/components/panel-agregar-vehiculo.tsx',
    mecanismo: 'contexto',
  },
  // El panel del vehículo de la hoja de cotizar (4.14-2a) elige un vehículo; desde el 4.14-2c1 también lo da de alta en su propio cuerpo (`?alta=`): ese formulario es el del
  // inventario y pregunta por su cuenta (`useCierreConCambios`). Desde el 4.14-2c3 «Elegido» elige el tipo de vehículo con un toque, que guarda al momento: no deja nada sin guardar.
  'src/modules/vehiculos/features/panel-para-cotizar/components/panel-del-vehiculo.tsx': {
    formulario:
      'src/modules/vehiculos/features/panel-para-cotizar/components/alta-desde-el-panel.tsx',
    mecanismo: 'propio',
  },
  // --- origenes
  // «Datos» de la página de un origen (`?panel=datos`): el formulario, diferido, dice que tiene cambios y pide preguntar al cerrar (no tiene borrador).
  'src/modules/origenes/features/origenes/components/datos/drawer-de-datos.tsx': {
    formulario: 'src/modules/origenes/features/origenes/components/datos/datos-en-el-drawer.tsx',
    mecanismo: 'contexto',
  },
  'src/modules/origenes/features/categorias/components/panel-de-categoria.tsx': {
    formulario: 'src/modules/origenes/features/categorias/components/panel-de-categoria.tsx',
    mecanismo: 'contexto',
  },
  // --- empresa
  'src/modules/empresa/features/tipos-cambio/components/panel-tipo-cambio.tsx': {
    formulario: 'src/modules/empresa/features/tipos-cambio/components/panel-tipo-cambio.tsx',
    mecanismo: 'contexto',
  },
  'src/modules/empresa/features/tipos-cambio/components/panel-nuevo-tipo-cambio.tsx': {
    formulario: 'src/modules/empresa/features/tipos-cambio/components/panel-nuevo-tipo-cambio.tsx',
    mecanismo: 'contexto',
  },
  'src/modules/empresa/features/tipos-cambio/components/panel-moneda.tsx': {
    formulario: 'src/modules/empresa/features/tipos-cambio/components/panel-moneda.tsx',
    mecanismo: 'contexto',
  },
  // --- equipo
  'src/modules/equipo/features/equipo/components/panel-roles-persona.tsx': {
    sinFormulario: 'cada interruptor guarda al instante; no hay nada escrito que perder',
  },
  // --- shared
  'src/shared/ui/campos/panel-de-campo.tsx': {
    formulario: 'src/shared/ui/campos/formulario-de-campo.tsx',
    mecanismo: 'contexto',
  },
  'src/shared/ui/filtros/filter-shell.tsx': {
    sinFormulario: 'los filtros viven en la URL y se aplican al elegirlos; no hay un borrador',
  },
  'src/app/(app)/_shell/menu-movil.tsx': {
    sinFormulario: 'la navegación del celular',
  },
  // --- flujos
  'src/modules/flujos/features/configuracion/components/panel-del-flujo.tsx': {
    formulario: 'src/modules/flujos/features/fases/components/formulario-de-datos-de-la-fase.tsx',
    mecanismo: 'contexto',
  },
  // --- cotizaciones
  'src/modules/cotizaciones/features/hoja/components/ayuda/ayuda-en-bloques.tsx': {
    sinFormulario: 'de sólo lectura: la ayuda en bloques de una celda de la hoja',
  },
  'src/modules/cotizaciones/features/listado/components/resumen-de-cotizacion.tsx': {
    sinFormulario: 'de sólo lectura: el resumen de una cotización del listado (4.16-4b)',
  },
  'src/modules/cotizaciones/features/revisiones/components/panel-de-revisiones.tsx': {
    sinFormulario:
      'de sólo lectura: las revisiones de una cotización guardada; «Ir a una fecha» es una posición, no algo que se guarde',
  },
  // --- logistica
  'src/modules/logistica/features/mover/components/drawer-del-lote.tsx': {
    formulario: 'src/modules/logistica/features/mover/components/cuerpo-del-lote.tsx',
    mecanismo: 'contexto',
  },
  'src/app/(app)/logistica/drawer-de-la-unidad.tsx': {
    sinFormulario:
      'sólo es el marco del panel de la unidad (6.01): no guarda nada tipeado; lo que cada área escriba en sus huecos va en modales que preguntan por sí solos',
  },
  // --- shared: el drawer de un catálogo que se elige (grupos de campos, categorías de FAQ); el nombre que se agrega o renombra.
  'src/shared/ui/catalogo-en-drawer/drawer-de-catalogo.tsx': {
    formulario: 'src/shared/ui/catalogo-en-drawer/formulario-del-catalogo.tsx',
    mecanismo: 'contexto',
  },
}

export const DRAWERS: Record<string, RegistroDeDrawer> = {
  ...DRAWERS_DEL_NUCLEO,
  ...DRAWERS_DE_LA_FORMULA,
  ...sumarObjetos<RegistroDeDrawer>(
    import.meta.glob('./areas-*/drawers-con-salida.ts', { eager: true }),
  ),
}
