import clsx from "clsx";
import {
  ArrowLeft,
  Banknote,
  CircleAlert,
  CircleCheck,
  ClipboardList,
  Landmark,
  Loader2,
  MapPin,
  MessageCircle,
  Pencil,
  Store,
  Truck,
} from "lucide-react";
import { useRef, useState } from "react";
import type { Ajuste, LineaCarrito } from "@/lib/carrito";
import { aCentavos, formatCentavos, formatPesos } from "@/lib/dinero";
import { textoError } from "@/lib/mapeo";
import { LIMITES, validarPedido, type CampoPedido, type ErroresPedido } from "@/lib/pedido";
import {
  MEDIOS_PAGO,
  NOMBRE_MEDIO_PAGO,
  type Cotizacion,
  type ItemCarrito,
  type MedioPago,
  type ProblemaCarrito,
  type Zona,
} from "@/lib/tipos";
import { Dialogo } from "../ui/dialogo";
import { Campo, claseInput } from "./campos";
import { ModalDireccion, type Direccion } from "./modal-direccion";

type Paso = "datos" | "resumen" | "enviado";

const ORDEN_CAMPOS: CampoPedido[] = ["nombre", "telefono", "pago", "entrega", "calle", "numero", "zona", "items"];

export function Checkout({
  abierto,
  onCerrar,
  items,
  lineas,
  subtotalCentavos,
  delivery,
  whatsappConfigurado,
  direccionLocal,
  horarios,
  onAplicarProblemas,
  onRecargarCatalogo,
  onPedidoTerminado,
}: {
  abierto: boolean;
  onCerrar: () => void;
  items: ItemCarrito[];
  lineas: LineaCarrito[];
  subtotalCentavos: number;
  delivery: Record<Zona, number | null>;
  whatsappConfigurado: boolean;
  direccionLocal: string | null;
  horarios: string | null;
  /** Ajusta el carrito con lo que informó el servidor y devuelve qué cambió. */
  onAplicarProblemas: (problemas: ProblemaCarrito[]) => Ajuste[];
  /** Pide el catálogo actualizado (precios/stock) y lo aplica. */
  onRecargarCatalogo: () => Promise<boolean>;
  /** El cliente terminó: vaciar carrito. */
  onPedidoTerminado: () => void;
}) {
  const [paso, setPaso] = useState<Paso>("datos");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [pago, setPago] = useState<MedioPago | null>(null);
  const [modo, setModo] = useState<"retiro" | "envio">("retiro");
  const [direccion, setDireccion] = useState<Direccion | null>(null);
  const [modalDireccion, setModalDireccion] = useState(false);
  const [observaciones, setObservaciones] = useState("");
  const [intentado, setIntentado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [avisos, setAvisos] = useState<Ajuste[]>([]);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [urlWhatsApp, setUrlWhatsApp] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const ocupado = useRef(false);

  const hayEnvio = delivery.Centro != null || delivery.Barrio != null;
  const zona: Zona | null = modo === "envio" && direccion ? direccion.zona : null;
  const precioZona = zona ? delivery[zona] : null;
  const deliveryCentavos = zona && precioZona != null ? aCentavos(precioZona) : 0;
  const totalCentavos = subtotalCentavos + deliveryCentavos;

  const entrega =
    modo === "retiro"
      ? { modo: "retiro" as const }
      : direccion
        ? { modo: "envio" as const, ...direccion }
        : { modo: "envio" as const };

  const datosPedido = () => ({
    items: items.map((i) => ({ producto_id: i.id, cantidad: i.cantidad })),
    nombre,
    telefono,
    pago,
    entrega,
    observaciones,
  });

  const validacion = validarPedido(datosPedido());
  const errores: ErroresPedido = intentado && !validacion.ok ? validacion.errores : {};

  function cerrar() {
    if (paso === "enviado") reiniciar(false);
    else if (paso === "resumen") setPaso("datos");
    setErrorGeneral(null);
    onCerrar();
  }

  function reiniciar(vaciar: boolean) {
    setPaso("datos");
    setCotizacion(null);
    setUrlWhatsApp(null);
    setAvisos([]);
    setIntentado(false);
    setObservaciones("");
    if (vaciar) onPedidoTerminado();
  }

  function elegirModo(m: "retiro" | "envio") {
    if (m === "envio") {
      if (!hayEnvio) return;
      if (!direccion) {
        setModalDireccion(true);
        return;
      }
    }
    setModo(m);
  }

  /** Precios (y envío) que el servidor informa distintos de los que ve el cliente. */
  function cambiosDePrecio(c: Partial<Pick<Cotizacion, "lineas" | "delivery" | "zona">>): Ajuste[] {
    const cambios: Ajuste[] = [];
    for (const l of c.lineas ?? []) {
      const enPantalla = lineas.find((x) => x.producto.id === l.producto_id);
      if (enPantalla && aCentavos(enPantalla.producto.precio) !== aCentavos(l.precio_unitario)) {
        cambios.push({ nombre: l.nombre, texto: `cambió de precio: ahora cuesta ${formatPesos(l.precio_unitario)}` });
      }
    }
    if (zona && c.zona === zona && c.delivery != null && aCentavos(c.delivery) !== deliveryCentavos) {
      cambios.push({ nombre: `Envío a ${zona}`, texto: `ahora cuesta ${formatPesos(c.delivery)}` });
    }
    return cambios;
  }

  /** Errores del servidor: carrito con cambios, delivery, red... */
  function manejarProblemas(c: (Partial<Cotizacion> & { error?: string | null }) | null, red = false) {
    if (red) return setErrorGeneral(textoError("sin_conexion"));
    if (c?.problemas && c.problemas.length > 0) {
      // Primero los precios (comparan contra lo que el cliente estaba viendo), después el stock.
      const precios = cambiosDePrecio(c);
      setAvisos([...onAplicarProblemas(c.problemas), ...precios]);
      setErrorGeneral(null);
      setPaso("datos");
      return;
    }
    setErrorGeneral(textoError(c?.error));
  }

  async function revisar() {
    if (ocupado.current) return;
    setIntentado(true);
    setAvisos([]);
    setErrorGeneral(null);
    if (!validacion.ok) {
      const primero = ORDEN_CAMPOS.find((c) => validacion.errores[c]);
      requestAnimationFrame(() => {
        const campo = formRef.current?.querySelector<HTMLElement>(`[data-campo="${primero}"]`);
        campo?.scrollIntoView({ behavior: "smooth", block: "center" });
        campo?.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true });
      });
      return;
    }
    ocupado.current = true;
    setCargando(true);
    try {
      const r = await fetch("/api/pedido/cotizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: datosPedido().items, zona }),
      }).catch(() => null);
      if (!r) return manejarProblemas(null, true);
      const c = (await r.json().catch(() => null)) as (Cotizacion & { error?: string }) | null;
      if (!c || !r.ok || !c.ok) return manejarProblemas(c);

      // ¿Cambió algún precio o el costo del envío mientras el cliente armaba el carrito?
      const cambios = cambiosDePrecio(c);
      if (cambios.length > 0) {
        await onRecargarCatalogo();
        setAvisos(cambios);
        return;
      }
      setCotizacion(c);
      setPaso("resumen");
    } finally {
      ocupado.current = false;
      setCargando(false);
    }
  }

  async function enviar() {
    if (ocupado.current || !cotizacion) return;
    ocupado.current = true;
    setCargando(true);
    setErrorGeneral(null);
    // Se abre la pestaña en el mismo clic (si no, el navegador la bloquea como ventana emergente)
    // y se le pone el enlace cuando el servidor termina de validar.
    const ventana = window.open("", "_blank");
    if (ventana) ventana.opener = null;
    try {
      const r = await fetch("/api/pedido", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datosPedido()),
      }).catch(() => null);
      if (!r) {
        ventana?.close();
        return manejarProblemas(null, true);
      }
      const datos = (await r.json().catch(() => null)) as
        | { url?: string; error?: string; cotizacion?: Cotizacion; errores?: ErroresPedido }
        | null;
      if (!r.ok || !datos?.url) {
        ventana?.close();
        if (datos?.cotizacion) return manejarProblemas(datos.cotizacion);
        if (datos?.errores) {
          setIntentado(true);
          setPaso("datos");
          return;
        }
        return manejarProblemas(datos);
      }
      // Si el total cambió entre el resumen y el envío (alguien tocó un precio justo ahora), no se
      // manda un mensaje con un total distinto al que el cliente aceptó: se muestra el nuevo.
      if (datos.cotizacion && aCentavos(datos.cotizacion.total) !== aCentavos(cotizacion.total)) {
        ventana?.close();
        setCotizacion(datos.cotizacion);
        setErrorGeneral(`El total cambió recién: ahora es ${formatPesos(datos.cotizacion.total)}. Revisalo y volvé a enviar.`);
        void onRecargarCatalogo();
        return;
      }
      setUrlWhatsApp(datos.url);
      setPaso("enviado");
      if (ventana) ventana.location.href = datos.url;
      else window.location.href = datos.url;
    } finally {
      ocupado.current = false;
      setCargando(false);
    }
  }

  const titulo = paso === "datos" ? "Finalizar pedido" : paso === "resumen" ? "Revisá tu pedido" : "¡Pedido listo!";
  const subtitulo =
    paso === "datos" ? "Completá tus datos. No hace falta registrarse." : paso === "resumen" ? "Paso 2 de 2" : undefined;

  const pie =
    paso === "datos" ? (
      <div className="space-y-3">
        <TotalesCompactos
          subtotal={subtotalCentavos}
          delivery={zona ? deliveryCentavos : null}
          total={totalCentavos}
          zona={zona}
        />
        <button
          type="button"
          onClick={revisar}
          disabled={cargando || lineas.length === 0}
          className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-control bg-etiqueta py-3.5 text-base font-extrabold text-tinta-profunda transition-colors hover:bg-etiqueta-fuerte disabled:cursor-not-allowed disabled:opacity-60"
        >
          {cargando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ClipboardList className="size-5" aria-hidden />}
          {cargando ? "Verificando stock y precios…" : "Revisar pedido"}
        </button>
      </div>
    ) : paso === "resumen" ? (
      <div className="space-y-2">
        <button
          type="button"
          onClick={enviar}
          disabled={cargando || !whatsappConfigurado}
          className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-control bg-whatsapp py-3.5 text-base font-extrabold text-papel transition-colors hover:bg-whatsapp-fuerte disabled:cursor-not-allowed disabled:opacity-60"
        >
          {cargando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <MessageCircle className="size-5" aria-hidden />}
          {cargando ? "Validando pedido…" : "Enviar pedido por WhatsApp"}
        </button>
        <button
          type="button"
          onClick={() => setPaso("datos")}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-control text-sm font-semibold text-tinta hover:bg-durazno"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Volver a editar
        </button>
      </div>
    ) : (
      <div className="flex flex-col gap-2 sm:flex-row">
        {urlWhatsApp ? (
          <a
            href={urlWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-control border-2 border-whatsapp px-4 font-bold text-whatsapp hover:bg-pasto-claro"
          >
            <MessageCircle className="size-5" aria-hidden />
            Abrir WhatsApp de nuevo
          </a>
        ) : null}
        <button
          type="button"
          onClick={() => {
            reiniciar(true);
            onCerrar();
          }}
          className="inline-flex h-12 flex-1 items-center justify-center rounded-control bg-tinta px-4 font-bold text-papel hover:bg-tinta-suave"
        >
          Listo, empezar otro pedido
        </button>
      </div>
    );

  return (
    <>
      <Dialogo abierto={abierto} onCerrar={cerrar} titulo={titulo} subtitulo={subtitulo} ancho="lg" pie={pie} vista={paso}>
        {errorGeneral ? (
          <Alerta tipo="error" titulo={errorGeneral} />
        ) : null}
        {avisos.length > 0 ? (
          <Alerta tipo="aviso" titulo="Actualizamos tu pedido con el stock y los precios de hoy:">
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {avisos.map((a, i) => (
                <li key={i}>
                  <strong>{a.nombre}</strong> {a.texto}.
                </li>
              ))}
            </ul>
            <p className="mt-2">Revisá el total y volvé a tocar «Revisar pedido».</p>
          </Alerta>
        ) : null}

        {paso === "datos" ? (
          lineas.length === 0 ? (
            <p className="py-10 text-center text-humo">Tu carrito quedó vacío. Agregá productos para hacer el pedido.</p>
          ) : (
            <form
              ref={formRef}
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void revisar();
              }}
              className="space-y-6"
            >
              <Seccion numero={1} titulo="Tus datos">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div data-campo="nombre">
                    <Campo etiqueta="Nombre completo" obligatorio error={errores.nombre}>
                      {(p) => (
                        <input
                          {...p}
                          value={nombre}
                          onChange={(e) => setNombre(e.target.value)}
                          maxLength={LIMITES.nombre}
                          autoComplete="name"
                          placeholder="Juan Pérez"
                          className={claseInput(Boolean(errores.nombre))}
                        />
                      )}
                    </Campo>
                  </div>
                  <div data-campo="telefono">
                    <Campo etiqueta="Teléfono" obligatorio error={errores.telefono} ayuda="Con característica. Ej: 3794 123456">
                      {(p) => (
                        <input
                          {...p}
                          type="tel"
                          value={telefono}
                          onChange={(e) => setTelefono(e.target.value)}
                          maxLength={24}
                          inputMode="tel"
                          autoComplete="tel"
                          placeholder="3794 123456"
                          className={claseInput(Boolean(errores.telefono))}
                        />
                      )}
                    </Campo>
                  </div>
                </div>
              </Seccion>

              <Seccion numero={2} titulo="Entrega">
                <div data-campo="entrega">
                  <div
                    role="radiogroup"
                    aria-label="Modalidad de entrega"
                    className="relative grid grid-cols-2 rounded-full bg-harina p-1 ring-1 ring-bruma"
                  >
                    <span
                      aria-hidden
                      className={clsx(
                        "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-tinta shadow transition-transform duration-300",
                        modo === "envio" && "translate-x-full",
                      )}
                    />
                    {(
                      [
                        ["retiro", "Retiro", " en el local", Store],
                        ["envio", "Envío", " a domicilio", Truck],
                      ] as const
                    ).map(([valor, corto, resto, Icono]) => (
                      <button
                        key={valor}
                        type="button"
                        role="radio"
                        aria-checked={modo === valor}
                        onClick={() => elegirModo(valor)}
                        disabled={valor === "envio" && !hayEnvio}
                        className={clsx(
                          "relative z-10 inline-flex h-11 items-center justify-center gap-2 rounded-full px-2 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:text-base",
                          modo === valor ? "text-papel" : "text-tinta",
                        )}
                      >
                        <Icono className="size-4 shrink-0" aria-hidden />
                        <span>
                          {corto}
                          <span className="sr-only sm:not-sr-only">{resto}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                  {!hayEnvio ? (
                    <p className="mt-2 text-sm font-semibold text-ambar">
                      El envío a domicilio no está disponible por ahora: el comercio todavía no configuró el costo.
                    </p>
                  ) : null}
                  {errores.entrega || errores.calle || errores.numero || errores.zona ? (
                    <p className="mt-2 text-sm font-semibold text-frambuesa">
                      {errores.entrega ?? "Completá la dirección de entrega."}
                    </p>
                  ) : null}
                </div>

                {modo === "retiro" ? (
                  <div className="mt-3 flex gap-3 rounded-2xl bg-durazno-suave p-4 text-sm">
                    <Store className="mt-0.5 size-5 shrink-0 text-etiqueta-oscura" aria-hidden />
                    <div>
                      <p className="font-bold">Retirás el pedido en el local, sin costo de envío.</p>
                      {direccionLocal ? <p className="mt-0.5 text-humo">{direccionLocal}</p> : null}
                      {horarios ? <p className="text-humo">{horarios}</p> : null}
                      <p className="mt-1 text-humo">Te avisamos por WhatsApp cuando esté listo.</p>
                    </div>
                  </div>
                ) : direccion ? (
                  <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-bruma p-4">
                    <div className="flex gap-3 text-sm">
                      <MapPin className="mt-0.5 size-5 shrink-0 text-etiqueta" aria-hidden />
                      <div>
                        <p className="font-bold">
                          {direccion.calle} {direccion.numero}
                        </p>
                        {direccion.entreCalles ? <p className="text-humo">Entre {direccion.entreCalles}</p> : null}
                        <p className="mt-1">
                          Zona <strong>{direccion.zona}</strong> · Envío{" "}
                          <strong className="tabular-nums">
                            {precioZona != null ? formatPesos(precioZona) : "no disponible"}
                          </strong>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalDireccion(true)}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-tinta hover:bg-durazno"
                    >
                      <Pencil className="size-3.5" aria-hidden />
                      Cambiar
                    </button>
                  </div>
                ) : null}
              </Seccion>

              <Seccion numero={3} titulo="Medio de pago">
                <div data-campo="pago" role="radiogroup" aria-label="Medio de pago" className="grid gap-3 sm:grid-cols-2">
                  {MEDIOS_PAGO.map((m) => {
                    const Icono = m === "Efectivo" ? Banknote : Landmark;
                    const elegido = pago === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={elegido}
                        onClick={() => setPago(m)}
                        className={clsx(
                          "flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition-colors",
                          elegido ? "border-tinta bg-durazno-suave" : "border-bruma hover:border-tinta/40",
                        )}
                      >
                        <span
                          className={clsx(
                            "grid size-10 shrink-0 place-items-center rounded-xl",
                            elegido ? "bg-tinta text-papel" : "bg-durazno text-etiqueta-oscura",
                          )}
                        >
                          <Icono className="size-5" aria-hidden />
                        </span>
                        <span>
                          <span className="block font-bold">{NOMBRE_MEDIO_PAGO[m]}</span>
                          <span className="text-sm text-humo">
                            {m === "Efectivo" ? "Pagás al recibir o retirar" : "Te pasamos los datos al confirmar"}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {errores.pago ? <p className="mt-2 text-sm font-semibold text-frambuesa">{errores.pago}</p> : null}
                <p className="mt-2 text-xs text-humo">No se cobra nada online: el pago se coordina cuando confirmamos el pedido.</p>
              </Seccion>

              <Seccion numero={4} titulo="Observaciones">
                <Campo
                  etiqueta="¿Querés agregar alguna observación sobre tu pedido?"
                  ayuda="Ej: tocar timbre, entregar por la tarde, consultar antes de enviar."
                >
                  {(p) => (
                    <textarea
                      {...p}
                      value={observaciones}
                      onChange={(e) => setObservaciones(e.target.value)}
                      maxLength={LIMITES.observaciones}
                      rows={3}
                      className={clsx(claseInput(false), "h-auto resize-none py-3")}
                    />
                  )}
                </Campo>
              </Seccion>
              {/* Enter en un campo = Revisar pedido */}
              <button type="submit" hidden aria-hidden tabIndex={-1} />
            </form>
          )
        ) : paso === "resumen" && cotizacion ? (
          <Resumen
            cotizacion={cotizacion}
            nombre={nombre}
            telefono={telefono}
            pago={pago}
            direccion={modo === "envio" ? direccion : null}
            observaciones={observaciones.trim()}
            whatsappConfigurado={whatsappConfigurado}
          />
        ) : (
          <div className="py-4 text-center">
            <span className="mx-auto grid size-20 place-items-center rounded-full bg-pasto-claro">
              <CircleCheck className="size-10 text-pasto" aria-hidden />
            </span>
            <p className="mt-5 font-display text-xl font-extrabold">Abrimos WhatsApp con tu pedido</p>
            <p className="mx-auto mt-2 max-w-md text-humo">
              <strong className="text-tinta">Recordá tocar «Enviar» en WhatsApp.</strong> Tu pedido queda{" "}
              <strong className="text-tinta">pendiente de confirmación</strong>: te respondemos para confirmar disponibilidad,
              total y entrega.
            </p>
            <p className="mx-auto mt-3 max-w-md text-sm text-humo">
              ¿No se abrió WhatsApp? Tocá «Abrir WhatsApp de nuevo».
            </p>
          </div>
        )}
      </Dialogo>

      <ModalDireccion
        abierto={modalDireccion}
        inicial={direccion}
        delivery={delivery}
        onCerrar={() => setModalDireccion(false)}
        onGuardar={(d) => {
          setDireccion(d);
          setModo("envio");
          setModalDireccion(false);
        }}
      />
    </>
  );
}

function Seccion({ numero, titulo, children }: { numero: number; titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2.5 font-display text-lg font-extrabold">
        <span className="grid size-7 place-items-center rounded-full bg-etiqueta text-sm text-tinta-profunda">{numero}</span>
        {titulo}
      </h3>
      {children}
    </section>
  );
}

function Alerta({
  tipo,
  titulo,
  children,
}: {
  tipo: "error" | "aviso";
  titulo: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className={clsx(
        "mb-5 flex gap-3 rounded-2xl p-4 text-sm",
        tipo === "error" ? "bg-frambuesa-claro text-frambuesa" : "bg-ambar-claro text-ambar",
      )}
    >
      <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="text-tinta">
        <p className="font-bold">{titulo}</p>
        {children}
      </div>
    </div>
  );
}

function TotalesCompactos({
  subtotal,
  delivery,
  total,
  zona,
}: {
  subtotal: number;
  delivery: number | null;
  total: number;
  zona: Zona | null;
}) {
  return (
    <dl className="space-y-1 text-[15px]">
      <div className="flex justify-between">
        <dt className="text-humo">Subtotal</dt>
        <dd className="font-semibold tabular-nums">{formatCentavos(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-humo">{zona ? `Delivery (${zona})` : "Delivery"}</dt>
        <dd className="font-semibold tabular-nums">{delivery == null ? "Sin cargo (retiro)" : formatCentavos(delivery)}</dd>
      </div>
      <div className="flex items-baseline justify-between pt-1">
        <dt className="font-display text-lg font-extrabold">Total</dt>
        <dd className="font-display text-2xl font-extrabold tabular-nums">{formatCentavos(total)}</dd>
      </div>
    </dl>
  );
}

function Resumen({
  cotizacion,
  nombre,
  telefono,
  pago,
  direccion,
  observaciones,
  whatsappConfigurado,
}: {
  cotizacion: Cotizacion;
  nombre: string;
  telefono: string;
  pago: MedioPago | null;
  direccion: Direccion | null;
  observaciones: string;
  whatsappConfigurado: boolean;
}) {
  return (
    <div className="space-y-5">
      {!whatsappConfigurado ? (
        <Alerta tipo="error" titulo={textoError("whatsapp_no_configurado")} />
      ) : null}

      <div className="rounded-2xl bg-harina p-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-humo">Productos</h3>
        <ul className="divide-y divide-bruma">
          {cotizacion.lineas.map((l) => (
            <li key={l.producto_id} className="flex justify-between gap-3 py-2.5 text-[15px]">
              <span>
                <span className="font-semibold">{l.nombre}</span>
                <span className="block text-sm text-humo tabular-nums">
                  {l.cantidad} x {formatPesos(l.precio_unitario)}
                </span>
              </span>
              <span className="shrink-0 font-bold tabular-nums">
                {formatCentavos(aCentavos(l.precio_unitario) * l.cantidad)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1 border-t border-bruma pt-3 text-[15px]">
          <div className="flex justify-between">
            <dt className="text-humo">Subtotal</dt>
            <dd className="font-semibold tabular-nums">{formatPesos(cotizacion.subtotal)}</dd>
          </div>
          {cotizacion.zona ? (
            <div className="flex justify-between">
              <dt className="text-humo">Delivery ({cotizacion.zona})</dt>
              <dd className="font-semibold tabular-nums">{formatPesos(cotizacion.delivery)}</dd>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between pt-1">
            <dt className="font-display text-lg font-extrabold">Total</dt>
            <dd className="font-display text-2xl font-extrabold tabular-nums">{formatPesos(cotizacion.total)}</dd>
          </div>
        </dl>
      </div>

      <dl className="grid gap-4 text-[15px] sm:grid-cols-2">
        <Dato titulo="Cliente">
          {nombre.trim()}
          <span className="block text-humo">{telefono.trim()}</span>
        </Dato>
        <Dato titulo="Medio de pago">{pago ? NOMBRE_MEDIO_PAGO[pago] : "—"}</Dato>
        <Dato titulo="Entrega">
          {direccion ? (
            <>
              Envío a domicilio
              <span className="block text-humo">
                {direccion.calle} {direccion.numero}
                {direccion.entreCalles ? ` (entre ${direccion.entreCalles})` : ""}
              </span>
              <span className="block text-humo">Zona: {direccion.zona}</span>
            </>
          ) : (
            "Retiro en el local"
          )}
        </Dato>
        <Dato titulo="Observaciones">
          <span className="whitespace-pre-line">{observaciones || "Sin observaciones"}</span>
        </Dato>
      </dl>

      <p className="flex gap-2 rounded-2xl bg-durazno-suave p-4 text-sm">
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-etiqueta-oscura" aria-hidden />
        <span>
          Al enviar se abre WhatsApp con este pedido armado. <strong>No es una compra confirmada:</strong> el pedido queda
          pendiente hasta que el comercio confirme disponibilidad.
        </span>
      </p>
    </div>
  );
}

function Dato({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wider text-humo">{titulo}</dt>
      <dd className="mt-1 font-semibold">{children}</dd>
    </div>
  );
}
