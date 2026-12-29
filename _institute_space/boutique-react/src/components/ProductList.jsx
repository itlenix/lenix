import ProductCard from './ProductCard'

export default function ProductList({ produits, onAdd }) {
  return (
    <main>
      {produits.map(product => (
        <ProductCard key={product.id} product={product} onAdd={onAdd} />
      ))}
    </main>
  )
}
