import { Clock, Info, MapPin, MessageCircle } from "lucide-react";
import Image from "next/image";
import type { AjustesPublicos } from "@/lib/tipos";

export function Pie({ ajustes }: { ajustes: AjustesPublicos }) {
  return (
    <footer className="mt-16 border-t border-bruma bg-papel">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-[auto_1fr_1fr] md:px-6">
        <Image src="/logo.png" alt={ajustes.nombre_comercial} width={720} height={741} className="h-auto w-28" />
        <div className="space-y-3 text-sm">
          <h2 className="font-display text-base font-extrabold">{ajustes.nombre_comercial}</h2>
          {ajustes.direccion ? (
            <p className="flex gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-etiqueta" aria-hidden />
              {ajustes.direccion}
            </p>
          ) : null}
          {ajustes.horarios ? (
            <p className="flex gap-2 whitespace-pre-line">
              <Clock className="mt-0.5 size-4 shrink-0 text-etiqueta" aria-hidden />
              {ajustes.horarios}
            </p>
          ) : null}
          {ajustes.whatsapp ? (
            <a
              href={`https://wa.me/${ajustes.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="-mx-2 inline-flex min-h-11 items-center gap-2 rounded-control px-2 font-bold text-whatsapp hover:underline"
            >
              <MessageCircle className="size-4" aria-hidden />
              Escribinos por WhatsApp
            </a>
          ) : null}
        </div>
        <div className="space-y-3 text-sm text-humo">
          {ajustes.informacion ? (
            <p className="flex gap-2 whitespace-pre-line">
              <Info className="mt-0.5 size-4 shrink-0 text-etiqueta" aria-hidden />
              {ajustes.informacion}
            </p>
          ) : null}
          <p>
            Los precios y el stock se actualizan desde nuestro sistema. Todo pedido queda pendiente hasta que lo confirmemos por
            WhatsApp. No se realizan cobros online.
          </p>
        </div>
      </div>
      <p className="border-t border-bruma py-4 text-center text-xs text-humo">
        © {new Date().getFullYear()} {ajustes.nombre_comercial}
      </p>
    </footer>
  );
}
