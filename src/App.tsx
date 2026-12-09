import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './App.css'
import LivingPigments from './scenes/LivingPigments'

gsap.registerPlugin(ScrollTrigger)
const base = import.meta.env.BASE_URL + 'artwork/'
const works = [
 {file:'color.jpg', label:'Color / movement', words:'I create.', copy:'Art gives me another language. Color, movement and sound are ways of expressing things I cannot always put into words.'},
 {file:'ink.webp', label:'Ink / stillness', words:'I listen.', copy:'There is beauty in the space between things. The silence between guitar notes. The quiet of a line on paper.'},
 {file:'ornament.webp', label:'Form / identity', words:'I explore.', copy:'I am an artist, a musician and a designer. I want to keep discovering what those disciplines can become together.'},
 {file:'king.webp', label:'Faith / devotion', words:'I believe.', copy:'My faith in Jesus Christ is part of who I am. It belongs in the story I tell through my work.'},
]
function App(){
 const root = useRef<HTMLElement>(null)
 const [motion,setMotion] = useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [music,setMusic] = useState(false)
 useEffect(()=>{
  if(!motion || !root.current) return
  const ctx=gsap.context(()=>{
   gsap.from('.opening-title span',{yPercent:115,duration:1.4,stagger:.16,ease:'power4.out'})
   gsap.from('.opening-art',{scale:1.13,clipPath:'inset(0 100% 0 0)',duration:1.7,ease:'power3.inOut'})
   gsap.from('.opening-foot',{opacity:0,y:18,duration:1,delay:.6})
   gsap.utils.toArray<HTMLElement>('.art-scene').forEach(scene=>{
    const image=scene.querySelector('.art-image'); const heading=scene.querySelector('.scene-title')
    gsap.fromTo(image,{scale:1.13,yPercent:-4},{scale:1,yPercent:4,ease:'none',scrollTrigger:{trigger:scene,start:'top bottom',end:'bottom top',scrub:1}})
    gsap.from(heading,{y:60,opacity:0,duration:1.1,ease:'power3.out',scrollTrigger:{trigger:scene,start:'top 75%'}})
   })
  },root)
  return ()=>ctx.revert()
 },[motion])
 return <main ref={root} className={motion?'motion':'still'}>
  <header className="masthead"><a href="#opening">NN / BECOMING</a><div><button onClick={()=>setMotion(m=>!m)} aria-pressed={!motion}>Motion {motion?'on':'off'}</button><button onClick={()=>setMusic(m=>!m)} aria-expanded={music}>Soundtrack {music?'−':'+'}</button></div></header>
  {music&&<aside className="music"><button onClick={()=>setMusic(false)}>Close ×</button><iframe title="Kazukii Spotify playlist" src="https://open.spotify.com/embed/playlist/37i9dQZF1DZ06evO33Sjvj" height="352" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"/><p>Playback is independent of the visual sequence.</p></aside>}
  <section id="opening" className="opening">
   <div className="opening-art"><img src={base+'color.jpg'} alt="Vibrant magenta, cyan and yellow portrait with flowing hair" fetchPriority="high"/><LivingPigments src={base+'color.jpg'} motion={motion}/></div>
   <div className="opening-copy"><p className="eyeline">An interactive autobiography / Niels Nielsen</p><h1 className="opening-title"><span>BE</span><span>COMING<span className="dot">.</span></span></h1><p className="intro">A life told through art, sound and faith.</p></div>
   <div className="opening-foot"><a href="#first">Enter the story <span aria-hidden="true">↓</span></a><span>01 / THE AWAKENING</span></div>
  </section>
  <section className="interlude" id="first"><p className="eyeline">Prologue / before the beginning</p><h2>Not everything<br/>can be said<br/><em>in words.</em></h2><p>There are parts of my life that are hard to put into words. Music and art have always helped me find a way to express them.</p></section>
  {works.map((w,i)=><section className={'art-scene scene-'+i} key={w.file} id={'work-'+i}><figure><img className="art-image" src={base+w.file} alt={w.label+' — artwork by Niels Nielsen'} loading="lazy"/></figure><div className="scene-copy"><p className="eyeline">0{i+2} / {w.label}</p><h2 className="scene-title">{w.words}</h2><p>{w.copy}</p></div></section>)}
  <section className="outro"><p className="eyeline">The story continues</p><h2>Still becoming.</h2><p>The first movement of an unfinished life.</p><a href="#opening">Return to the beginning ↑</a><a href="https://nnart.co" target="_blank" rel="noreferrer">Visit the art studio ↗</a></section>
  <footer>© Niels Nielsen / BECOMING 2.0 · Phase 02 / Living Pigments</footer>
 </main>
}
export default App
