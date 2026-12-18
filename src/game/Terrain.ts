import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const SIZE = 52
const half = SIZE / 2

export function createTerrain() {
  const terrain = new THREE.Group()
  const soil = new THREE.Mesh(
    new RoundedBoxGeometry(SIZE, 1.2, SIZE, 3, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xd59d73 }),
  )
  soil.position.y = -0.88
  const grass = new THREE.Mesh(
    new RoundedBoxGeometry(SIZE, 0.45, SIZE, 3, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xb0d477 }),
  )
  grass.position.y = -0.23
  // The walkable surface is exactly y=0, including the outside cells.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE, SIZE),
    grass.material.clone(),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  const grid = new THREE.Group()
  function lines(points: number[], color: number, opacity: number) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    grid.add(new THREE.LineSegments(geometry,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })))
  }
  const minor: number[] = []
  const major: number[] = []
  for (let i = -half; i <= half; i++) {
    if (i === 0) continue
    const points = i % 5 ? minor : major
    points.push(i, .01, -half, i, .01, half, -half, .01, i, half, .01, i)
  }
  lines(minor, 0x527e41, .29)
  lines(major, 0x527e41, .62)
  lines([-half, .01, 0, half, .01, 0], 0xc65a35, 1)
  lines([0, .01, -half, 0, .01, half], 0x287794, 1)
  const cursor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: .85 }))
  cursor.rotation.x = -Math.PI / 2
  cursor.visible = false
  grid.add(cursor)
  terrain.add(soil, grass, ground, grid)
  return { terrain, ground, grid, cursor }
}

export function cellIndex(value: number) {
  return THREE.MathUtils.clamp(Math.floor(value), -half, half - 1)
}
