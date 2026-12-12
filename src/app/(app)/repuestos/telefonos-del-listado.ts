type FilaConTelefono = {
  id: string
  clienteTelefono: string | null
  clienteTelefonoCc: string | null
}

// El teléfono del cliente de cada proyecto de la página, escrito como el de un lead en todas partes («+591 70011002»), por id. La base ya decidió qué ve quien mira: completo en su
// cartera o por trabajo, enmascarado fuera de ella, nada sin acceso; acá sólo se le da forma. Con código de país es el de un lead; sin él, el de un proyecto externo: va como se escribió.
export function telefonosDelListado(
  filas: readonly FilaConTelefono[],
  escribirElDeUnLead: (numero: string, codigoDePais: string) => string,
): Record<string, string> {
  const telefonos: Record<string, string> = {}
  for (const fila of filas) {
    if (fila.clienteTelefono === null || fila.clienteTelefono.trim() === '') {
      continue
    }
    telefonos[fila.id] =
      fila.clienteTelefonoCc === null
        ? fila.clienteTelefono
        : escribirElDeUnLead(fila.clienteTelefono, fila.clienteTelefonoCc)
  }
  return telefonos
}
