-- Si la ayuda al cotizar repuestos queda abierta junto a la hoja (`repuestos.cotizar.ayuda`): un booleano por persona, que la hoja usa cuando la
-- URL no trae `?ayuda=`. Nadie la tenía antes de esta migración, así que el check nace validado.
alter table public.preferencias_usuario add constraint preferencias_ayuda_al_cotizar_repuestos_valida
  check (clave <> 'repuestos.cotizar.ayuda' or jsonb_typeof(valor) = 'boolean');
