import clsx from "clsx";
import { CircleAlert, CircleCheck } from "lucide-react";
import { createContext, useCallback, useContext, useRef, useState } from "react";

type Tipo = "ok" | "error";
interface Aviso {
  id: number;
  tipo: Tipo;
  texto: string;
}

const ToastContext = createContext<(texto: string, tipo?: Tipo) => void>(() => {});

/** const avisar = useAvisos(); avisar("Agregado al carrito"). */
export function useAvisos() {
  return useContext(ToastContext);
}

export function AvisosProvider({ children }: { children: React.ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const contador = useRef(0);

  const avisar = useCallback((texto: string, tipo: Tipo = "ok") => {
    const id = ++contador.current;
    // Como mucho tres a la vez: tocar "agregar" varias veces no debe tapar la pantalla.
    setAvisos((actuales) => [...actuales.slice(-2), { id, tipo, texto }]);
    setTimeout(() => setAvisos((actuales) => actuales.filter((a) => a.id !== id)), tipo === "error" ? 6000 : 2800);
  }, []);

  return (
    <ToastContext.Provider value={avisar}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:items-end"
      >
        {avisos.map((a) => (
          <p
            key={a.id}
            className={clsx(
              "pointer-events-auto flex max-w-md animate-subir items-start gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold shadow-xl",
              a.tipo === "ok" ? "bg-tinta text-papel" : "bg-frambuesa text-papel",
            )}
          >
            {a.tipo === "ok" ? (
              <CircleCheck className="mt-0.5 size-5 shrink-0 text-etiqueta-fuerte" aria-hidden />
            ) : (
              <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
            )}
            {a.texto}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
