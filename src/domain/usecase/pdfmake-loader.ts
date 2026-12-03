/**
 * Lazy-loads pdfmake via native dynamic import so ESM-only transitive
 * dependencies (such as fontkit) do not crash CommonJS startup on Vercel.
 */
export async function loadPdfMake() {
  const mod = await (new Function('return import("pdfmake")')() as Promise<{
    default: typeof import("pdfmake")
  }>)
  return mod.default
}
