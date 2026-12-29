import ProductCard from './ProductCard'

export default function ProductList({ produits }) {
  return (
    <main>
      {produits.map(product => (
        <ProductCard key={product.id} product={product} />
      ))}
    </main>
  )
}
