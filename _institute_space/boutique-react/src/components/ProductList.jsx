import ProductCard from './ProductCard'

export default function ProductList({ produits, onAdd, favoris, onFavorite }) {
  if (produits.length === 0) {
    return <p className="text-center text-neutral-500">Aucun produit</p>
  }

  return (
    <div className="flex flex-wrap justify-center gap-4">
      {produits.map(product => (
        <ProductCard
          key={product.id}
          product={product}
          onAdd={onAdd}
          favorite={favoris.includes(product.id)}
          onFavorite={onFavorite}
        />
      ))}
    </div>
  )
}
