import clsx from "clsx";
import { Check, MapPin } from "lucide-react";
import { useState } from "react";
import { formatPesos } from "@/lib/dinero";
import { LIMITES, validarDireccion } from "@/lib/pedido";
import { ZONAS, type Zona } from "@/lib/tipos";
import { Dialogo } from "../ui/dialogo";
import { Campo, claseInput } from "./campos";

export interface Direccion {
  calle: string;
  numero: string;
  entreCalles: string;
  zona: Zona;
}

/** Modal para la dirección de entrega. El costo de cada zona viene de la configuración del inventario. */
export function ModalDireccion({
  abierto,
  inicial,
  delivery,
  onGuardar,
  onCerrar,
}: {
  abierto: boolean;
  inicial: Direccion | null;
  delivery: Record<Zona, number | null>;
  onGuardar: (d: Direccion) => void;
  onCerrar: () => void;
}) {
  return (
    <Dialogo abierto={abierto} onCerrar={onCerrar} titulo="Dirección de entrega" subtitulo="¿A dónde te llevamos el pedido?">
      {/* Se monta de nuevo cada vez que se abre: arranca con la última dirección guardada. */}
      {abierto ? <FormDireccion inicial={inicial} delivery={delivery} onGuardar={onGuardar} onCancelar={onCerrar} /> : null}
    </Dialogo>
  );
}

function FormDireccion({
  inicial,
  delivery,
  onGuardar,
  onCancelar,
}: {
  inicial: Direccion | null;
  delivery: Record<Zona, number | null>;
  onGuardar: (d: Direccion) => void;
  onCancelar: () => void;
}) {
  const [calle, setCalle] = useState(inicial?.calle ?? "");
  const [numero, setNumero] = useState(inicial?.numero ?? "");
  const [entreCalles, setEntreCalles] = useState(inicial?.entreCalles ?? "");
  const [zona, setZona] = useState<Zona | null>(inicial?.zona ?? null);
  const [intentado, setIntentado] = useState(false);

  const r = validarDireccion({ calle, numero, entreCalles, zona });
  const errores: { calle?: string; numero?: string; zona?: string } = intentado && !r.ok ? r.errores : {};

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setIntentado(true);
        if (r.ok) {
          const { calle: c, numero: n, entreCalles: ec, zona: z } = r.entrega;
          onGuardar({ calle: c, numero: n, entreCalles: ec, zona: z });
        }
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-[1fr_7.5rem] gap-3">
        <Campo etiqueta="Calle" obligatorio error={errores.calle}>
          {(p) => (
            <input
              {...p}
              value={calle}
              onChange={(e) => setCalle(e.target.value)}
              maxLength={LIMITES.calle}
              autoComplete="address-line1"
              placeholder="San Martín"
              className={claseInput(Boolean(errores.calle))}
            />
          )}
        </Campo>
        <Campo etiqueta="Número" obligatorio error={errores.numero}>
          {(p) => (
            <input
              {...p}
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              maxLength={LIMITES.numero}
              inputMode="text"
              placeholder="123"
              className={claseInput(Boolean(errores.numero))}
            />
          )}
        </Campo>
      </div>

      <Campo etiqueta="Entre calles" ayuda="Opcional. Nos ayuda a encontrarte más rápido.">
        {(p) => (
          <input
            {...p}
            value={entreCalles}
            onChange={(e) => setEntreCalles(e.target.value)}
            maxLength={LIMITES.entreCalles}
            placeholder="Colón y Belgrano"
            className={claseInput(false)}
          />
        )}
      </Campo>

      <fieldset>
        <legend className="mb-2 text-sm font-bold">
          Zona de entrega <span className="text-frambuesa">*</span>
        </legend>
        <div className="grid grid-cols-2 gap-3" role="radiogroup">
          {ZONAS.map((z) => {
            const precio = delivery[z];
            const disponible = precio != null;
            const elegida = zona === z;
            return (
              <label
                key={z}
                className={clsx(
                  "relative flex cursor-pointer flex-col gap-1 rounded-2xl border-2 p-4 transition-colors",
                  !disponible && "cursor-not-allowed opacity-55",
                  elegida ? "border-tinta bg-durazno-suave" : "border-bruma hover:border-tinta/40",
                )}
              >
                <input
                  type="radio"
                  name="zona"
                  value={z}
                  checked={elegida}
                  disabled={!disponible}
                  onChange={() => setZona(z)}
                  className="sr-only"
                />
                <span className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-display font-bold">
                    <MapPin className="size-4 text-etiqueta" aria-hidden />
                    {z}
                  </span>
                  {elegida ? (
                    <span className="grid size-6 place-items-center rounded-full bg-tinta text-papel">
                      <Check className="size-4" aria-hidden />
                    </span>
                  ) : null}
                </span>
                <span className="font-bold tabular-nums">
                  {disponible ? `Envío ${formatPesos(precio)}` : "No disponible por ahora"}
                </span>
              </label>
            );
          })}
        </div>
        {errores.zona ? <p className="mt-2 text-sm font-semibold text-frambuesa">{errores.zona}</p> : null}
      </fieldset>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className="h-12 rounded-control px-5 font-semibold text-tinta hover:bg-durazno">
          Cancelar
        </button>
        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-tinta px-6 font-bold text-papel hover:bg-tinta-suave"
        >
          <Check className="size-5" aria-hidden />
          Guardar dirección
        </button>
      </div>
    </form>
  );
}
