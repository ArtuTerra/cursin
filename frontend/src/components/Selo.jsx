const tons = {
  neutro: 'border-tinta/15 bg-fundo text-tinta',
  marca: 'border-marca/20 bg-marca/10 text-marca',
  sucesso: 'border-sucesso/25 bg-sucesso/10 text-sucesso',
  alerta: 'border-terracota/30 bg-terracota/10 text-terracota',
}

export default function Selo({ children, tom = 'neutro' }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold ${tons[tom] ?? tons.neutro}`}>
      {children}
    </span>
  )
}
