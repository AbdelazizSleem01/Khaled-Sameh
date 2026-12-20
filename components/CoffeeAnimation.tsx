export default function CoffeeAnimation() {
  return (
    <div
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-coffee-medium/15 blur-3xl" />
      <div className="absolute top-1/3 -right-20 w-80 h-80 rounded-full bg-amber-300/15 blur-3xl" />
      <div className="absolute bottom-1/4 left-1/4 w-64 h-64 rounded-full border border-coffee-brown/10" />
      <div className="absolute top-2/3 right-1/3 w-96 h-96 rounded-full border border-coffee-medium/10" />
    </div>
  )
}