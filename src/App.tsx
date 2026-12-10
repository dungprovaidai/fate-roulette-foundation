import { lazy, Suspense, useEffect, useState } from 'react';

const CharacterStudio = lazy(() => import('./studio/CharacterStudio'));
const ProductionStudio = lazy(() => import('./ProductionStudio'));

export default function App() {
  const [production, setProduction] = useState(location.hash === '#production');
  useEffect(() => {
    const change = () => setProduction(location.hash === '#production');
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  return <div className="min-h-screen bg-[#0b0811] text-zinc-200">
    <header className="flex flex-wrap items-center gap-5 border-b border-white/10 bg-[#100d16] px-6 py-4">
      <a href="#characters" className="mr-auto font-serif text-xl font-bold tracking-wide text-amber-100">FATE ROULETTE</a>
      <nav aria-label="Điều hướng chính" className="flex gap-4 text-sm">
        <a href="#characters" aria-current={!production ? 'page' : undefined} className={!production ? 'text-amber-200' : 'text-zinc-400'}>Nhân vật</a>
        <a href="#production" aria-current={production ? 'page' : undefined} className={production ? 'text-amber-200' : 'text-zinc-400'}>Vòng quay & sản xuất</a>
      </nav>
    </header>
    <Suspense fallback={<p className="p-8 text-zinc-400" role="status">Đang tải studio…</p>}>
      {production ? <ProductionStudio /> : <CharacterStudio />}
    </Suspense>
  </div>;
}
