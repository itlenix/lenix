import ProductCard from './ProductCard'

export default function ProductList({ produits, onAdd, favoris, onFavorite }) {
  return (
    <main className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
      {produits.map(product => (
        <ProductCard key={product.id} product={product} onAdd={onAdd} favorite={favoris.includes(product.id)} onFavorite={onFavorite} />
      ))}
    </main>
  )
}
