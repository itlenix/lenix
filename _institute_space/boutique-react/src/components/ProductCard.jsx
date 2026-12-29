import { formatPrix } from '../utils/format'

export default function ProductCard({ product, onAdd, favorite, onFavorite }) {
  return (
    <article className="relative flex flex-col items-start gap-3 rounded-xl border border-neutral-200 bg-white p-5">
      <button className="absolute right-3 top-3 cursor-pointer rounded-full bg-neutral-100 px-3 py-1 text-xl aria-pressed:text-red-600" aria-label="Favori" aria-pressed={favorite} onClick={() => onFavorite(product.id)}>
        {favorite ? '♥' : '♡'}
      </button>
      <img className="h-45 w-full object-contain" src={product.thumbnail} alt={product.title} />
      <h2 className="text-lg font-bold">{product.title}</h2>
      <div className="flex flex-wrap gap-1">
        {product.discountPercentage > 10 && <small className="mr-1 rounded bg-neutral-100 px-2 py-1">Promo</small>}
        {product.stock < 10 && <small className="mr-1 rounded bg-neutral-100 px-2 py-1">Stock limité</small>}
      </div>
      <p className="mt-auto text-lg font-semibold">{formatPrix(product.price)}</p>
      <button className="w-full cursor-pointer rounded-lg bg-neutral-900 px-3 py-2 text-white hover:bg-neutral-700" onClick={() => onAdd(product)}>Ajouter au panier</button>
    </article>
  )
}
