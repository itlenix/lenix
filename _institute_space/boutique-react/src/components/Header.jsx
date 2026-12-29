export default function Header({ count }) {
  return <header className="flex justify-between py-5 text-xl"><strong className="block font-bold">Ma boutique</strong><a href="#panier">Panier ({count})</a></header>
}
