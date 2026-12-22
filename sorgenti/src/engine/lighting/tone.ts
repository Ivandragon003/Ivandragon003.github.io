import * as THREE from 'three'
/** AgX con il look "Medium High Contrast" di Blender: contrasto 1,2 in scala logaritmica attorno al grigio medio. */
export function installTone(contrast = 1.2, saturation = 1.1) {
  const c = THREE.ShaderChunk as Record<string, string>, k = 'color = agxDefaultContrastApprox( color );', src = c.tonemapping_pars_fragment
  if (src.includes('- 0.606')) return
  if (!src.includes(k)) throw new Error('tone: AgX non trovato')
  c.tonemapping_pars_fragment = src.replace(k, `color = clamp( ( color - 0.606 ) * ${contrast.toFixed(3)} + 0.606, 0.0, 1.0 ); ${k} color = mix( vec3( dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ) ), color, ${saturation.toFixed(3)} );`)
}
