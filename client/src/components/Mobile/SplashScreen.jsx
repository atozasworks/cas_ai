import React, { useState, useCallback, useRef } from 'react';
import { FiHeart, FiArrowLeft, FiArrowRight } from 'react-icons/fi';
import AccentTitle from '../Common/AccentTitle';
import { useTheme } from '../../hooks/useTheme';
import carsImage from './asset/splash-cars.webp';
import carsImageLight from './asset/splash-cars-light.webp';
import driveSmartImage from './asset/splash-drive.svg';
import './SplashScreen.css';

const SLIDES = [
  {
    id: 'app',
    image: carsImage,
    imageLight: carsImageLight, // the same two cars in daylight, for the light theme
    title: 'Collision Avoidance System',
    stacked: true,
    subtitle: '',
    text: 'AI-enhanced real-time safety. Track your vehicle, get risk alerts, and drive with confidence.',
  },
  {
    id: 'driving',
    image: driveSmartImage,
    title: 'Drive Smart',
    subtitle: 'Driving Safety',
    text: 'Every trip matters. Stay alert, follow speed limits, and keep a safe distance. Your safety is in your hands.',
  },
  {
    id: 'safety',
    icon: FiHeart,
    title: 'Safety First',
    subtitle: 'Motivational',
    text: 'One safe decision today can save a life tomorrow. Be the driver you want others to be.',
  },
];

const SWIPE_THRESHOLD = 50;

export default function SplashScreen({ onFinish }) {
  const { theme } = useTheme();
  const [current, setCurrent] = useState(0);
  const touchStart = useRef({ x: 0 });

  const total = SLIDES.length;
  const isLast = current === total - 1;

  const handleTouchStart = (e) => {
    touchStart.current = { x: e.touches[0].clientX };
  };
  const handleTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    if (Math.abs(dx) < SWIPE_THRESHOLD) return;
    if (dx < 0) goNext();
    else if (current > 0) goPrev();
  };

  const goNext = useCallback(() => {
    if (isLast) {
      onFinish?.();
      return;
    }
    setCurrent((c) => Math.min(c + 1, total - 1));
  }, [isLast, total, onFinish]);

  const goPrev = useCallback(() => {
    setCurrent((c) => Math.max(c - 1, 0));
  }, []);

  const handleSkip = useCallback(() => {
    onFinish?.();
  }, [onFinish]);

  const goToSlide = (index) => setCurrent(index);

  const dots = (
    <div className="splash-dots" role="tablist" aria-label="Slides">
      {SLIDES.map((_, index) => (
        <button
          key={index}
          type="button"
          role="tab"
          aria-selected={index === current}
          aria-label={`Slide ${index + 1}`}
          className={`splash-dot ${index === current ? 'splash-dot-active' : ''}`}
          onClick={() => goToSlide(index)}
        />
      ))}
    </div>
  );

  return (
    <div
      className="splash-screen"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <span className="splash-waves" aria-hidden="true" />

      <button
        type="button"
        className="splash-skip"
        onClick={handleSkip}
        aria-label="Skip to login"
      >
        Skip
      </button>

      <div className="splash-slider" role="region" aria-label="Splash slides">
        <div
          className="splash-track"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {SLIDES.map((slide, index) => {
            const Icon = slide.icon;
            return (
              <div
                key={slide.id}
                className="splash-slide"
                aria-hidden={index !== current}
              >
                <div className="splash-slide-inner">
                  <div className={`splash-hero splash-hero--${slide.id}`}>
                    {slide.image ? (
                      <img
                        src={theme === 'light' && slide.imageLight ? slide.imageLight : slide.image}
                        alt=""
                        className="splash-hero-image"
                      />
                    ) : (
                      <Icon className="splash-hero-icon" />
                    )}
                  </div>
                  <AccentTitle as="h2" className="splash-title" text={slide.title} stacked={slide.stacked} />
                  {slide.subtitle ? <p className="splash-subtitle">{slide.subtitle}</p> : null}
                  <p className="splash-text">{slide.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* On the last slide the dots move up and "Get Started" takes their place; the back arrow floats. */}
      <div className="splash-footer">
        <div className="splash-nav">
          {isLast ? dots : (
            <>
              <button
                type="button"
                className="splash-arrow splash-arrow-left"
                onClick={goPrev}
                aria-label="Previous"
                disabled={current === 0}
              >
                <FiArrowLeft />
              </button>
              <button
                type="button"
                className="splash-arrow splash-arrow-right"
                onClick={goNext}
                aria-label="Next"
              >
                <FiArrowRight />
              </button>
            </>
          )}
        </div>

        {isLast ? (
          <button
            type="button"
            className="splash-btn-getstarted"
            onClick={goNext}
          >
            Get Started <FiArrowRight />
          </button>
        ) : dots}
      </div>

      {isLast && (
        <button
          type="button"
          className="splash-arrow splash-arrow-left splash-arrow-float"
          onClick={goPrev}
          aria-label="Previous"
        >
          <FiArrowLeft />
        </button>
      )}
    </div>
  );
}
