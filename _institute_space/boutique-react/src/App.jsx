import produits from './data/produits'
import Header from './components/Header'
import Footer from './components/Footer'
import ProductList from './components/ProductList'
import './style.css'

export default function App() {
  return (
    <>
      <Header />
      <ProductList produits={produits} />
      <Footer />
    </>
  )
}
