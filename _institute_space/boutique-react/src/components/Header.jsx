export default function Header({ count }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-5">
      <h1 className="text-xl font-bold">Ma Boutique</h1>
      <nav className="flex gap-4 font-medium">
        <a href="#accueil">Accueil</a>
        <a href="#produits">Produits</a>
        <a href="#panier">Panier ({count})</a>
      </nav>
    </header>
  )
}
