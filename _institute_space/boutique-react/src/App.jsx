import Panier from './components/Panier'
import { useState } from 'react'
import produits from './data/produits'
import Header from './components/Header'
import Footer from './components/Footer'
import ProductList from './components/ProductList'
import './style.css'

export default function App() {
  const [panier, setPanier] = useState([])
  const [favoris, setFavoris] = useState([])
  const [categorie, setCategorie] = useState('')
  const categories = [...new Set(produits.map(product => product.category))]
  const visibles = produits.filter(product => !categorie || product.category === categorie)

  function toggleFavori(id) {
    setFavoris(favoris.includes(id) ? favoris.filter(item => item !== id) : [...favoris, id])
  }

  function ajouter(product) {
    if (!panier.some(item => item.id === product.id)) {
      setPanier([...panier, product])
    }
  }

  return (
    <>
      <Header count={panier.length} />
      <label className="mb-6 flex items-center gap-3 font-medium">
        Catégorie
        <select className="rounded-lg border border-neutral-300 bg-white px-3 py-2" value={categorie} onChange={event => setCategorie(event.target.value)}>
          <option value="">Toutes les catégories</option>
          {categories.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <ProductList produits={visibles} onAdd={ajouter} favoris={favoris} onFavorite={toggleFavori} />
      <Panier articles={panier} onRemove={id => setPanier(panier.filter(item => item.id !== id))} />
      <Footer />
    </>
  )
}
