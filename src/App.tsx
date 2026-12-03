import { lazy, Suspense, useEffect, useState } from 'react';
import Pay from './pages/Pay';

const Owner = lazy(() => import('./pages/Owner'));

function route(): 'pay' | 'owner' {
  return window.location.hash.startsWith('#/owner') ? 'owner' : 'pay';
}

export default function App() {
  const [r, setR] = useState(route);
  useEffect(() => {
    const f = () => setR(route());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  if (r === 'owner')
    return (
      <Suspense fallback={<div className="p-8 text-center">…</div>}>
        <Owner />
      </Suspense>
    );
  return <Pay />;
}
