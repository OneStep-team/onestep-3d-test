import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { cellIndex, createTerrain, SIZE } from './Terrain'
import { createWalk } from './Walk'
import { createVillage } from './Village'

export type Cell = { x: number; z: number }

export function createWorld(canvas: HTMLCanvasElement, stick: HTMLElement, report: (cell: Cell | null) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new THREE.Scene()
  const { terrain, ground, cursor, grid } = createTerrain()
  const sun = new THREE.DirectionalLight(0xffedd1, 1.7)
  sun.position.set(22, 40, 16)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left:-39,right:39,top:39,bottom:-39,far:100 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = .04
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  grid.position.y = .068
  grid.visible = false
  const village = createVillage()
  scene.add(new THREE.HemisphereLight(0xfffaff, 0xffddbf, 1.8), sun, terrain, village)

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 250)
  const controls = new OrbitControls(camera, canvas)
  let walking = true
  controls.enabled = false
  const walk = createWalk(canvas, stick, render)
  scene.add(walk.player)
  controls.maxPolarAngle = Math.PI * .46
  controls.minZoom = .6
  controls.maxZoom = 12
  controls.screenSpacePanning = false
  controls.zoomToCursor = true
  const ray = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  let inside = false

  function render() {
    if (walking) {
      cursor.visible = false
      const { x, z } = walk.player.position
      report({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 })
      renderer.render(scene, walk.camera)
      return
    }
    camera.updateMatrixWorld()
    ray.setFromCamera(pointer, camera)
    const point = inside && grid.visible ? ray.intersectObject(ground)[0]?.point : null
    cursor.visible = !!point
    if (point) {
      const x = cellIndex(point.x)
      const z = cellIndex(point.z)
      cursor.position.set(x + .5, .025, z + .5)
      report({ x, z })
    } else report(null)
    renderer.render(scene, camera)
  }
  function move(event: PointerEvent) {
    if (walking) return
    const rect = canvas.getBoundingClientRect()
    pointer.set(2 * (event.clientX - rect.left) / rect.width - 1,
      1 - 2 * (event.clientY - rect.top) / rect.height)
    inside = true
    render()
  }
  function leave() {
    if (walking) return
    inside = false
    render()
  }
  function reset(top = false) {
    controls.target.set(0, top ? 0 : 4.4, 0)
    camera.position.set(0, 80, top ? 0 : 121)
    camera.zoom = top ? .9 : Math.min(1.26, camera.right / (SIZE/2 + 1.5))
    camera.updateProjectionMatrix()
    controls.update()
    render()
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    const units = SIZE / Math.min(w * .88, Math.max(h * .5, h - 175))
    camera.right = w * units / 2
    camera.left = -camera.right
    camera.top = h * units / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    walk.camera.aspect = w / h
    walk.camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    render()
  }
  walk.enable(true)
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  controls.addEventListener('change', render)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerleave', leave)

  return {
    reset() {
      if (walking) walk.reset()
      else reset()
    },
    setWalking(value: boolean) {
      walking = value
      inside = false
      controls.enabled = !value
      walk.enable(value)
      if (!value) reset(true)
    },
    setGrid(visible: boolean) {
      grid.visible = visible
      render()
    },
    dispose() {
      walk.dispose()
      observer.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      controls.removeEventListener('change', render)
      controls.dispose()
      sun.shadow.dispose()
      scene.traverse(object => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry.dispose()
          object.material.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
