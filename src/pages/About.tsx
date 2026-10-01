import { Building2, ShieldCheck, Sparkles } from 'lucide-react'
import { PageHero } from '../components/UI'

export default function About() {
  return (
    <main>
      <PageHero eyebrow="A PUNJAB GROUP OF COLLEGES INITIATIVE" title="A stronger bridge from learning to doing." copy="PCTLS SkillBridge helps PGC students present real proof of work, find small paid projects, and grow through their peers." />
      <section className="section about-grid">
        <article className="about-copy">
          <h2>Built around student momentum.</h2>
          <p>Talent grows faster when it's visible, trusted, and connected to meaningful work. SkillBridge is the shared professional layer for the PGC student community — a directory, a marketplace, and a place to trade what you know.</p>
        </article>
        <article className="card about-card">
          <Building2 size={26} />
          <h3>Punjab Group of Colleges</h3>
          <p>Official talent network for PGC campuses.</p>
        </article>
        <article className="card about-card">
          <ShieldCheck size={26} />
          <h3>Moderated, always</h3>
          <p>Every listing and every inquiry is reviewed by PCTLS before it goes live.</p>
        </article>
        <article className="card about-card">
          <Sparkles size={26} />
          <h3>Free to use</h3>
          <p>Skill swaps stay non-monetary; services are priced by the student who offers them.</p>
        </article>
      </section>
    </main>
  )
}
