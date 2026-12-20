import dynamic from 'next/dynamic'
import Hero from '@/components/Hero'
import CoffeeAnimation from '@/components/CoffeeAnimation'

function SectionSkeleton({ cards = 3, cols = 'grid-cols-1 md:grid-cols-3' }: { cards?: number; cols?: string }) {
  return (
    <div className="py-16 px-4 max-w-7xl mx-auto animate-pulse">
      <div className="flex flex-col items-center mb-10 gap-3">
        <div className="w-16 h-16 rounded-full bg-coffee-medium/25" />
        <div className="h-9 w-56 rounded-xl bg-coffee-medium/25" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-coffee-medium/20" />
      </div>
      <div className={`grid ${cols} gap-6`}>
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="h-52 rounded-2xl bg-white/70 border border-coffee-light" />
        ))}
      </div>
    </div>
  )
}

const Skills = dynamic(() => import('@/components/Skills'), {
  loading: () => <SectionSkeleton cards={4} cols="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" />,
})
const Courses = dynamic(() => import('@/components/Courses'), {
  loading: () => <SectionSkeleton cards={3} cols="grid-cols-1 md:grid-cols-3" />,
})
const Achievements = dynamic(() => import('@/components/Achievements'), {
  loading: () => <SectionSkeleton cards={4} cols="grid-cols-2 lg:grid-cols-4" />,
})
const Videos = dynamic(() => import('@/components/Videos'), {
  loading: () => <SectionSkeleton cards={2} cols="grid-cols-1 lg:grid-cols-2" />,
})
const Gallery = dynamic(() => import('@/components/Gallery'), {
  loading: () => <SectionSkeleton cards={4} cols="grid-cols-2 lg:grid-cols-4" />,
})
const Certificates = dynamic(() => import('@/components/Certificates'), {
  loading: () => <SectionSkeleton cards={1} cols="grid-cols-1 max-w-2xl mx-auto" />,
})
const Career = dynamic(() => import('@/components/Career'), {
  loading: () => <SectionSkeleton cards={2} cols="grid-cols-1 max-w-4xl mx-auto" />,
})
const Contact = dynamic(() => import('@/components/Contact'), {
  loading: () => <SectionSkeleton cards={2} cols="grid-cols-1 lg:grid-cols-2" />,
})

export default function Home() {
  return (
    <main className="min-h-screen bg-coffee-light">
      <CoffeeAnimation />
      <Hero />
      <section id="skills">
        <Skills />
      </section>
      <section id="courses">
        <Courses />
      </section>
      <section id="achievements">
        <Achievements />
      </section>
      <section id="videos">
        <Videos />
      </section>
      <section id="gallery">
        <Gallery />
      </section>
      <section id="certificates">
        <Certificates />
      </section>
      <section id="career">
        <Career />
      </section>
      <section id="contact">
        <Contact />
      </section>
    </main>
  )
}