import { formatPrix } from '../utils/format'

export default function ProductCard({ product, onAdd }) {
  return (
    <article>
      <img src={product.thumbnail} alt={product.title} />
      <h2>{product.title}</h2>
      <div>
        {product.discountPercentage > 10 && <small>Promo</small>}
        {product.stock < 10 && <small>Stock limité</small>}
      </div>
      <p>{formatPrix(product.price)}</p>
      <button onClick={() => onAdd(product)}>Ajouter au panier</button>
    </article>
  )
}
