// The one place the API address is read (the tests set it in vite.config.js).
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8000/aniexplorer' : '')
