import '@testing-library/jest-dom/vitest'

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = ''
  window.scrollTo = vi.fn()
  window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
  // jsdom has no layout, so nothing is ever scrolled into view.
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
  HTMLCanvasElement.prototype.getContext = () => null
  Element.prototype.setPointerCapture = () => {} // a synthetic event has no pointer to capture
})
