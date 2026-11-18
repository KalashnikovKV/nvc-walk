/** Loads the page again: the way out every error offers. A test passes its own location. */
export const reloadPage = (location: Pick<Location, 'reload'> = window.location) =>
  location.reload()
