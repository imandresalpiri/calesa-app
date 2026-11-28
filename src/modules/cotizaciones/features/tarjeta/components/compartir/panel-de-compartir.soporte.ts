import type { ArteParaCompartir, PlantillaParaCompartir } from '@/modules/artes/client'

// Lo que leen las pruebas del panel de «Compartir la cotización».
export const ID = '0b7a2f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b'

// Una plantilla de arte de imagen para el selector.
export const PLANTILLA_DE_PRUEBA: PlantillaParaCompartir = {
  id: '55555555-5555-4555-8555-555555555555',
  nombre: 'Post del lote',
  formato: 'cuadrado',
  ancho: 1080,
  alto: 1080,
}

// Lo que se lee de artes: sin plantilla por defecto (se ve la tarjeta de la cotización), una plantilla de imagen ofrecida y el texto base.
export const ARTE_DE_PRUEBA: ArteParaCompartir = {
  datos: {
    deEjemplo: false,
    vehiculo: null,
    cotizacion: {
      id: ID,
      numero: 12,
      total: { conMoneda: '$ 1.300,00', sinMoneda: '1.300,00' },
      modo: 'Oficial',
      venceEl: '2026-12-31',
      celdas: {},
      imagen: {
        src: `/cotizaciones/${ID}/imagen`,
        srcSinMoneda: `/cotizaciones/${ID}/imagen?sin-moneda=1`,
      },
    },
    lead: null,
    asesor: null,
    empresa: { nombre: 'Calesa', web: null, redes: {}, zona: 'America/La_Paz', locale: 'es-BO' },
  },
  origen: { tipo: 'subasta', campos: [] },
  logos: [],
  textoBase: 'Total: {total}',
  plantillas: {
    imagen: { filas: [PLANTILLA_DE_PRUEBA], hayMas: true, porDefecto: null },
    pdf: { filas: [], hayMas: false, porDefecto: null },
  },
  documentos: {},
}
