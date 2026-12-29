export default function Section({ id, titre, children }) {
  return (
    <section id={id} className="scroll-mt-5">
      <h2 className="mb-4 text-center text-xl font-bold">{titre}</h2>
      {children}
    </section>
  )
}
