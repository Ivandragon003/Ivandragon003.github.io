import { PerformanceMonitor } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
/** Se il computer fatica abbassa la risoluzione, se respira la rialza. */
export function Quality() {
  const setDpr = useThree((s) => s.setDpr), max = Math.min(devicePixelRatio, 1.5)
  return <PerformanceMonitor bounds={() => [26, 50]} flipflops={3} factor={1} onChange={({ factor, fps }) => { if (fps > 8 && document.visibilityState === 'visible') setDpr(Math.round((0.7 + (max - 0.7) * factor) * 20) / 20) }} />
}
