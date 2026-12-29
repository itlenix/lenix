import { useState } from 'react'
import Header from './components/Header'
import Section from './components/Section'
import CategoryFilter from './components/CategoryFilter'
import ProductList from './components/ProductList'
import Panier from './components/Panier'
import Footer from './components/Footer'
import produits, { categories } from './data/produits'
import './style.css'

export default function App() {
  const [panier, setPanier] = useState([])
  const [favoris, setFavoris] = useState([])
  const [categorie, setCategorie] = useState('tous')

  const visibles = categorie === 'tous'
    ? produits
    : produits.filter(product => product.category === categorie)

  function ajouterAuPanier(product) {
    setPanier(articles => {
      if (articles.some(item => item.id === product.id)) return articles
      return [...articles, product]
    })
  }

  function supprimerDuPanier(id) {
    setPanier(articles => articles.filter(item => item.id !== id))
  }

  function basculerFavori(id) {
    setFavoris(ids => ids.includes(id)
      ? ids.filter(item => item !== id)
      : [...ids, id]
    )
  }

  return (
    <>
      <Header count={panier.length} />
      <main className="space-y-10 py-6">
        <Section titre="Catégories">
          <CategoryFilter categories={categories} categorie={categorie} onChange={setCategorie} />
        </Section>
        <Section id="produits" titre="Nos produits">
          <ProductList
            produits={visibles}
            onAdd={ajouterAuPanier}
            favoris={favoris}
            onFavorite={basculerFavori}
          />
        </Section>
        <Section id="panier" titre="Mon panier">
          <Panier articles={panier} onRemove={supprimerDuPanier} />
        </Section>
      </main>
      <Footer />
    </>
  )
}
