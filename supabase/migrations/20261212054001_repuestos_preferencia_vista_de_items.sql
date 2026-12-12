-- La vista de los repuestos de un proyecto (`repuestos.items_vista`, T926): tabla o tarjetas en escritorio, como las otras listas. La base sólo admite esas dos palabras.
alter table public.preferencias_usuario
  add constraint preferencias_vista_de_items_valida
  check (clave <> 'repuestos.items_vista' or valor = any (array['"tabla"'::jsonb, '"tarjetas"'::jsonb]));
