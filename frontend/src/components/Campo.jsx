export default function Campo({ id, rotulo, ajuda, children }) {
  return (
    <div className="mt-4">
      <label className="rotulo" htmlFor={id}>{rotulo}</label>
      {children}
      {ajuda ? <p id={`${id}-ajuda`} className="mt-1 text-sm text-tinta/70">{ajuda}</p> : null}
    </div>
  )
}
