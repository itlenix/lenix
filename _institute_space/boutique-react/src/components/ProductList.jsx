import ProductCard from './ProductCard'

export default function ProductList({ produits, onAdd, favoris, onFavorite }) {
  return (
    <main>
      {produits.map(product => (
        <ProductCard key={product.id} product={product} onAdd={onAdd} favorite={favoris.includes(product.id)} onFavorite={onFavorite} />
      ))}
    </main>
  )
}
