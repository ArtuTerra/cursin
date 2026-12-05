export default function BarraProgresso({ valor }) {
  const percentual = Math.min(100, Math.max(0, Number(valor) || 0))

  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-tinta/10"
      role="meter"
      aria-valuenow={percentual}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Progresso"
    >
      <div className="h-full rounded-full bg-marca" style={{ width: `${percentual}%` }} />
    </div>
  )
}
