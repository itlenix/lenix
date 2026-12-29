import Panier from './components/Panier'
import { useState } from 'react'
import produits from './data/produits'
import Header from './components/Header'
import Footer from './components/Footer'
import ProductList from './components/ProductList'
import './style.css'

export default function App() {
  const [panier, setPanier] = useState([])

  function ajouter(product) {
    if (!panier.some(item => item.id === product.id)) {
      setPanier([...panier, product])
    }
  }

  return (
    <>
      <Header count={panier.length} />
      <ProductList produits={produits} onAdd={ajouter} />
      <Panier articles={panier} onRemove={id => setPanier(panier.filter(item => item.id !== id))} />
      <Footer />
    </>
  )
}
