import { formatPrix } from '../utils/format'

export default function Panier({ articles, onRemove }) {
  const total = articles.reduce((sum, item) => sum + item.price, 0)
  return (
    <section id="panier">
      <h2>Panier</h2>
      {articles.length === 0 && <p>Votre panier est vide.</p>}
      {articles.map(item => (
        <div key={item.id}>
          {item.title} - {formatPrix(item.price)}
          <button onClick={() => onRemove(item.id)}>Supprimer</button>
        </div>
      ))}
      <strong>Total : {formatPrix(total)}</strong>
    </section>
  )
}
