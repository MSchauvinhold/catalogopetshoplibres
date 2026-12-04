import { Clock, MapPin, MessageCircle, PlugZap, Wrench } from "lucide-react";
import Image from "next/image";
import type { AjustesPublicos } from "@/lib/tipos";
import { BotonReintentar } from "./boton-reintentar";

/** Pantallas cuando el catálogo no se puede mostrar: sin configurar, sin conexión o pausado. */
export function EstadoCatalogo({
  tipo,
  ajustes,
}: {
  tipo: "sin_configurar" | "sin_conexion" | "error" | "inactivo";
  ajustes?: AjustesPublicos;
}) {
  const textos = {
    sin_configurar: {
      titulo: "Falta configurar el catálogo",
      texto: "Copiá .env.example a .env.local y completá la URL y la clave anon del Supabase del inventario.",
      Icono: Wrench,
    },
    sin_conexion: {
      titulo: "No pudimos cargar el catálogo",
      texto: "Parece que hay un problema de conexión. Probá de nuevo en unos segundos.",
      Icono: PlugZap,
    },
    error: {
      titulo: "No pudimos cargar el catálogo",
      texto: "Estamos teniendo un problema técnico. Probá de nuevo en unos minutos.",
      Icono: PlugZap,
    },
    inactivo: {
      titulo: "El catálogo online está en pausa",
      texto: "Por el momento no estamos recibiendo pedidos por la web. Escribinos y te ayudamos.",
      Icono: Clock,
    },
  }[tipo];

  return (
    <main className="grid min-h-dvh place-items-center bg-harina px-4 py-12">
      <div className="w-full max-w-md rounded-[2rem] border border-bruma bg-papel p-8 text-center shadow-sm">
        <Image src="/logo.png" alt="Libres Pet Shop" width={720} height={741} priority className="mx-auto h-auto w-32" />
        <span className="mx-auto mt-6 grid size-14 place-items-center rounded-full bg-durazno">
          <textos.Icono className="size-7 text-etiqueta-oscura" aria-hidden />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight">{textos.titulo}</h1>
        <p className="mt-2 text-humo">{textos.texto}</p>

        {tipo === "inactivo" && ajustes ? (
          <div className="mt-6 space-y-2 text-sm">
            {ajustes.direccion ? (
              <p className="flex items-center justify-center gap-2">
                <MapPin className="size-4 text-etiqueta" aria-hidden />
                {ajustes.direccion}
              </p>
            ) : null}
            {ajustes.horarios ? <p className="text-humo">{ajustes.horarios}</p> : null}
            {ajustes.whatsapp ? (
              <a
                href={`https://wa.me/${ajustes.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex h-12 items-center gap-2 rounded-full bg-whatsapp px-6 font-bold text-papel hover:bg-whatsapp-fuerte"
              >
                <MessageCircle className="size-5" aria-hidden />
                Escribinos por WhatsApp
              </a>
            ) : null}
          </div>
        ) : null}

        {tipo === "sin_conexion" || tipo === "error" ? <BotonReintentar /> : null}
      </div>
    </main>
  );
}
