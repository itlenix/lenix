import { formatPrix } from '../utils/format'

export default function Panier({ articles, onRemove }) {
  if (articles.length === 0) {
    return <p className="text-center text-neutral-500">Votre panier est vide</p>
  }

  const total = articles.reduce((sum, item) => sum + item.price, 0)

  return (
    <div className="mx-auto max-w-xl rounded-xl border border-neutral-200 bg-white px-4">
      <ul className="divide-y divide-neutral-200">
        {articles.map(item => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
            <span className="flex-1">{item.title}</span>
            <span>{formatPrix(item.price)}</span>
            <button
              className="cursor-pointer rounded-md border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-100"
              onClick={() => onRemove(item.id)}
            >
              Supprimer
            </button>
          </li>
        ))}
      </ul>
      <strong className="block border-t border-neutral-200 py-4 text-right">Total : {formatPrix(total)}</strong>
    </div>
  )
}
