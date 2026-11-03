import styles from './GodotGuide.module.css'

export function GodotGuide() {
  return (
    <details className={styles.guide}>
      <summary>Как открыть в Godot</summary>
      <ol>
        <li>Распакуйте пакет в папку проекта Godot 4: оба GLB появятся в «Файловой системе».</li>
        <li>
          Перетащите <code>map.glb</code> в сцену — это видимая модель.
        </li>
        <li>
          Дважды щёлкните <code>collision.glb</code>, в «Расширенных настройках импорта» выберите
          меш, включите Physics → Generate и Shape Type: Trimesh, затем «Переимпортировать».
        </li>
        <li>
          Добавьте <code>collision.glb</code> в ту же сцену и скройте его меш — персонаж будет
          ходить по опоре.
        </li>
        <li>
          Размеры в метрах датчика, ось Y вверх (см. <code>manifest.json</code>). Масштаб персонажа
          выбирайте сами.
        </li>
      </ol>
    </details>
  )
}
