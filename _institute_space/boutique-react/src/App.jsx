import exemples from './data/exemples'
import Header from './components/Header'
import Footer from './components/Footer'
import ProductCard from './components/ProductCard'
import './style.css'

export default function App() {
  return (
    <>
      <Header />
      <main>
        <ProductCard product={exemples[0]} />
        <ProductCard product={exemples[1]} />
        <ProductCard product={exemples[2]} />
      </main>
      <Footer />
    </>
  )
}
