'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Stagger, StaggerItem } from '@/components/ui/Reveal';
import type { PersonMember } from '@/src/data/people';

/** Portraits in the first desktop row: preloaded, eager, high fetch priority (LCP). */
const PRIORITY_COUNT = 4;
/** Cards from here on skip layout/paint work until scrolled near (first two rows render normally). */
const DEFER_RENDER_FROM = 8;
const PORTRAIT_SIZES =
  '(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw';

/**
 * LinkedIn mark matching the About page's Engineering Leadership section.
 */
function LinkedInIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

/**
 * Interactive BSBG-inspired portrait grid and profile detail modal for `/people`.
 */
export function PeopleClient({ people }: { people: PersonMember[] }) {
  const [selectedPerson, setSelectedPerson] = useState<PersonMember | null>(null);

  useEffect(() => {
    if (!selectedPerson) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPerson(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPerson]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.style.overflow = selectedPerson ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedPerson]);

  const renderPersonCard = (person: PersonMember, index: number) => {
    const isPriority = index < PRIORITY_COUNT;
    const card = (
      <button
        type="button"
        onClick={() => setSelectedPerson(person)}
        className="group text-left w-full cursor-pointer focus:outline-none"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900/60 border border-white/10 mb-4">
          <Image
            src={person.photo}
            alt={person.name}
            fill
            sizes={PORTRAIT_SIZES}
            priority={isPriority}
            fetchPriority={isPriority ? 'high' : 'auto'}
            loading={isPriority ? undefined : 'lazy'}
            decoding="async"
            className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-500 ease-out"
          />
        </div>
        <h2 className="font-sans text-base md:text-lg font-semibold text-white group-hover:text-gold transition-colors leading-snug">
          {person.name}
        </h2>
        <p className="text-xs tracking-[0.12em] uppercase text-slate-400 group-hover:text-amber-400/90 transition-colors mt-1">
          {person.designation}
        </p>
      </button>
    );

    // First row renders visible in the server HTML (no opacity-0 entrance state),
    // so the LCP portrait can paint before JavaScript hydrates.
    if (isPriority) {
      return <div key={person.id}>{card}</div>;
    }

    return (
      <StaggerItem
        key={person.id}
        className={
          index >= DEFER_RENDER_FROM
            ? '[content-visibility:auto] [contain-intrinsic-size:auto_520px]'
            : undefined
        }
      >
        {card}
      </StaggerItem>
    );
  };

  return (
    <div className="bg-[#0b0f19] min-h-screen text-slate-300 font-sans selection:bg-gold selection:text-[#0b0f19]">
      {/* Editorial Page Header */}
      <section className="relative bg-[#0b0f19] text-white pt-28 pb-4 border-b border-white/5 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-20" />
        <div className="relative container mx-auto px-6 lg:px-12">
          {/* Rendered visible on first paint (was a fade-in Reveal) so FCP/LCP don't wait for hydration. */}
          <div>
            <span className="text-gold text-[10px] font-semibold tracking-[0.3em] uppercase mb-4 block">
              Our People
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-sans font-bold text-white mb-6 leading-[1.12] max-w-4xl">
              People
            </h1>
            <p className="text-base md:text-xl font-sans font-light text-slate-400 leading-relaxed max-w-2xl">
              The directors, engineers and technical specialists shaping complex building systems across our regional studios.
            </p>
          </div>
        </div>
      </section>

      {/* BSBG-Style Portrait Grid */}
      <section className="pt-2 pb-20 md:pb-28 bg-[#0b0f19]">
        <div className="container mx-auto px-6 lg:px-12">
          {people.length === 0 ? (
            <div className="border border-white/10 bg-[#0f172a]/40 px-8 py-16 text-center rounded-sm">
              <span className="text-gold text-[10px] font-semibold tracking-[0.25em] uppercase mb-3 block">
                Leadership &amp; Team Directory
              </span>
              <p className="text-slate-400 text-sm md:text-base font-light max-w-xl mx-auto">
                Team portraits and leadership profiles will appear here as entries are added.
              </p>
            </div>
          ) : (
            <Stagger className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
              {people.map(renderPersonCard)}
            </Stagger>
          )}
        </div>
      </section>

      {/* Profile Detail Modal */}
      {selectedPerson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 md:p-8"
          onClick={() => setSelectedPerson(null)}
        >
          <div
            className="bg-[#0f172a] border border-white/15 max-w-4xl w-full max-h-[90vh] overflow-y-auto rounded-sm p-6 md:p-10 relative text-slate-300 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedPerson(null)}
              aria-label="Close profile"
              className="absolute top-4 right-4 text-slate-400 hover:text-white text-xl w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 transition-colors"
            >
              ✕
            </button>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              <div className="md:col-span-5">
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900/60 border border-white/10">
                  <Image
                    src={selectedPerson.photo}
                    alt={selectedPerson.name}
                    fill
                    sizes="(max-width: 768px) 90vw, 350px"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>

              <div className="md:col-span-7 pt-1 md:pr-8">
                {selectedPerson.department && (
                  <span className="text-gold text-[10px] font-semibold tracking-[0.25em] uppercase mb-2 block">
                    {selectedPerson.department}
                  </span>
                )}
                <h2 className="text-2xl md:text-3xl font-sans font-bold text-white mb-2">
                  {selectedPerson.name}
                </h2>
                <p className="text-xs md:text-sm font-medium tracking-[0.14em] uppercase text-amber-400 mb-6">
                  {selectedPerson.designation}
                </p>
                {selectedPerson.bio && (
                  <p className="text-slate-300 text-sm md:text-base font-light leading-relaxed whitespace-pre-line">
                    {selectedPerson.bio}
                  </p>
                )}
                {selectedPerson.linkedin && (
                  <a
                    href={selectedPerson.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${selectedPerson.name} LinkedIn`}
                    className="inline-flex items-center gap-2 text-slate-400 hover:text-gold transition-colors mt-6"
                  >
                    <LinkedInIcon className="w-5 h-5" />
                    <span className="text-xs font-medium tracking-[0.14em] uppercase">LinkedIn</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
