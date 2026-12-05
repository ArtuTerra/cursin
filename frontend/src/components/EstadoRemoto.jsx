export default function EstadoRemoto({ carregando, erro, sucesso, vazio, onTentar, children }) {
  if (carregando) {
    return (
      <p className="painel px-4 py-5" role="status">
        Carregando…
      </p>
    )
  }

  if (erro) {
    const mensagem = typeof erro === 'string'
      ? erro
      : (erro.message || 'Não foi possível carregar.')
    return (
      <div className="painel px-4 py-5" role="alert">
        <p className="text-terracota">{mensagem}</p>
        {onTentar ? (
          <button type="button" className="btn-acao mt-4" onClick={() => onTentar()}>
            Tentar novamente
          </button>
        ) : null}
      </div>
    )
  }

  const aviso = sucesso ? (
    <p className="mb-4 rounded-2xl border border-sucesso/30 bg-papel px-4 py-3 text-sucesso" role="status">
      {sucesso}
    </p>
  ) : null

  if (typeof vazio === 'string' && vazio !== '') {
    return (
      <>
        {aviso}
        <p className="painel px-4 py-5">{vazio}</p>
      </>
    )
  }

  return (
    <>
      {aviso}
      {children}
    </>
  )
}
