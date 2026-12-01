// Una variable que un texto acepta: su clave (`codigo`, que se escribe `{codigo}`), cómo se llama en el botón y si el texto la exige.
// `grupo`: el título bajo el que la agrupa el buscador de datos (Vehículo, Cotización…); `atajo`: va a la vista como botón, sin abrir el buscador.
export type VariableDelEditor = {
  clave: string
  etiqueta: string
  obligatoria?: boolean
  grupo?: string
  atajo?: boolean
}
