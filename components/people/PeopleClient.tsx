'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';
import { peopleData, type PersonMember } from '@/src/data/people';

/**
 * Interactive BSBG-inspired portrait grid and profile detail modal for `/people`.
 */
export function PeopleClient() {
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

  const renderPersonCard = (person: PersonMember) => (
    <StaggerItem key={person.id}>
      <button
        type="button"
        onClick={() => setSelectedPerson(person)}
        className="group text-left w-full focus:outline-none"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900/60 border border-white/10 mb-4">
          <Image
            src={person.photo}
            alt={person.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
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
    </StaggerItem>
  );

  return (
    <div className="bg-[#0b0f19] min-h-screen text-slate-300 font-sans selection:bg-gold selection:text-[#0b0f19]">
      {/* Editorial Page Header */}
      <section className="relative bg-[#0b0f19] text-white pt-40 pb-16 md:pb-24 border-b border-white/5 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-20" />
        <div className="relative container mx-auto px-6 lg:px-12">
          <Reveal>
            <span className="text-gold text-[10px] font-semibold tracking-[0.3em] uppercase mb-4 block">
              Our People
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-sans font-bold text-white mb-6 leading-[1.12] max-w-4xl">
              People
            </h1>
            <p className="text-base md:text-xl font-sans font-light text-slate-400 leading-relaxed max-w-2xl">
              The directors, engineers and technical specialists shaping complex building systems across our regional studios.
            </p>
          </Reveal>
        </div>
      </section>

      {/* BSBG-Style Portrait Grid */}
      <section className="py-20 md:py-28 bg-[#0b0f19]">
        <div className="container mx-auto px-6 lg:px-12">
          {peopleData.length === 0 ? (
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
              {peopleData.map(renderPersonCard)}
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
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
