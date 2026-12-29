import { formatPrix } from '../utils/format'

export default function ProductCard({ product }) {
  return (
    <article>
      <img src={product.thumbnail} alt={product.title} />
      <h2>{product.title}</h2>
      <p>{formatPrix(product.price)}</p>
      <button>Ajouter au panier</button>
    </article>
  )
}
