import styles from './GodotGuide.module.css'

export function GodotGuide() {
  return (
    <details className={styles.guide}>
      <summary>How to open the map in Godot</summary>
      <ol>
        <li>Unzip the package into your Godot 4 project: both GLB files appear in FileSystem.</li>
        <li>
          Drag <code>map.glb</code> into the scene: this is the visual mesh.
        </li>
        <li>
          If the map comes in white (Godot 4.7 imports it without its colours), double-click{' '}
          <code>map.glb</code>, choose Actions → Extract Materials, then open the extracted{' '}
          <code>nvc_map</code> material and turn on Vertex Color → Use as Albedo.
        </li>
        <li>
          Double-click <code>collision.glb</code>, select the mesh in Advanced Import Settings, turn
          on Physics → Generate with Shape Type: Trimesh, then Reimport.
        </li>
        <li>
          Add <code>collision.glb</code> to the same scene and hide its mesh: the character walks on
          it.
        </li>
        <li>
          Unless they were turned off on the phone, <code>collision.glb</code> also holds invisible
          walls on the edges of the map: the character stops there instead of falling off.
        </li>
        <li>
          Sizes are in sensor meters with Y up (see <code>manifest.json</code>). Choose the
          character scale yourself.
        </li>
      </ol>
    </details>
  )
}
