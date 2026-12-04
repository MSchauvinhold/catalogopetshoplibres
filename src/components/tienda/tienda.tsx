"use client";

import { ArrowRight, Flame, ShoppingBag, Star } from "lucide-react";
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  agregar,
  ajustarAlCatalogo,
  aplicarProblemas,
  contarUnidades,
  fijarCantidad,
  lineasDe,
  maximoPermitido,
  quitar,
  subtotalDe,
  type Ajuste,
} from "@/lib/carrito";
import { formatCentavos } from "@/lib/dinero";
import { categoriasDe, filtrar, ordenar, type Orden } from "@/lib/filtros";
import { aDatosCatalogo } from "@/lib/mapeo";
import type { DatosCatalogo, ProblemaCarrito, ProductoCatalogo } from "@/lib/tipos";
import { AvisosProvider, useAvisos } from "../ui/toast";
import { Banner } from "./banner";
import { CatalogoCompleto } from "./catalogo-completo";
import { Checkout } from "./checkout";
import { DetalleProducto } from "./detalle-producto";
import { Encabezado } from "./encabezado";
import { PanelCarrito } from "./panel-carrito";
import { Pie } from "./pie";
import { CategoriasRapidas, FilaProductos } from "./secciones";
import { carritoActual, guardarCarrito, useCarrito } from "./use-carrito";

export function Tienda({ inicial }: { inicial: DatosCatalogo }) {
  return (
    <AvisosProvider>
      <TiendaInterna inicial={inicial} />
    </AvisosProvider>
  );
}

