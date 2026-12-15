'use client';

import { useState, useEffect, useRef, useCallback, useMemo, type SyntheticEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';

const slides = [
  {
    eyebrow: 'MEP · SUSTAINABILITY · BIM · COMMISSIONING',
    title: <><span>Engineering</span><span>high-<span className="word-performance">pe<span className="kern-rf">r</span>fo<span className="kern-rm">r</span>mance</span></span><span>buildings</span></>,
    desc: <>SEED delivered MEP Design and Supervision for Wasl Tower, one of Dubai’s most iconic mixed-use developments, providing integrated engineering solutions that enhance building <span className="word-performance-body">pe<span className="kern-rf-body">r</span>fo<span className="kern-rm-body">r</span>mance</span>, coordination and long-term operational excellence.</>,
    image: '/image copy 2.png',
    projectInfo: 'Wasl Tower — Dubai, UAE',
  },
  {
    eyebrow: 'MEP · SUSTAINABILITY · BIM · COMMISSIONING',
    title: <><span>Engineering</span><span>high-<span className="word-performance">pe<span className="kern-rf">r</span>fo<span className="kern-rm">r</span>mance</span></span><span>buildings</span></>,
    desc: <>Engineering integrated building systems for a vibrant mixed-use <span className="word-performance-body">wate<span className="rf-fix-slide2">r</span>front</span> destination, delivering operational efficiency, sustainability and long-term building <span className="word-performance-body">pe<span className="rf-fix-slide2">r</span>formance</span>.</>,
    image: '/image copy 8.png',
    projectInfo: 'Portside Square — Dubai, UAE',
  },
  {
    eyebrow: 'MEP · SUSTAINABILITY · BIM · COMMISSIONING',
    title: <><span>Engineering</span><span>high-<span className="word-performance">pe<span className="kern-rf">r</span>fo<span className="kern-rm">r</span>mance</span></span><span>buildings</span></>,
    desc: <>Creating coordinated MEP engineering solutions for a premium residential community, designed to provide comfort, resilience and sustainable <span className="word-performance-body">pe<span className="kern-rf-body">r</span>fo<span className="kern-rm-body">r</span>mance</span> for modern living (Soto Grande).</>,
    image: '/projects/Soto Grande.webp',
    projectInfo: 'Soto Grande — Ras Al Khaimah, UAE',
  },
  {
    eyebrow: 'MEP · SUSTAINABILITY · BIM · COMMISSIONING',
    title: <><span>Engineering</span><span>high-<span className="word-performance">pe<span className="kern-rf">r</span>fo<span className="kern-rm">r</span>mance</span></span><span>buildings</span></>,
    desc: <>Delivering intelligent engineering solutions for a luxu<span className="ry-fix-body">r</span>y hospitality destination, where guest comfort, operational excellence and sustainability are seamlessly integrated (The Meriva Collection).</>,
    image: '/image copy 9.png',
    projectInfo: 'The Meriva Collection — Dubai, UAE',
  },
  {
    eyebrow: 'MEP · SUSTAINABILITY · BIM · COMMISSIONING',
    title: <><span>Engineering</span><span>high-<span className="word-performance">pe<span className="kern-rf">r</span>fo<span className="kern-rm">r</span>mance</span></span><span>buildings</span></>,
    desc: <>Providing <span className="word-performance-body">high-pe<span className="kern-rf-body">r</span>fo<span className="kern-rm-body">r</span>mance</span> MEP engineering for one of Abu Dhabi’s most prestigious branded residences, combining engineering excellence with luxu<span className="ry-fix-body">r</span>y living and long-term operational value (The St. Regis Branded Residences).</>,
    image: '/projects/stregis sector image.avif',
    projectInfo: 'The St. Regis Branded Residences — Abu Dhabi, UAE',
  }
];

export function HeroSlider() {
  const [current, setCurrent] = useState(0);
  // Becomes true once (shortly after the first slide has painted) and never resets:
  // from then on every slide image is mounted, fetched eagerly and decoded up front.
  const [preloadAll, setPreloadAll] = useState(false);
  // A slide counts as "loaded" only after its image has loaded AND been decoded,
  // so a crossfade never starts on a picture the browser still has to decode.
  const [loadedImages, setLoadedImages] = useState<Record<number, boolean>>({ 0: true });
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [pendingTarget, setPendingTarget] = useState<number | null>(null);

  const pendingRef = useRef<number | null>(null);
  pendingRef.current = pendingTarget;

  const loadedImagesRef = useRef<Record<number, boolean>>({ 0: true });
  loadedImagesRef.current = loadedImages;

  const failedImagesRef = useRef<Record<number, boolean>>({});
  failedImagesRef.current = failedImages;

  // Slide that was showing before `current`. It stays fully opaque underneath
  // (z-10) while `current` fades in on top (z-20), so the crossfade never dips
  // to the page background. Derived during render (not in an effect) so there
  // is never a committed frame where the outgoing slide is already hidden.
  const [layering, setLayering] = useState<{ current: number; previous: number | null }>({ current: 0, previous: null });
  if (layering.current !== current) {
    setLayering({ current, previous: layering.current });
  }
  const previous = layering.current === current ? layering.previous : layering.current;

  // Once a slide's image has been mounted it stays mounted, so the outgoing
  // slide still has its picture while it sits under the incoming one.
  const mountedImagesRef = useRef<Set<number>>(new Set([0]));

  // 1. After the page has finished loading (so the first slide keeps the network
  //    to itself for LCP), mount every remaining slide image so they are all
  //    fetched and decoded well before the first auto-advance at 6s.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      timer = setTimeout(() => setPreloadAll(true), 1000);
    };
    if (document.readyState === 'complete') {
      start();
    } else {
      window.addEventListener('load', start, { once: true });
    }
    return () => {
      window.removeEventListener('load', start);
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Helper to find the next slide that is loaded and has not failed
  const getNextLoadedSlide = useCallback((fromIdx: number): number => {
    for (let step = 1; step < slides.length; step++) {
      const candidate = (fromIdx + step) % slides.length;
      if (loadedImagesRef.current[candidate] && !failedImagesRef.current[candidate]) {
        return candidate;
      }
    }
    return fromIdx;
  }, []);

  // Function to safely navigate to a slide without blank flashes
  const goToSlide = useCallback((targetIdx: number) => {
    if (targetIdx === current) return;
    if (failedImagesRef.current[targetIdx]) return; // Never switch to a failed slide

    if (loadedImagesRef.current[targetIdx]) {
      setPendingTarget(null);
      setCurrent(targetIdx);
    } else {
      // Keep current slide visible until target slide image finishes loading
      setPendingTarget(targetIdx);
    }
  }, [current]);

  // Handle successful image load completions: decode before marking the slide ready
  const handleImageLoad = useCallback((idx: number, img: HTMLImageElement) => {
    const markReady = () => {
      setLoadedImages((prev) => {
        if (prev[idx]) return prev;
        return { ...prev, [idx]: true };
      });

      // If this loaded image was the pending target, transition now
      if (pendingRef.current === idx) {
        setPendingTarget(null);
        setCurrent(idx);
      }
    };
    // decode() resolves once the bitmap is ready to paint; if it rejects the
    // image has still loaded, so fall back to marking it ready.
    img.decode().then(markReady, markReady);
  }, []);

  // Handle failed image load - never allow switching to failed slides
  const handleImageError = useCallback((idx: number) => {
    setFailedImages((prev) => {
      if (prev[idx]) return prev;
      return { ...prev, [idx]: true };
    });

    // Cancel pending transition if this image failed
    if (pendingRef.current === idx) {
      setPendingTarget(null);
    }
  }, []);

  // Stable per-slide handlers. next/image re-runs its <img> ref callback (which
  // re-assigns img.src and re-requests the image) whenever `onError` changes
  // identity, so inline arrows here made every re-render reload every mounted
  // hero image — invisible on localhost, a visible blink on the deployed site.
  const imageHandlers = useMemo(
    () =>
      slides.map((_, idx) => ({
        onLoad: (e: SyntheticEvent<HTMLImageElement>) => handleImageLoad(idx, e.currentTarget),
        onError: () => handleImageError(idx),
      })),
    [handleImageLoad, handleImageError]
  );

  // Cancel pending target on timeout so the carousel never gets stuck, without revealing a blank slide
  useEffect(() => {
    if (pendingTarget === null) return;
    const timeout = setTimeout(() => {
      setPendingTarget(null);
    }, 4000);
    return () => clearTimeout(timeout);
  }, [pendingTarget]);

  // 2. Automated 6-second rotation: advances to next successfully loaded slide
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => getNextLoadedSlide(prev));
    }, 6000);
    return () => clearInterval(timer);
  }, [current, getNextLoadedSlide]);

  return (
    <section id="hero" className="relative h-screen w-full overflow-hidden">
      {/* 1. Background image stack — every layer stays mounted; only opacity changes. */}
      {slides.map((slide, idx) => {
        const isFailed = failedImages[idx];
        if (!isFailed && (idx === current || preloadAll || idx === pendingTarget)) {
          mountedImagesRef.current.add(idx);
        }
        const shouldRenderImage = !isFailed && mountedImagesRef.current.has(idx);

        const layerState =
          idx === current
            ? 'opacity-100 z-20'
            : idx === previous
              ? 'opacity-100 z-10'
              : 'opacity-0 z-0';

        return (
          <div
            key={idx}
            aria-hidden={idx !== current}
            className={`absolute inset-0 pointer-events-none transition-opacity duration-1000 ease-in-out will-change-[opacity] ${layerState}`}
          >
            {shouldRenderImage && (
              <Image
                src={slide.image}
                alt={slide.projectInfo}
                fill
                sizes="100vw"
                className="object-cover object-center"
                priority={idx === 0}
                loading="eager"
                decoding={idx === 0 ? 'async' : 'sync'}
                onLoad={imageHandlers[idx].onLoad}
                onError={imageHandlers[idx].onError}
              />
            )}
          </div>
        );
      })}

      {/* 2. Single static readability overlay above the image stack (never doubles during a crossfade). */}
      <div className="absolute inset-0 z-30 pointer-events-none">
        <div className="absolute inset-0 bg-[#0b0f19]/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f19] via-transparent to-transparent opacity-80" />
      </div>

      {/* 3. Static heading + CTAs (mounted once); only the description crossfades. */}
      <div className="relative z-40 h-full flex items-center">
        <div className="container mx-auto px-6 lg:px-12 pt-24">
          <div className="max-w-4xl">
            <h1
              className="hero-title text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-[84px] font-sans font-bold text-[#f8fafc] mb-6"
              style={{ lineHeight: 1.15 }}
            >
              {slides[current].title}
            </h1>
            {/* All descriptions share one grid cell so they crossfade in place. */}
            <div className="grid max-w-xl mb-10">
              {slides.map((slide, idx) => (
                <p
                  key={idx}
                  aria-hidden={idx !== current}
                  className={`hero-desc [grid-area:1/1] text-base sm:text-lg md:text-xl font-sans font-light text-slate-200 transition-opacity duration-1000 ease-in-out ${
                    idx === current ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  {slide.desc}
                </p>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 max-w-xs sm:max-w-none">
              <Link prefetch={false} href="/contact" className="inline-flex items-center justify-center px-6 sm:px-8 py-3.5 sm:py-4 font-sans text-[11px] font-bold tracking-[0.15em] uppercase transition-colors duration-300 bg-gold text-[#0b0f19] hover:bg-yellow-500 text-center">
                REQUEST CONSULTATION
              </Link>
              <Link prefetch={false} href="/projects" className="inline-flex items-center justify-center px-6 sm:px-8 py-3.5 sm:py-4 border border-white/20 text-white font-sans text-[11px] font-bold tracking-[0.15em] uppercase hover:border-white hover:bg-white/5 transition-colors duration-300 text-center">
                EXPLORE PROJECTS
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Project Details Overlay — labels stacked in one cell and crossfaded. */}
      <div className="absolute bottom-6 md:bottom-12 right-6 md:right-12 z-40 text-right grid">
        {slides.map((slide, idx) => (
          <span
            key={idx}
            aria-hidden={idx !== current}
            className={`[grid-area:1/1] text-white text-sm md:text-base font-medium tracking-wide transition-opacity duration-1000 ease-in-out ${
              idx === current ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {slide.projectInfo}
          </span>
        ))}
      </div>

      {/* Carousel indicators */}
      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-40 flex gap-2">
        {slides.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => goToSlide(idx)}
            className="py-3 px-1 flex items-center justify-center cursor-pointer"
            aria-label={`Go to slide ${idx + 1}`}
          >
            <span
              className={`block h-[2px] transition-all duration-500 ${
                idx === current ? 'w-12 bg-white' : 'w-6 bg-white/30 hover:bg-white/50'
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
