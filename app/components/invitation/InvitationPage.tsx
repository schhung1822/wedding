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
        <div
          ref={section1Ref}
          className="absolute inset-0 flex items-end justify-center pb-4 sm:pb-8 md:pb-0"
          style={{ zIndex: 30 }}
        >
          <div className="relative w-full max-w-[85%] sm:max-w-[80%] md:max-w-[70%] lg:max-w-[55%] 2xl:max-w-[40%] h-[68vh] sm:h-[60vh] md:h-[70vh] flex items-center justify-center">
            {/* Left Text - Groom */}
            <div className="absolute left-2 sm:left-4 md:left-8 lg:left-16 top-[-50px] sm:top-1/3 transform -translate-y-1/2 text-white parallax-element fade-element">
              <p className="text-[43px] sm:text-2xl md:text-3xl lg:text-4xl xl:text-6xl 2xl:text-5xl mb-1 sm:mb-2 drop-shadow-lg name-font">{groom.shortName}</p>
            </div>

            {/* Right Text - Bride */}
            <div className="absolute right-2 sm:right-4 md:right-8 lg:right-16 top-[-50px] sm:top-1/3 transform -translate-y-1/2 text-white parallax-element fade-element">
              <p className="text-[43px] sm:text-2xl md:text-3xl lg:text-4xl xl:text-6xl 2xl:text-5xl mb-1 sm:mb-2 drop-shadow-lg name-font">{bride.shortName}</p>
            </div>

            {/* Rectangle - Responsive size */}
            <div
              className="relative w-36 sm:w-64 md:w-80 lg:w-56 xl:w-44 2xl:w-56 h-full rounded-t-[120px] sm:rounded-t-[120px] md:rounded-t-[160px] lg:rounded-t-[180px] shadow-2xl flex flex-col items-center pt-4 sm:pt-6 md:pt-8 fade-element"
              style={{ backgroundColor: colors.card }}
            >
              {/* Logo */}
              <div className="mt-5 sm:mt-10 md:mt-12 lg:mt-4 w-14 sm:w-20 md:w-24 lg:w-16 h-14 sm:h-20 md:h-24 lg:h-16 relative">
                <Image
                  src={inv.logo}
                  alt="Wedding Logo"
                  fill
                  className="object-contain"
                  sizes="(max-width: 640px) 64px, (max-width: 768px) 80px, (max-width: 1024px) 60px, 60px"
                />
              </div>
            </div>

            {/* Overlay Image */}
            <div
              className="absolute top-0 left-1/2 transform -translate-x-1/2 w-[470px] sm:w-[400px] md:w-[500px] lg:w-[670px] xl:w-[560px] 2xl:w-[950px] h-full fade-element pointer-events-none bg-contain bg-no-repeat bg-bottom responsive-bg"
              style={{ ...responsiveBg(inv.photos[0]), zIndex: 40 }}
            />
          </div>
        </div>

        {/* Section 2 - Gift (QR) */}
        <div
          ref={section2Ref}
          className="absolute inset-0 flex items-end justify-center pb-4 sm:pb-8 md:pb-0"
          style={{ zIndex: 20 }}
        >
          <div className="relative w-full max-w-[95%] sm:max-w-[80%] md:max-w-[70%] lg:max-w-[65%] h-[68vh] sm:h-[60vh] md:h-[70vh] flex items-center justify-center">
            {/* Centered Text */}
            <div className="absolute left-1/2 top-[-80px] xl:top-[-60px] 2xl:top-[-80px] transform -translate-x-1/2 -translate-y-1/2 text-white parallax-element fade-element">
              <p className="text-[22px] sm:text-2xl md:text-3xl lg:text-4xl xl:text-[22px] 2xl:text-[26px] drop-shadow-lg body-font text-center whitespace-nowrap">
                {inv.giftMessage.map((line, i) => (
                  <React.Fragment key={i}>{line}<br /></React.Fragment>
                ))}
                <span className='name-font mt-2 text-[25px]'>{inv.thankYou}</span>
              </p>
            </div>

            {/* Rectangle */}
            <div
              className="relative w-36 sm:w-64 md:w-80 lg:w-56 xl:w-44 2xl:w-56 h-full rounded-t-[120px] sm:rounded-t-[120px] md:rounded-t-[160px] lg:rounded-t-[180px] shadow-2xl flex flex-col items-center pt-4 sm:pt-6 md:pt-8 parallax-element fade-element"
              style={{ backgroundColor: colors.giftCard }}
            >
              {/* Animated Flower */}
              <div className="mt-1 sm:mt-6 md:mt-4 xl:mt-0 flex items-center justify-center">
                <GiftFlower outer={colors.flowerOuter} inner={colors.flowerInner} />
              </div>

              {showQR && (
                <div className="absolute -top-40 sm:-top-52 flex items-center rounded-t-[120px] justify-center animate-fade-in" style={{ zIndex: 60 }}>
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
              )}
            </div>

            {/* Overlay Image */}
            <div
              className="absolute top-0 left-1/2 transform -translate-x-1/2 w-[380px] sm:w-[400px] md:w-[500px] lg:w-[540px] xl:w-[450px] 2xl:w-[800px] h-full fade-element pointer-events-none bg-contain bg-no-repeat bg-bottom responsive-bg"
              style={{ ...responsiveBg(inv.photos[1]), zIndex: 40 }}
            />

            {/* Click Area */}
            <div
              className="absolute top-0 left-1/2 transform -translate-x-1/2 w-44 sm:w-60 md:w-76 lg:w-80 h-full cursor-pointer transition-transform duration-500 hover:scale-105 fade-element"
              onClick={handleSection2Click}
              style={{ zIndex: 45 }}
            />
          </div>
        </div>

        {/* Section 3 - Time + address + map */}
        <div
          ref={section3Ref}
          className="absolute inset-0 flex items-end justify-center pb-4 sm:pb-8 md:pb-0"
          style={{ zIndex: 20 }}
        >
          <div className="relative w-full max-w-[90%] sm:max-w-[80%] md:max-w-[70%] lg:max-w-[80%] 2xl:max-w-[55%] h-[68vh] sm:h-[60vh] md:h-[70vh] flex items-center justify-center">
            {/* Left Text */}
            <div className="absolute left-2 sm:left-4 md:left-8 lg:left-16 top-[-90px] sm:top-1/3 transform -translate-y-1/2 text-white parallax-element fade-element">
              <p className="text-[17px] sm:text-2xl md:text-3xl lg:text-4xl xl:text-3xl sm:mb-2 xl:ml-40 drop-shadow-lg body-font">{sideData.events[0].label}</p>
              <p className="text-base sm:text-sm md:text-base opacity-90 drop-shadow-lg xl:ml-40 body-font">{sideData.events[0].time}</p>
            </div>

            {/* Right Text */}
            <div className="absolute right-2 sm:right-4 md:right-8 lg:right-32 top-[-90px] sm:top-1/3 transform -translate-y-1/2 text-white parallax-element fade-element">
              <p className="text-[17px] sm:text-2xl md:text-3xl lg:text-4xl xl:text-3xl sm:mb-2 drop-shadow-lg body-font">{sideData.events[1].label}</p>
              <p className="text-base sm:text-sm md:text-base opacity-90 drop-shadow-lg body-font">{sideData.events[1].time}</p>
            </div>

            {/* Middle Text - Address */}
            <div className="absolute left-1/2 transform -translate-x-1/2 top-[-40px] sm:top-[-100px] text-white parallax-element fade-element text-center">
              <p className="text-[14px] sm:text-2xl md:text-3xl lg:text-4xl xl:text-3xl sm:mb-2 drop-shadow-lg body-font whitespace-nowrap">
                {sideData.address}
              </p>
            </div>

            {/* Rectangle */}
            <div
              className="relative w-36 sm:w-64 md:w-80 lg:w-56 xl:w-44 2xl:w-56 h-full rounded-t-[120px] sm:rounded-t-[120px] md:rounded-t-[160px] lg:rounded-t-[180px] shadow-2xl flex flex-col items-center parallax-element fade-element overflow-hidden group cursor-pointer transition-[transform,box-shadow] duration-500 hover:shadow-3xl hover:scale-105"
              style={{
                backgroundColor: colors.card,
                backgroundImage: `linear-gradient(to bottom, ${colors.card}, color-mix(in srgb, ${colors.card} 98%, #000))`
              }}
            >
              {/* Simple animated icon */}
              <div className="relative pt-4">
                <div
                  className="p-3 sm:p-5 md:p-4 rounded-full shadow-lg transform transition-all duration-500 group-hover:scale-110"
                  style={{ backgroundColor: colors.accent }}
                >
                  <MapPinHouse className="w-6 h-6 sm:w-10 sm:h-10 md:w-8 md:h-8 text-white animate-pulse" />
                </div>

                {/* Subtle pulse ring */}
                <div className="absolute inset-0 -m-1 border-2 rounded-full animate-ping opacity-15" style={{ borderColor: colors.accent }}></div>
              </div>

              {/* Hover overlay */}
              <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-t-[inherit]"
                style={{ background: `linear-gradient(to top, ${withAlpha(colors.accent, 0.05)}, transparent)` }}
              ></div>
            </div>

            {/* Overlay Image */}
            <div
              className="absolute top-0 left-1/2 transform -translate-x-1/2 w-[320px] sm:w-[400px] md:w-[500px] lg:w-[420px] xl:w-[360px] 2xl:w-[650px] h-full fade-element pointer-events-none bg-contain bg-no-repeat bg-bottom responsive-bg"
              style={{ ...responsiveBg(inv.photos[2]), zIndex: 40 }}
            />

            {/* Click Area */}
            <div
              className="absolute top-0 left-1/2 transform -translate-x-1/2 w-44 sm:w-60 md:w-76 lg:w-80 h-full cursor-pointer transition-transform duration-500 hover:scale-105 fade-element"
              onClick={handleSection3Click}
              style={{ zIndex: 45 }}
            />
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
