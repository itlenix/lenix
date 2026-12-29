export default function CategoryFilter({ categories, categorie, onChange }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {['tous', ...categories].map(name => (
        <button
          key={name}
          aria-pressed={categorie === name}
          onClick={() => onChange(name)}
          className="cursor-pointer rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm hover:border-neutral-900 aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white"
        >
          {name === 'tous' ? 'Tous' : name}
        </button>
      ))}
    </div>
  )
}
