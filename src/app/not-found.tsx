import Link from "next/link";

export default function NoEncontrado() {
  return (
    <main className="grid min-h-dvh place-items-center bg-harina px-4 text-center">
      <div>
        <p className="font-display text-6xl font-extrabold text-etiqueta">404</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold">Esta página no existe</h1>
        <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-full bg-tinta px-6 font-bold text-papel">
          Ir al catálogo
        </Link>
      </div>
    </main>
  );
}
