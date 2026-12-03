"use client";
import Link from "next/link";
import {
  motion,
  useReducedMotion } from "framer-motion";
import { ArrowUpRight,
  Leaf,
  HeartPulse,
} from "lucide-react";
export function WellnessHero(){
 const reduced=useReducedMotion();
 return <section className="wellness-hero"><div className="wellness-hero-grid"><motion.div className="wellness-hero-copy" initial={false} animate={reduced?{}:{y:[12,0],opacity:[.7,1]}} transition={{duration:.65}}><span className="wellness-eyebrow"> YOUR WELLNESS, PERSONALLY GUIDED</span><h1>Good health feels <span>good on you.</span></h1><p>Thoughtful nutrition, joyful movement and a coach who listens. Your journey to a healthier everyday starts right here.</p><div className="wellness-hero-actions"><Link href="/programmes" className="wellness-primary">Explore programmes <ArrowUpRight size={18}/></Link><Link href="/approach" className="wellness-secondary">Discover our approach <ArrowUpRight size={17}/></Link></div><div className="wellness-hero-foot"><span className="wellness-dot"><Leaf size={18}/></span><span>Real food. Personal care.<br/><b>A better everyday, together.</b></span></div></motion.div><div className="wellness-hero-visual"><img className="wellness-main-image" src="/images/hero.jpg" alt="A colourful nourishing meal"/><div className="wellness-glass wellness-glass-one"><span><HeartPulse size={20}/></span><div><b>Wellness that fits you</b><small>Personal guidance for real life</small></div></div><div className="wellness-glass wellness-glass-two"><span className="wellness-lime"><Leaf size={19}/></span><div><b>Little steps, lasting change</b><small>One nourishing day at a time</small></div></div><div className="wellness-image-label">A LITTLE MORE YOU <span>✳</span></div></div></div><div className="wellness-hero-bottom"><span>THOUGHTFUL WELLNESS FOR REAL LIFE</span><span>01 / EXPLORE CHATHEAL</span></div></section>
}
