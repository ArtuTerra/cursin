export default function Pagina({ titulo, descricao, acao, children }) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-3xl text-balance sm:text-4xl">{titulo}</h1>
          {descricao ? (
            <p className="mt-2 text-lg leading-snug text-tinta/80">{descricao}</p>
          ) : null}
        </div>
        {acao ? <div className="shrink-0">{acao}</div> : null}
      </header>
      <div className="mt-6 flex flex-col gap-4">{children}</div>
    </main>
  )
}