function TiendaInterna({ inicial }: { inicial: DatosCatalogo }) {
  const avisar = useAvisos();
  const [datos, setDatos] = useState(inicial);
  const { items, actualizar } = useCarrito();

  const [busqueda, setBusqueda] = useState("");
  const busquedaDiferida = useDeferredValue(busqueda);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [orden, setOrden] = useState<Orden>("destacados");
  const [soloDisponibles, setSoloDisponibles] = useState(false);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [checkoutAbierto, setCheckoutAbierto] = useState(false);
  const [detalle, setDetalle] = useState<ProductoCatalogo | null>(null);
  const [latido, setLatido] = useState(0);

  const porId = useMemo(() => new Map(datos.productos.map((p) => [p.id, p])), [datos.productos]);

  // Al abrir la página (o al recibir datos nuevos) el carrito guardado se ajusta al stock real.
  useEffect(() => {
    const { items: ajustados, ajustes } = ajustarAlCatalogo(carritoActual(), porId);
    if (ajustes.length > 0) {
      guardarCarrito(ajustados);
      ajustes.slice(0, 3).forEach((a) => avisar(`${a.nombre} ${a.texto}.`, "error"));
    }
  }, [porId, avisar]);

  const lineas = useMemo(() => lineasDe(items, porId), [items, porId]);
  const subtotal = subtotalDe(lineas);
  const unidades = contarUnidades(lineas.map((l) => ({ id: l.producto.id, cantidad: l.cantidad })));
  const enCarrito = useCallback((id: string) => items.find((i) => i.id === id)?.cantidad ?? 0, [items]);

  const onAgregar = useCallback(
    (p: ProductoCatalogo) => {
      let agregadas = 0;
      actualizar((actual) => {
        const r = agregar(actual, p);
        agregadas = r.agregadas;
        return r.items;
      });
      if (agregadas > 0) {
        setLatido((n) => n + 1);
        avisar(`Agregaste «${p.nombre}» al carrito`);
      } else {
        avisar(
          maximoPermitido(p) === 0 ? `«${p.nombre}» no tiene stock.` : `Ya tenés todo el stock disponible de «${p.nombre}».`,
          "error",
        );
      }
    },
    [actualizar, avisar],
  );

  const onCambiar = useCallback(
    (p: ProductoCatalogo, cantidad: number) => {
      actualizar((actual) => fijarCantidad(actual, p.id, cantidad, maximoPermitido(p)));
    },
    [actualizar],
  );

  const recargarCatalogo = useCallback(async () => {
    try {
      const r = await fetch("/api/catalogo", { cache: "no-store" });
      if (!r.ok) return false;
      setDatos(aDatosCatalogo(await r.json()));
      return true;
    } catch {
      return false;
    }
  }, []);

  const onAplicarProblemas = useCallback(
    (problemas: ProblemaCarrito[]): Ajuste[] => {
      let ajustes: Ajuste[] = [];
      actualizar((actual) => {
        const r = aplicarProblemas(actual, problemas, porId);
        ajustes = r.ajustes;
        return r.items;
      });
      // Trae el stock nuevo para que las tarjetas también se actualicen.
      void recargarCatalogo();
      return ajustes;
    },
    [actualizar, porId, recargarCatalogo],
  );

  const categorias = useMemo(() => categoriasDe(datos.productos), [datos.productos]);
  const filtrando = Boolean(busquedaDiferida.trim()) || categoria !== null;
  const visibles = useMemo(
    () => ordenar(filtrar(datos.productos, { busqueda: busquedaDiferida, categoria, soloDisponibles }), orden),
    [datos.productos, busquedaDiferida, categoria, soloDisponibles, orden],
  );
  const masVendidos = useMemo(
    () => ordenar(datos.productos.filter((p) => p.mas_vendido), "destacados").slice(0, 12),
    [datos.productos],
  );
  const destacados = useMemo(
    () => ordenar(datos.productos.filter((p) => p.destacado), "destacados").slice(0, 12),
    [datos.productos],
  );

  const hayEnvio = datos.delivery.Centro != null || datos.delivery.Barrio != null;

  function irAlCatalogo() {
    requestAnimationFrame(() => document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" }));
  }

  const acciones = { enCarrito, onAgregar, onCambiar, onVer: setDetalle };
  const tituloCatalogo = categoria
    ? categoria
    : busquedaDiferida.trim()
      ? `Resultados para «${busquedaDiferida.trim()}»`
      : "Catálogo completo";

  return (
    <>
      <Encabezado
        nombre={datos.ajustes.nombre_comercial}
        busqueda={busqueda}
        onBuscar={setBusqueda}
        unidades={unidades}
        latido={latido}
        onAbrirCarrito={() => setCarritoAbierto(true)}
        categorias={categorias.map((c) => c.nombre)}
        categoria={categoria}
        onCategoria={(c) => {
          setCategoria(c);
          if (c) irAlCatalogo();
        }}
      />

      <main className="mx-auto max-w-7xl space-y-12 px-4 pb-28 pt-5 md:px-6 md:pb-12 md:pt-8">
        {!filtrando ? (
          <>
            <Banner ajustes={datos.ajustes} delivery={datos.delivery} />
            <CategoriasRapidas
              categorias={categorias}
              onElegir={(c) => {
                setCategoria(c);
                irAlCatalogo();
              }}
            />
            <FilaProductos
              id="mas-vendidos"
              titulo="Más vendidos"
              descripcion="Los que más eligen nuestros clientes."
              icono={<Flame className="size-6 text-etiqueta" aria-hidden />}
              productos={masVendidos}
              verTodos={irAlCatalogo}
              {...acciones}
            />
            <FilaProductos
              id="destacados"
              titulo="Destacados"
              descripcion="Recomendados y promociones de la semana."
              icono={<Star className="size-6 text-etiqueta" aria-hidden />}
              productos={destacados}
              verTodos={irAlCatalogo}
              {...acciones}
            />
          </>
        ) : null}

        <CatalogoCompleto
          productos={visibles}
          total={categoria ? datos.productos.filter((p) => p.categoria === categoria).length : datos.productos.length}
          titulo={tituloCatalogo}
          orden={orden}
          onOrden={setOrden}
          soloDisponibles={soloDisponibles}
          onSoloDisponibles={setSoloDisponibles}
          hayFiltros={filtrando || soloDisponibles}
          onLimpiar={() => {
            setBusqueda("");
            setCategoria(null);
            setSoloDisponibles(false);
          }}
          {...acciones}
        />
      </main>

      <Pie ajustes={datos.ajustes} />

      {/* Barra del carrito en el celular: siempre a mano mientras se recorre el catálogo. */}
      {unidades > 0 && !carritoAbierto && !checkoutAbierto ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-bruma bg-papel/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
          <button
            type="button"
            onClick={() => setCarritoAbierto(true)}
            className="flex h-13 w-full items-center justify-between gap-3 rounded-control bg-tinta px-4 py-3 font-bold text-papel"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="size-5" aria-hidden />
              Ver carrito ({unidades})
            </span>
            <span className="flex items-center gap-1.5 tabular-nums">
              {formatCentavos(subtotal)}
              <ArrowRight className="size-4" aria-hidden />
            </span>
          </button>
        </div>
      ) : null}

      <PanelCarrito
        abierto={carritoAbierto}
        onCerrar={() => setCarritoAbierto(false)}
        lineas={lineas}
        subtotalCentavos={subtotal}
        onCambiar={(id, n) => {
          const p = porId.get(id);
          actualizar((a) => (p ? fijarCantidad(a, id, n, maximoPermitido(p)) : quitar(a, id)));
        }}
        onQuitar={(id) => actualizar((a) => quitar(a, id))}
        onVaciar={() => actualizar(() => [])}
        onFinalizar={() => {
          setCarritoAbierto(false);
          setCheckoutAbierto(true);
        }}
        hayEnvio={hayEnvio}
      />

      <Checkout
        abierto={checkoutAbierto}
        onCerrar={() => setCheckoutAbierto(false)}
        items={lineas.map((l) => ({ id: l.producto.id, cantidad: l.cantidad }))}
        lineas={lineas}
        subtotalCentavos={subtotal}
        delivery={datos.delivery}
        whatsappConfigurado={Boolean(datos.ajustes.whatsapp)}
        direccionLocal={datos.ajustes.direccion}
        horarios={datos.ajustes.horarios}
        onAplicarProblemas={onAplicarProblemas}
        onRecargarCatalogo={recargarCatalogo}
        onPedidoTerminado={() => actualizar(() => [])}
      />

      <DetalleProducto
        producto={detalle ? (porId.get(detalle.id) ?? detalle) : null}
        enCarrito={detalle ? enCarrito(detalle.id) : 0}
        onCerrar={() => setDetalle(null)}
        onAgregar={onAgregar}
        onIrAlCarrito={() => {
          setDetalle(null);
          setCarritoAbierto(true);
        }}
      />
    </>
  );
}
