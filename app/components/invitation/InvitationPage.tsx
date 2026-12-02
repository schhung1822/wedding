'use client'

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { gsap } from 'gsap'
import { Home, MapPinHouse } from 'lucide-react'
import Image from 'next/image'
import { useNavigationStore } from '@stores'
import { useRouter } from 'next/navigation'
import type { InvitationConfig, SideKey, WeddingConfig } from '@/weddings/types'
import { homePath } from '../wedding/WeddingContext'
import { DecorativeFlower, GiftFlower } from './GiftFlower'

const SECTION_COUNT = 3

/** CSS url() value; quotes keep paths with spaces/brackets working. */
const cssUrl = (path: string) => `url("${path.replace(/"/g, '%22')}")`

/** Color with transparency, for hex (#rgb / #rrggbb) or any other CSS color. */
function withAlpha(color: string, alpha: number) {
  const hex = color.trim().replace('#', '')
  if (/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(hex)) {
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex
    const n = parseInt(full, 16)
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
  }
  return `color-mix(in srgb, ${color} ${alpha * 100}%, transparent)`
}

/** Responsive background: mobile image below 768px, desktop image from 768px (see .responsive-bg). */
const responsiveBg = (image: { mobile: string; desktop: string }) =>
  ({ '--img-mobile': cssUrl(image.mobile), '--img-desktop': cssUrl(image.desktop) }) as React.CSSProperties

/** Photo overlay: height comes from the layout, width from the image's own ratio. Mobile / desktop file switches at 768px. */
function StagePhoto({ photo }: { photo: { mobile: string; desktop: string } }) {
  const url = (path: string) => path.replace(/ /g, '%20').replace(/,/g, '%2C')
  return (
    <picture className="fade-element">
      <source media="(min-width: 768px)" srcSet={url(photo.desktop)} />
      { }
      <img src={photo.mobile} alt="" draggable={false} />
    </picture>
  )
}

interface InvitationPageProps {
  wedding: WeddingConfig
  /** 'groom' = trang nhà trai, 'bride' = trang nhà gái */
  side: SideKey
  /** '' for the default wedding, '/<slug>' for the others */
  basePath: string
}

