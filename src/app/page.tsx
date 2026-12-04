import { EstadoCatalogo } from "@/components/estados/estado-catalogo";
import { Tienda } from "@/components/tienda/tienda";
import { obtenerCatalogo } from "@/lib/catalogo-servidor";

// La página se regenera como mucho cada 30 s (o al instante cuando se guarda algo en /admin).
// El precio y el stock se vuelven a validar contra la base antes de enviar cada pedido.
export const revalidate = 30;

export default async function Inicio() {
  const r = await obtenerCatalogo("cacheable");
  if (!r.ok) return <EstadoCatalogo tipo={r.motivo} />;
  if (!r.datos.activo) return <EstadoCatalogo tipo="inactivo" ajustes={r.datos.ajustes} />;
  return <Tienda inicial={r.datos} />;
}
