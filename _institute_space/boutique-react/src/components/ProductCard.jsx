import { formatPrix } from '../utils/format'

export default function ProductCard({ product, onAdd, favorite, onFavorite }) {
  return (
    <article className="relative flex w-60 max-w-full flex-col items-center gap-3 rounded-xl border border-neutral-200 bg-white p-5 text-center">
      <div className="absolute inset-x-3 top-3 flex gap-1 text-sm font-medium">
        {product.discountPercentage > 10 && <small className="rounded bg-red-100 px-2 py-1 text-red-800">Promo</small>}
        {product.stock < 10 && <small className="ml-auto rounded bg-amber-100 px-2 py-1 text-amber-900">Stock limité</small>}
      </div>
      <img className="mt-3 h-40 w-full object-contain" src={product.thumbnail} alt={product.title} />
      <h3 className="font-semibold">{product.title}</h3>
      <p className="mt-auto">{formatPrix(product.price)}</p>
      <div className="flex w-full items-center gap-2">
        <button
          className="size-9 cursor-pointer text-2xl text-red-600"
          aria-label={`Favori : ${product.title}`}
          aria-pressed={favorite}
          onClick={() => onFavorite(product.id)}
        >
          {favorite ? '♥' : '♡'}
        </button>
        <button
          className="flex-1 cursor-pointer rounded-lg bg-neutral-900 px-2 py-2 text-sm text-white hover:bg-neutral-700"
          onClick={() => onAdd(product)}
        >
          Ajouter au panier
        </button>
      </div>
    </article>
  )
}
