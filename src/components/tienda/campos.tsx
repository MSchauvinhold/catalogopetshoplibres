import clsx from "clsx";
import { useId } from "react";

export function claseInput(conError: boolean) {
  return clsx(
    "h-12 w-full rounded-control border bg-papel px-4 text-base text-tinta placeholder:text-humo/60 transition-colors",
    "hover:border-humo focus-visible:border-tinta",
    conError ? "border-frambuesa" : "border-bruma",
  );
}

/** Etiqueta + control + error/ayuda, con los atributos de accesibilidad ya conectados. */
export function Campo({
  etiqueta,
  obligatorio = false,
  error,
  ayuda,
  children,
}: {
  etiqueta: string;
  obligatorio?: boolean;
  error?: string;
  ayuda?: string;
  children: (p: { id: string; "aria-invalid": boolean; "aria-describedby"?: string; required?: boolean }) => React.ReactNode;
}) {
  const id = useId();
  const idMensaje = `${id}-mensaje`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {etiqueta}
        {obligatorio ? <span className="text-frambuesa"> *</span> : null}
      </label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": error || ayuda ? idMensaje : undefined,
        required: obligatorio || undefined,
      })}
      {error ? (
        <p id={idMensaje} className="mt-1.5 text-sm font-semibold text-frambuesa">
          {error}
        </p>
      ) : ayuda ? (
        <p id={idMensaje} className="mt-1.5 text-sm text-humo">
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}
