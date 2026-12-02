import { useEffect, useRef } from 'react'
import { FRAGMENT, VERTEX } from './fluxShader'

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

function createProgram(gl: WebGL2RenderingContext) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX)
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT)
  const program = vertex && fragment ? gl.createProgram() : null
  if (program && vertex && fragment) {
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.bindAttribLocation(program, 0, 'aPosition')
    gl.linkProgram(program)
  }
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) return program
  gl.deleteProgram(program)
  return null
}

function setupFlux(canvas: HTMLCanvasElement) {
  const panel = canvas.parentElement
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false })
  if (!panel || !gl) return
  const program = createProgram(gl)
  if (!program) return

  const buffer = gl.createBuffer()
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const resolutionUniform = uniform('uResolution')
  const timeUniform = uniform('uTime')
  const magnetUniform = uniform('uMagnet')
  const lineUniform = uniform('uLine')
  const maxHalfUniform = uniform('uMaxHalf')
  const colors = [0.12, 0.55, 0.42, 0.24, 0.74, 0.68, 0.26, 0.65, 0.86]
  gl.uniform3fv(uniform('uColors[0]'), colors)
  gl.uniform1i(uniform('uColorCount'), colors.length / 3)
  gl.uniform2f(uniform('uFlow'), 0, -1)
  gl.uniform1f(uniform('uSpeed'), 0.23)
  gl.uniform1f(uniform('uScale'), 1.22)
  gl.uniform1f(uniform('uTurbulence'), 0.92)
  gl.uniform1f(uniform('uFluidity'), 0.10)
  gl.uniform1f(uniform('uRimWidth'), 0.17)
  gl.uniform1f(uniform('uSharpness'), 2.6)
  gl.uniform1f(uniform('uShimmer'), 0.72)
  gl.uniform1f(uniform('uGlow'), 1.9)
  gl.uniform1f(uniform('uReveal'), 1)
  gl.uniform1f(uniform('uOpacity'), 0.92)

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const target = { x: 0, y: 0, pull: 0 }
  const current = { x: 0, y: 0, pull: 0 }
  let raf = 0
  let lastFrame = 0
  let time = 0

  function draw() {
    gl?.uniform1f(timeUniform, time)
    gl?.uniform4f(magnetUniform, current.x * canvas.width, current.y * canvas.height, current.pull, 0.30)
    gl?.drawArrays(gl.TRIANGLES, 0, 3)
  }

  function animate(now: number) {
    raf = 0
    if (reduceMotion.matches || document.hidden) {
      syncAnimation()
      return
    }
    if (lastFrame) time += Math.min(now - lastFrame, 50) / 1000
    lastFrame = now
    current.x += (target.x - current.x) * 0.26
    current.y += (target.y - current.y) * 0.26
    current.pull += (target.pull - current.pull) * 0.23
    draw()
    wake()
  }

  function wake() {
    if (!raf && !reduceMotion.matches && !document.hidden) raf = requestAnimationFrame(animate)
  }

  function move(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || reduceMotion.matches || !panel) return
    const bounds = panel.getBoundingClientRect()
    target.x = (event.clientX - bounds.left) / bounds.width
    target.y = 1 - (event.clientY - bounds.top) / bounds.height
    if (current.pull < 0.05) {
      current.x = target.x
      current.y = target.y
    }
    target.pull = 1.3
    wake()
  }

  function leave() {
    target.pull = 0
  }

  function syncAnimation() {
    cancelAnimationFrame(raf)
    raf = 0
    lastFrame = 0
    if (reduceMotion.matches) {
      target.pull = 0
      current.pull = 0
      draw()
    }
    wake()
  }

  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect
    if (!width || !height) return
    // The decorative layer can render below display resolution to keep the fragment shader cheap.
    const scale = Math.min(0.8, 740 / panel.clientWidth)
    canvas.width = Math.max(1, Math.round(panel.clientWidth * scale))
    canvas.height = Math.max(1, Math.round(panel.clientHeight * scale))
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(resolutionUniform, canvas.width, canvas.height)
    gl.uniform1f(lineUniform, 0.65 * scale)
    gl.uniform1f(maxHalfUniform, 28 * scale)
    draw()
  })
  resize.observe(panel)
  panel.addEventListener('pointermove', move, { passive: true })
  panel.addEventListener('pointerleave', leave)
  reduceMotion.addEventListener('change', syncAnimation)
  document.addEventListener('visibilitychange', syncAnimation)
  wake()

  return () => {
    cancelAnimationFrame(raf)
    resize.disconnect()
    panel.removeEventListener('pointermove', move)
    panel.removeEventListener('pointerleave', leave)
    reduceMotion.removeEventListener('change', syncAnimation)
    document.removeEventListener('visibilitychange', syncAnimation)
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
  }
}

export default function LoginFluxLines() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (canvas.current) return setupFlux(canvas.current)
  }, [])
  return <canvas ref={canvas} className="login-flux-lines pointer-events-none absolute inset-0 block size-full" aria-hidden="true" />
}
