export default function ConfirmarExclusao({ aberto, titulo, descricao, enviando, onConfirmar, onCancelar }) {
  if (!aberto) return null

  return (
    <div className="mt-3 rounded-xl border border-terracota/30 p-3" role="alertdialog" aria-label={titulo}>
      <p className="font-semibold">{titulo}</p>
      {descricao ? <p className="mt-1">{descricao}</p> : null}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn-perigo" onClick={onConfirmar} disabled={enviando}>
          {enviando ? 'Excluindo…' : 'Confirmar exclusão'}
        </button>
        <button type="button" className="btn-secundario" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
