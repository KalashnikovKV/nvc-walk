import { Breadcrumbs, PageHeader } from '@/components'
import { routes, TERMS_VERSION } from '@/res'
import styles from './PrivacyScreen.module.css'

/** What the service keeps, for how long, who answers for the frame, and how to delete it. */
export function PrivacyScreen() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'My maps', to: routes.maps() }, { label: 'Privacy' }]} />
      <PageHeader title="Privacy">
        What NVC Maps keeps, for how long, and how to delete it.
      </PageHeader>
      <div className={styles.notice}>
        <section>
          <h2>What you send</h2>
          <p>
            A capture: a video of about 30 seconds of a spot of 80 × 80 cm, the camera positions,
            LiDAR depth frames and the camera settings of the phone. No sound is recorded. No name,
            e-mail, phone number or address is asked for or stored.
          </p>
        </section>
        <section>
          <h2>What is in the frame is up to you</h2>
          <ul>
            <li>Record your own place, or a place whose owner allows it.</li>
            <li>Keep people, faces, documents, screens and anything private out of the frame.</li>
            <li>
              You accept these capture terms before you send a capture: the phone app asks on first
              launch, this site in Add capture file. The service keeps the date of the terms you
              accepted with each capture.
            </li>
          </ul>
        </section>
        <section>
          <h2>How you are recognised</h2>
          <p>
            There are no accounts. The phone app gets a random key on first use, and the service
            keeps only its hash. A computer signs in with a QR code that your phone approves and
            keeps one cookie for that sign-in. There are no tracking or advertising cookies.
          </p>
        </section>
        <section>
          <h2>Where and for how long</h2>
          <ul>
            <li>On a Microsoft Azure server in Poland, in the European Union.</li>
            <li>
              Captures and maps: 90 days after you last open the map, then they are deleted with all
              their files.
            </li>
            <li>A reviewer workspace and its maps: 7 days.</li>
            <li>
              A signed-in computer: 7 days, or until you sign out or the phone disconnects it.
            </li>
          </ul>
        </section>
        <section>
          <h2>How to delete</h2>
          <ul>
            <li>
              In the phone app: My maps → ⋯ → Delete from service deletes the map, its capture and
              every file at once. Delete capture removes it from the phone only.
            </li>
            <li>A computer signed in with your phone can see your maps but cannot delete them.</li>
            <li>
              Without the phone, your data is deleted by itself 90 days after you last opened the
              map.
            </li>
          </ul>
        </section>
        <p className={styles.version}>
          Capture terms of <time dateTime={TERMS_VERSION}>{TERMS_VERSION}</time>. NVC Maps is a
          diploma project, European Humanities University, 2026.
        </p>
      </div>
    </>
  )
}
