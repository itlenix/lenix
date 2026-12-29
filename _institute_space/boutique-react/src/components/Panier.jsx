import { formatPrix } from '../utils/format'

export default function Panier({ articles, onRemove }) {
  const total = articles.reduce((sum, item) => sum + item.price, 0)
  return (
    <section className="mt-5 rounded-xl border border-neutral-200 p-5" id="panier">
      <h2 className="text-lg font-bold">Panier</h2>
      {articles.length === 0 && <p>Votre panier est vide.</p>}
      {articles.map(item => (
        <div className="flex items-center justify-between gap-3 border-b border-neutral-300 py-2.5" key={item.id}>
          {item.title} - {formatPrix(item.price)}
          <button className="cursor-pointer rounded-md border border-neutral-300 px-3 py-2 hover:bg-neutral-100" onClick={() => onRemove(item.id)}>Supprimer</button>
        </div>
      ))}
      <strong className="mt-4 block font-bold">Total : {formatPrix(total)}</strong>
    </section>
  )
}