export default function InvitationPage({ wedding, side, basePath }: InvitationPageProps) {
  const router = useRouter()
  const sideData = wedding[side]
  const { fonts, groom, bride } = wedding

  // Shared invitation content, with optional per-side overrides
  const inv: InvitationConfig = useMemo(() => ({
    ...wedding.invitation,
    ...sideData.invitation,
    colors: { ...wedding.invitation.colors, ...sideData.invitation?.colors }
  }), [wedding.invitation, sideData.invitation])
  const { colors } = inv

  const containerRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLDivElement>(null)
  const section1Ref = useRef<HTMLDivElement>(null)
  const section2Ref = useRef<HTMLDivElement>(null)
  const section3Ref = useRef<HTMLDivElement>(null)
  const backgroundRef = useRef<HTMLDivElement>(null)
  const loadingRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)

  const [currentSection, setCurrentSection] = useState(0)
  const [showQR, setShowQR] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)

  // Refs (not state) so event listeners never read stale values
  const currentSectionRef = useRef(0)
  const isAnimatingRef = useRef(false)
  const sectionTlRef = useRef<gsap.core.Timeline | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [isReady, setIsReady] = useState(false)
  const [resourcesLoaded, setResourcesLoaded] = useState(false)

  // Resource loading tracking
  const [loadingStatus, setLoadingStatus] = useState({
    fonts: false,
    images: false,
    dom: false
  })

  // Check mobile device
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Pre-hide all elements immediately
  useEffect(() => {
    if (typeof window === 'undefined') return

    // Hide all main content immediately to prevent FOUC
    const elementsToHide = [
      containerRef.current,
      titleRef.current,
      section1Ref.current,
      section2Ref.current,
      section3Ref.current
    ]

    elementsToHide.forEach(element => {
      if (element) {
        gsap.set(element, { opacity: 0, visibility: 'hidden' })
      }
    })

    setIsReady(true)
  }, [])

  // Font loading checker
  useEffect(() => {
    if (typeof window === 'undefined') return

    const checkFonts = async () => {
      try {
        // Wait for all custom fonts to load
        await Promise.all([
          document.fonts.load('normal 1em TitleFont'),
          document.fonts.load('normal 1em NameFont'),
          document.fonts.load('normal 1em BodyFont')
        ])

        setLoadingStatus(prev => ({ ...prev, fonts: true }))
      } catch {
        console.log('Font loading fallback after timeout')
        // Fallback after timeout
        setTimeout(() => {
          setLoadingStatus(prev => ({ ...prev, fonts: true }))
        }, 3000)
      }
    }

    // Start font loading check
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        checkFonts()
      })
    } else {
      // Fallback for browsers without font loading API
      setTimeout(() => {
        setLoadingStatus(prev => ({ ...prev, fonts: true }))
      }, 2000)
    }
  }, [])

  // Image preloading
  useEffect(() => {
    if (typeof window === 'undefined') return

    // Same breakpoint (md = 768px) as .responsive-bg
    const variant = window.matchMedia('(min-width: 768px)').matches ? 'desktop' : 'mobile'
    const imagesToLoad = [
      inv.background[variant],
      ...inv.photos.map((photo) => photo[variant]),
      inv.logo,
      sideData.gift.qrImage
    ]

    let loadedCount = 0
    const totalImages = imagesToLoad.length

    const updateImageProgress = () => {
      loadedCount++

      if (loadedCount === totalImages) {
        setLoadingStatus(prev => ({ ...prev, images: true }))
      }
    }

    // Preload all images
    imagesToLoad.forEach(src => {
      const img = new window.Image()
      img.onload = updateImageProgress
      img.onerror = updateImageProgress // Count failed loads too
      img.src = src
    })

    // Fallback timeout
    const fallback = setTimeout(() => {
      setLoadingStatus(prev => ({ ...prev, images: true }))
    }, 10000) // 10 second fallback
    return () => clearTimeout(fallback)
  }, [inv, sideData.gift.qrImage])

  // DOM ready checker
  useEffect(() => {
    if (typeof window === 'undefined') return

    const checkDOMReady = () => {
      if (document.readyState === 'complete') {
        setLoadingStatus(prev => ({ ...prev, dom: true }))
      } else {
        document.addEventListener('readystatechange', () => {
          if (document.readyState === 'complete') {
            setLoadingStatus(prev => ({ ...prev, dom: true }))
          }
        })
      }
    }

    checkDOMReady()
  }, [])

  // Check if all resources are loaded
  useEffect(() => {
    const allLoaded = Object.values(loadingStatus).every(status => status === true)
    if (allLoaded && !resourcesLoaded) {
      setResourcesLoaded(true)
    }
  }, [loadingStatus, resourcesLoaded])

  // Loading progress animation based on actual loading
  useEffect(() => {
    if (typeof window === 'undefined' || !isReady) return

    const loadedCount = Object.values(loadingStatus).filter(Boolean).length
    const totalResources = Object.keys(loadingStatus).length
    const targetProgress = (loadedCount / totalResources) * 100

    // Animate progress bar to current loading state
    if (progressBarRef.current) {
      gsap.to(progressBarRef.current, {
        width: `${targetProgress}%`,
        duration: 0.5,
        ease: "power2.out"
      })
    }

    setLoadingProgress(targetProgress)

    // When all resources are loaded, complete the loading
    if (resourcesLoaded) {
      // Ensure progress reaches 100%
      if (progressBarRef.current) {
        gsap.to(progressBarRef.current, {
          width: '100%',
          duration: 0.3,
          ease: "power2.out"
        })
      }

      // Start fade out animation after a brief delay
      setTimeout(() => {
        if (loadingRef.current) {
          gsap.to(loadingRef.current, {
            opacity: 0,
            duration: 1,
            ease: "power2.inOut",
            onComplete: () => {
              setIsLoading(false)

              // Show main content after loading completes
              if (containerRef.current) {
                gsap.set(containerRef.current, { visibility: 'visible' })
                gsap.to(containerRef.current, {
                  opacity: 1,
                  duration: 0.8,
                  ease: "power2.out"
                })
              }
            }
          })
        }
      }, 800) // Brief delay to show 100% completion
    }
  }, [loadingStatus, resourcesLoaded, isReady])

  // Initialize once loading is complete
  useEffect(() => {
    if (typeof window === 'undefined' || isInitialized || isLoading) return

    // Prevent default scrolling
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'

    const sections = [section1Ref.current, section2Ref.current, section3Ref.current]

    // Only section 1 is visible; the others are fully hidden (visibility: hidden)
    sections.forEach((section, index) => {
      if (!section) return
      if (index === 0) {
        gsap.set(section, { autoAlpha: 1, zIndex: 30 })
        const elements = section.querySelectorAll('.fade-element')
        gsap.set(elements, { opacity: 0 })
        // Kept in a ref so it can be killed if the user scrolls before it finishes
        sectionTlRef.current = gsap.timeline({ delay: 1 }).to(elements, {
          opacity: 1,
          duration: 0.8,
          stagger: 0.2,
          ease: "power2.out"
        })
      } else {
        gsap.set(section, { autoAlpha: 0, zIndex: 20 })
      }
    })

    // Title animation - only show after loading
    if (titleRef.current) {
      gsap.set(titleRef.current, { opacity: 0, y: -50, visibility: 'visible' })
      gsap.to(titleRef.current, {
        opacity: 1,
        y: 0,
        duration: 1.5,
        delay: 1.2,
        ease: "power2.out"
      })
    }

    setIsInitialized(true)

    return () => {
      document.body.style.overflow = 'auto'
      document.documentElement.style.overflow = 'auto'
    }
  }, [isInitialized, isLoading])

  // Mouse parallax effect (only on desktop)
  useEffect(() => {
    if (typeof window === 'undefined' || isMobile || isLoading) return

    // quickTo reuses one tween per property instead of creating new tweens on every mousemove
    type Mover = { x: (v: number) => void; y: (v: number) => void; fx: number; fy: number }
    const makeMover = (el: Element, duration: number, fx: number, fy: number): Mover => ({
      x: gsap.quickTo(el, 'x', { duration, ease: 'power2.out' }),
      y: gsap.quickTo(el, 'y', { duration, ease: 'power2.out' }),
      fx,
      fy
    })

    const movers: Mover[] = []
    if (backgroundRef.current) movers.push(makeMover(backgroundRef.current, 1, -1, -1))
    if (titleRef.current) movers.push(makeMover(titleRef.current, 0.8, 0.5, 0.3))

    // Parallax for visible section elements
    const sections = [section1Ref.current, section2Ref.current, section3Ref.current]
    sections[currentSection]?.querySelectorAll('.parallax-element').forEach((element, index) => {
      movers.push(makeMover(element, 0.6 + index * 0.1, 0.2 + index * 0.1, 0.15 + index * 0.05))
    })

    let frame = 0
    let mx = 0
    let my = 0
    const handleMouseMove = (e: MouseEvent) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 30
      my = (e.clientY / window.innerHeight - 0.5) * 30
      if (frame) return
      // At most one update per animation frame
      frame = requestAnimationFrame(() => {
        frame = 0
        movers.forEach((m) => {
          m.x(mx * m.fx)
          m.y(my * m.fy)
        })
      })
    }

    window.addEventListener('mousemove', handleMouseMove)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [currentSection, isMobile, isLoading])

  // Section transition: the old section fades out and is fully hidden BEFORE the new one appears,
  // so images from different sections never overlap.
  const changeSection = useCallback((target: number) => {
    const from = currentSectionRef.current
    const to = Math.max(0, Math.min(SECTION_COUNT - 1, target))
    if (to === from || isAnimatingRef.current) return

    const sections = [section1Ref.current, section2Ref.current, section3Ref.current]
    const fromEl = sections[from]
    const toEl = sections[to]
    if (!fromEl || !toEl) return

    isAnimatingRef.current = true
    currentSectionRef.current = to
    setCurrentSection(to)

    const fromItems = Array.from(fromEl.querySelectorAll('.fade-element'))
    const toItems = Array.from(toEl.querySelectorAll('.fade-element'))
    const others = sections.filter((s): s is HTMLDivElement => !!s && s !== toEl)

    // Stop the intro / any running fade so no leftover tween can bring an old image back
    sectionTlRef.current?.kill()
    gsap.killTweensOf([...fromItems, ...toItems], 'opacity')

    sectionTlRef.current = gsap.timeline({
      onComplete: () => {
        isAnimatingRef.current = false
      }
    })
      // 1. Fade the current section out
      .to(fromItems, { opacity: 0, duration: 0.3, ease: 'power2.in' })
      // 2. Fully hide every section except the target
      .set(others, { autoAlpha: 0, zIndex: 20 })
      .call(() => setShowQR(false))
      // 3. Show the target section and fade its content in
      .set(toItems, { opacity: 0 })
      .set(toEl, { autoAlpha: 1, zIndex: 30 })
      .to(toItems, { opacity: 1, duration: 0.45, stagger: 0.08, ease: 'power2.out' })
  }, [])

  // Kill animations on unmount
  useEffect(() => () => {
    sectionTlRef.current?.kill()
  }, [])

  // Full-page scroll handling (registered once, reads current section from refs)
  useEffect(() => {
    if (typeof window === 'undefined' || isLoading) return

    // One wheel gesture (including trackpad inertia) = move one section only.
    // A pause > 150ms between wheel events marks the start of a new gesture.
    let lastWheelAt = 0
    let gestureUsed = false

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()

      const now = Date.now()
      if (now - lastWheelAt > 150) gestureUsed = false
      lastWheelAt = now

      if (gestureUsed || isAnimatingRef.current || Math.abs(e.deltaY) < 2) return
      gestureUsed = true

      changeSection(currentSectionRef.current + (e.deltaY > 0 ? 1 : -1))
    }

    // Touch handling for mobile
    let touchStartY = 0

    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.changedTouches[0].screenY
    }

    const handleTouchEnd = (e: TouchEvent) => {
      if (isAnimatingRef.current) return

      const swipeDistance = touchStartY - e.changedTouches[0].screenY
      if (Math.abs(swipeDistance) > 50) {
        changeSection(currentSectionRef.current + (swipeDistance > 0 ? 1 : -1))
      }
    }

    const preventScroll = (e: Event) => {
      e.preventDefault()
    }

    window.addEventListener('wheel', handleWheel, { passive: false })
    window.addEventListener('touchstart', handleTouchStart, { passive: false })
    window.addEventListener('touchend', handleTouchEnd, { passive: false })
    window.addEventListener('scroll', preventScroll, { passive: false })
    window.addEventListener('touchmove', preventScroll, { passive: false })

    return () => {
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchend', handleTouchEnd)
      window.removeEventListener('scroll', preventScroll)
      window.removeEventListener('touchmove', preventScroll)
    }
  }, [isLoading, changeSection])

  const handleSection2Click = useCallback(() => {
    setShowQR((visible) => !visible)
  }, [])

  const handleSection3Click = useCallback(() => {
    window.open(sideData.mapUrl, '_blank')
  }, [sideData.mapUrl])

  const handleGoHome = () => {
    // Land on the photos section of the home page
    useNavigationStore.getState().setTargetSection('experience')
    router.push(homePath(basePath))
  }

  useEffect(() => {
    router.prefetch(homePath(basePath))
  }, [router, basePath])

  return (
    <>
      <style jsx global>{`
        @font-face {
          font-family: 'TitleFont';
          src: url('${fonts.display}');
          font-style: normal;
        }

        @font-face {
          font-family: 'NameFont';
          src: url('${fonts.script}');
          font-weight: normal;
          font-style: normal;
        }

        @font-face {
          font-family: 'BodyFont';
          src: url('${fonts.display}');
          font-weight: normal;
          font-style: normal;
        }

        .title-font {
          font-family: 'TitleFont', serif;
        }

        .name-font {
          font-family: 'NameFont', sans-serif;
        }

        .body-font {
          font-family: 'BodyFont', sans-serif;
        }

        /* Images set per wedding through --img-mobile / --img-desktop */
        .responsive-bg {
          background-image: var(--img-mobile);
        }
        @media (min-width: 768px) {
          .responsive-bg {
            background-image: var(--img-desktop);
          }
        }

        @keyframes fade-in {
          from { opacity: 0; transform: scale(0.8); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in {
          animation: fade-in 0.4s ease-out;
        }

        html, body {
          overflow: hidden !important;
          height: 100vh !important;
          touch-action: none;
        }

        @keyframes slowRotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }

        @keyframes glowPulse {
          0%, 100% { filter: drop-shadow(0 0 10px rgba(244, 228, 188, 0.6)); }
          50% { filter: drop-shadow(0 0 20px rgba(244, 228, 188, 0.8)); }
        }

        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }

        .loading-shimmer::after {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
          animation: shimmer 2s infinite;
        }

        @keyframes gentlePulse {
          0%, 100% {
            transform: scale(1);
            opacity: 0.8;
          }
          50% {
            transform: scale(1.1);
            opacity: 1;
          }
        }
        /* ---------- Section layout (fits any screen) ----------
           Each section is a grid: [side texts] + [arch & photo].
           - The photo takes its height from --stage-h (always leaving room for the title and texts),
             its width follows the image ratio, so it never overflows or covers text.
           - Narrow / portrait screens: texts sit above the photo.
           - Wide landscape screens: texts sit beside the photo and wrap into the space left over. */
        .stage-wrap {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding-bottom: 1rem;
        }
        @media (min-width: 640px) { .stage-wrap { padding-bottom: 2rem; } }
        @media (min-width: 768px) { .stage-wrap { padding-bottom: 0; } }

        .stage {
          --stage-h: max(180px, min(66vh, calc(100svh - 240px - var(--extra))));
          --photo-max-w: 115vw;
          --extra: 0px;
          display: grid;
          width: min(96vw, 1500px);
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          grid-template-areas: 'left right' 'head head' 'photo photo';
          justify-items: center;
          align-items: end;
        }
        @media (min-width: 640px) {
          .stage { --stage-h: max(200px, min(60vh, calc(100svh - 400px - var(--extra)))); }
        }
        @media (min-width: 900px) and (min-aspect-ratio: 5/4) {
          .stage {
            --stage-h: max(220px, min(70vh, calc(100svh - 300px - var(--extra))));
            --photo-max-w: 48vw;
            grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
            grid-template-areas: 'head head head' 'left photo right';
          }
        }
        @media (min-width: 1280px) and (min-aspect-ratio: 5/4) {
          .stage { --stage-h: max(240px, min(70vh, calc(100svh - 230px - var(--extra)))); }
        }
        @media (min-width: 1536px) and (min-aspect-ratio: 5/4) {
          .stage { --stage-h: max(260px, min(70vh, calc(100svh - 400px - var(--extra)))); }
        }

        .stage-head { grid-area: head; text-align: center; margin-bottom: 0.75rem; max-width: 100%; padding: 0 0.5rem; }
        .stage-left, .stage-right { margin-bottom: 0.75rem; padding: 0 0.5rem; max-width: 100%; }
        .stage-left { grid-area: left; justify-self: start; text-align: left; }
        .stage-right { grid-area: right; justify-self: end; text-align: right; }
        @media (min-width: 900px) and (min-aspect-ratio: 5/4) {
          .stage-left, .stage-right {
            align-self: start;
            margin: calc(var(--stage-h) * 0.2) 0 0;
            padding: 0 clamp(0.5rem, 2vw, 2.5rem);
          }
        }

        .stage-photo {
          grid-area: photo;
          position: relative;
          display: flex;
          justify-content: center;
          align-items: flex-end;
          width: 100%;
          min-width: 0;
        }
        @media (min-width: 900px) and (min-aspect-ratio: 5/4) { .stage-photo { width: auto; } }

        .photo-box { position: relative; flex: none; display: flex; align-items: flex-end; }
        .photo-box picture { position: relative; z-index: 40; display: block; line-height: 0; pointer-events: none; }
        .photo-box picture img {
          display: block;
          width: auto;
          height: auto;
          max-height: var(--stage-h);
          max-width: var(--photo-max-w);
          user-select: none;
        }

        /* Arch behind the couple: same height as the photo, width ~0.4 x height (fits every photo) */
        .arch-slot {
          position: absolute;
          inset: 0;
          display: flex;
          justify-content: center;
          align-items: flex-end;
          pointer-events: none;
        }
        .arch {
          position: relative;
          flex: none;
          height: 100%;
          aspect-ratio: 2 / 5;
          border-radius: 9999px 9999px 0 0;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          display: flex;
          flex-direction: column;
          align-items: center;
          padding-top: clamp(14px, calc(var(--stage-h) * 0.05), 40px);
        }
        .arch-logo {
          position: relative;
          width: clamp(40px, calc(var(--stage-h) * 0.1), 64px);
          aspect-ratio: 1;
          margin-top: clamp(6px, calc(var(--stage-h) * 0.02), 20px);
        }
        .arch-icon { display: flex; align-items: center; justify-content: center; }

        /* Section 3: the arch rises above the photo so the map button sits above the couple's heads */
        .stage-tall { --extra: 110px; }
        .stage-tall .stage-photo { padding-top: var(--extra); }
        .arch-tall { border-radius: 0; }
        .arch-tall::before {
          content: "";
          position: absolute;
          left: 0;
          right: 0;
          bottom: calc(100% - 2px); /* overlap the body so no hairline shows while the arch moves */
          height: calc(var(--extra) + 2px);
          background-color: inherit;
          background-image: none;
          border-radius: 9999px 9999px 0 0;
        }
        .arch-tall .arch-icon { margin-top: calc(var(--extra) * -1); }
        .arch-tall .arch-logo { margin-top: calc(var(--extra) * -1 + clamp(6px, calc(var(--stage-h) * 0.02), 20px)); }
        .hit-slot { z-index: 45; }
        .arch-hit { height: calc(100% + var(--extra)); aspect-ratio: 9 / 20; pointer-events: auto; cursor: pointer; }
        /* QR popup: centered in the part of the screen above the white bottom fade, so it is never washed out */
        .qr-slot { position: fixed; inset: 0 0 230px 0; z-index: 60; align-items: center; }

        /* Text sizes: scale with the screen */
        .t-name { font-size: clamp(1.75rem, 9vw, 2.7rem); line-height: 1.15; }
        .t-label { font-size: clamp(0.95rem, 4.2vw, 1.5rem); line-height: 1.2; }
        .t-time { font-size: clamp(0.75rem, 3.2vw, 1rem); margin-top: 0.2rem; }
        .t-addr { font-size: clamp(0.8rem, 3.4vw, 1.25rem); line-height: 1.3; text-wrap: balance; }
        .t-msg { font-size: clamp(1rem, 5vw, 1.6rem); line-height: 1.3; }
        .t-thanks { font-size: 1.1em; }
        @media (min-width: 900px) and (min-aspect-ratio: 5/4) {
          .t-name { font-size: clamp(1.75rem, 3.4vw, 3.75rem); }
          .t-label { font-size: clamp(1.1rem, 2vw, 2.1rem); }
          .t-time { font-size: clamp(0.85rem, 1.2vw, 1.15rem); }
          .t-addr { font-size: clamp(1rem, 1.7vw, 1.9rem); }
          .t-msg { font-size: clamp(1.1rem, 1.8vw, 1.8rem); }
        }
        /* Large screens: wider, rounder arch (the top becomes a bigger half-circle) */
        @media (min-width: 1280px) and (min-aspect-ratio: 5/4) {
          .stage-tall { --extra: clamp(120px, 15vh, 200px); }
          .arch { aspect-ratio: 9 / 20; }
        }

        /* ---------- Phone (< 640px): the original compact layout ----------
           Fixed-size arch (full height) + photo, texts floating above. */
        @media (max-width: 639px) {
          .stage { display: block; position: relative; height: 68vh; --stage-h: 68vh; --extra: 0px; }
          .stage-1 { width: 85%; }
          .stage-2 { width: 95%; }
          .stage-3 { width: 90%; }

          .stage-photo { position: absolute; inset: 0; width: 100%; padding-top: 0; }
          .photo-box { width: 100%; height: 100%; justify-content: center; }
          .photo-box picture img { max-width: 470px; max-height: 68vh; }
          .stage-2 .photo-box picture img { max-width: 380px; }
          .stage-3 .photo-box picture img { max-width: 320px; }

          .arch { width: 9rem; aspect-ratio: auto; height: 100%; border-radius: 120px 120px 0 0; padding-top: 1rem; }
          .arch-tall::before { display: none; }
          .arch-tall .arch-icon { margin-top: 0; }
          .arch-tall .arch-logo { margin-top: 1.25rem; }
          .arch-logo { width: 3.5rem; margin-top: 1.25rem; }
          .arch-hit { width: 11rem; aspect-ratio: auto; height: 100%; }

          .stage-left, .stage-right, .stage-head {
            position: absolute;
            margin: 0;
            padding: 0;
            max-width: none;
            white-space: nowrap;
          }
          .stage-left { left: 0.5rem; }
          .stage-right { right: 0.5rem; }
          .stage-1 .stage-left, .stage-1 .stage-right { top: -50px; translate: 0 -50%; }
          .stage-3 .stage-left, .stage-3 .stage-right { top: -90px; translate: 0 -50%; }
          .stage-head { left: 50%; translate: -50% 0; }
          .stage-2 .stage-head { top: -80px; translate: -50% -50%; }
          .stage-3 .stage-head { top: -40px; }

          .t-name { font-size: 43px; line-height: 1.5; }
          .t-label { font-size: 17px; line-height: 1.5; }
          .t-time { font-size: 16px; line-height: 1.5; margin-top: 0; }
          .t-addr { font-size: 14px; line-height: 1.5; text-wrap: nowrap; }
          .t-msg { font-size: 22px; line-height: 1.5; }
          .t-thanks { font-size: 25px; line-height: 1.5; }
        }
      `}</style>

      {/* Enhanced Loading Screen */}
      {isLoading && (
        <div
          ref={loadingRef}
          className="fixed inset-0 bg-black flex flex-col items-center justify-center z-[700]"
        >
          {/* Progress Bar Container */}
          <div className="w-64 sm:w-80 md:w-96 lg:w-[500px] mb-6">
            <div className="relative h-1 bg-white/20 rounded-full overflow-hidden">
              <div
                ref={progressBarRef}
                className="absolute left-0 top-0 h-full bg-gradient-to-r from-white via-white/90 to-white rounded-full loading-shimmer"
                style={{ width: '0%' }}
              ></div>
            </div>

            {/* Progress Percentage */}
            <div className="text-center mt-2">
              <span className="text-white/60 text-xs body-font">
                {Math.round(loadingProgress)}%
              </span>
            </div>
          </div>
        </div>
      )}

      <div
        ref={containerRef}
        className="relative w-full h-screen overflow-hidden bg-black"
        style={{ touchAction: 'none' }}
      >
        {/* Background with parallax. Grayscale + blur are baked into the image (no CSS filter to recompute every frame) */}
        <div
          ref={backgroundRef}
          className="absolute inset-0 w-[110%] h-[110%] -top-[5%] -left-[5%] bg-cover bg-left responsive-bg"
          style={{ ...responsiveBg(inv.background), willChange: 'transform' }}
        />

        {/* Dark overlay */}
        <div className="absolute inset-0 bg-black bg-opacity-30 z-10" />

        {/* Bottom gradient overlay */}
        <div className="absolute bottom-0 left-0 right-0 h-[200px] md:h-[250px] 2xl:h-[350px] bg-gradient-to-t from-white via-white/90 to-transparent z-[400]" />

        {/* Home Icon - Top Left */}
        <div className="fixed top-4 sm:top-6 md:top-8 left-4 sm:left-6 md:left-8 z-50">
          <button
            onClick={handleGoHome}
            className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full transition-all duration-300 hover:scale-110"
            title="Quay lại trang chủ"
          >
            <Home className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-white drop-shadow-lg" />
          </button>
        </div>

        {/* Title - Responsive */}
        <div
          ref={titleRef}
          className="absolute top-[15px] sm:top-16 md:top-24 lg:top-12 xl:top-8 2xl:top-[110px] left-1/2 transform -translate-x-1/2 z-10 parallax-element hidden sm:block"
        >
          <h1 className="text-[30px] sm:text-4xl md:text-6xl lg:text-8xl xl:text-[60px] 2xl:text-[130px] text-white text-center drop-shadow-2xl title-font whitespace-nowrap ">
            {inv.title}
          </h1>
        </div>

        {/* Section 1 - Names + logo */}
        <div ref={section1Ref} className="stage-wrap" style={{ zIndex: 30 }}>
          <div className="stage stage-tall stage-1">
            <div className="stage-left text-white parallax-element fade-element">
              <p className="t-name drop-shadow-lg name-font">{groom.shortName}</p>
            </div>
            <div className="stage-right text-white parallax-element fade-element">
              <p className="t-name drop-shadow-lg name-font">{bride.shortName}</p>
            </div>

            <div className="stage-photo">
              <div className="photo-box">
                <div className="arch-slot">
                  <div className="arch arch-tall parallax-element fade-element" style={{ backgroundColor: colors.card }}>
                    <div className="arch-logo">
                      <Image
                        src={inv.logo}
                        alt="Wedding Logo"
                        fill
                        className="object-contain"
                        sizes="80px"
                      />
                    </div>
                  </div>
                </div>
                <StagePhoto photo={inv.photos[0]} />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2 - Gift (QR) */}
        <div ref={section2Ref} className="stage-wrap" style={{ zIndex: 20 }}>
          <div className="stage stage-tall stage-2">
            <div className="stage-head text-white parallax-element fade-element">
              <p className="t-msg drop-shadow-lg body-font">
                {inv.giftMessage.map((line, i) => (
                  <React.Fragment key={i}>{line}<br /></React.Fragment>
                ))}
                <span className="name-font t-thanks">{inv.thankYou}</span>
              </p>
            </div>

            <div className="stage-photo">
              <div className="photo-box">
                <div className="arch-slot">
                  <div className="arch arch-tall parallax-element fade-element" style={{ backgroundColor: colors.giftCard }}>
                    <div className="arch-icon">
                      <GiftFlower outer={colors.flowerOuter} inner={colors.flowerInner} />
                    </div>
                  </div>
                </div>

                <StagePhoto photo={inv.photos[1]} />

                {showQR && (
                  <div className="arch-slot qr-slot">
                    <div className="qr-pop animate-fade-in">
                      {/* QR Container */}
                      <div className="relative bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-gray-100">
                        {/* Header Text */}
                        <div className="text-center">
                          <p className="text-[28px] text-gray-600 name-font">
                            {sideData.gift.accountName}
                          </p>
                        </div>

                        {/* QR Code */}
                        <div className="w-[160px] h-[160px] sm:w-48 sm:h-48 bg-gray-50 rounded-xl overflow-hidden shadow-inner">
                          <Image
                            src={sideData.gift.qrImage}
                            alt={`QR mừng cưới ${sideData.gift.accountName}`}
                            width={192}
                            height={192}
                            className="w-full h-full object-contain p-2"
                          />
                        </div>

                        {/* Decorative Flower at Bottom Right */}
                        <div className="absolute -bottom-2 -right-2 w-12 h-12 pointer-events-none">
                          <DecorativeFlower />
                        </div>

                        {/* Subtle decoration dots */}
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full h-full pointer-events-none">
                          <div className="absolute top-2 left-2 w-2 h-2 bg-[#a8d5a8] rounded-full opacity-30"></div>
                          <div className="absolute top-4 right-3 w-1 h-1 bg-[#7fc97f] rounded-full opacity-40"></div>
                          <div className="absolute bottom-3 left-4 w-1.5 h-1.5 bg-[#90ee90] rounded-full opacity-20"></div>
                          <div className="absolute bottom-8 right-8 w-1 h-1 bg-[#a8d5a8] rounded-full opacity-15"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Click Area */}
                <div className="arch-slot hit-slot">
                  <div className="arch-hit" onClick={handleSection2Click} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3 - Time + address + map */}
        <div ref={section3Ref} className="stage-wrap" style={{ zIndex: 20 }}>
          <div className="stage stage-tall stage-3">
            <div className="stage-left text-white parallax-element fade-element">
              <p className="t-label drop-shadow-lg body-font">{sideData.events[0].label}</p>
              <p className="t-time opacity-90 drop-shadow-lg body-font">{sideData.events[0].time}</p>
            </div>

            <div className="stage-right text-white parallax-element fade-element">
              <p className="t-label drop-shadow-lg body-font">{sideData.events[1].label}</p>
              <p className="t-time opacity-90 drop-shadow-lg body-font">{sideData.events[1].time}</p>
            </div>

            <div className="stage-head text-white parallax-element fade-element">
              <p className="t-addr drop-shadow-lg body-font">{sideData.address}</p>
            </div>

            <div className="stage-photo">
              <div className="photo-box">
                <div className="arch-slot">
                  <div
                    className="arch arch-tall parallax-element fade-element"
                    style={{
                      backgroundColor: colors.card,
                      backgroundImage: `linear-gradient(to bottom, ${colors.card}, color-mix(in srgb, ${colors.card} 98%, #000))`
                    }}
                  >
                    {/* Simple animated icon */}
                    <div className="arch-icon relative">
                      <div className="p-3 sm:p-4 rounded-full shadow-lg" style={{ backgroundColor: colors.accent }}>
                        <MapPinHouse className="w-6 h-6 sm:w-7 sm:h-7 text-white animate-pulse" />
                      </div>

                      {/* Subtle pulse ring */}
                      <div className="absolute inset-0 -m-1 border-2 rounded-full animate-ping opacity-15" style={{ borderColor: colors.accent }}></div>
                    </div>
                  </div>
                </div>

                <StagePhoto photo={inv.photos[2]} />

                {/* Click Area */}
                <div className="arch-slot hit-slot">
                  <div className="arch-hit" onClick={handleSection3Click} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section Indicators - Responsive */}
        <div className="fixed right-4 sm:right-6 md:right-8 top-1/2 transform -translate-y-1/2 z-50 flex flex-col space-y-2 sm:space-y-3 md:space-y-4">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className={`w-2 h-2 sm:w-3 h-3 rounded-full transition-all duration-300 cursor-pointer ${currentSection === index ? 'bg-white scale-125 shadow-lg' : 'bg-white/50'
                }`}
              onClick={() => changeSection(index)}
            />
          ))}
        </div>

        {/* Scroll indicator - Responsive */}
        <div className="absolute bottom-4 sm:bottom-6 md:bottom-8 left-1/2 transform -translate-x-1/2 text-[#272727] text-center z-[500]">
          <div className="animate-bounce">
            <div className="w-4 h-5 sm:w-5 h-8 md:w-6 h-10 border-[1px] border-[#272727] rounded-full mx-auto mb-1 sm:mb-2">
              <div className="w-[1px] h-2 sm:w-1 h-2 bg-[#272727] rounded-full mx-auto mt-1 sm:mt-2 animate-pulse"></div>
            </div>
            <p className="text-[16px] sm:text-sm body-font tracking-wide">
              {inv.scrollHint}
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
