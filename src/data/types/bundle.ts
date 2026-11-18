/** One part of a capture zip and whether the zip has it. */
export type BundlePart = { label: string; file: string; present: boolean }

/** Whether the file could be checked at all: small enough and a zip. */
export const BundleCheckKind = {
  Checked: 'checked',
  NotZip: 'not-zip',
  TooLarge: 'too-large',
} as const

export type BundleCheckKind = (typeof BundleCheckKind)[keyof typeof BundleCheckKind]

export type BundleCheck =
  | { kind: typeof BundleCheckKind.Checked; parts: BundlePart[] }
  | { kind: typeof BundleCheckKind.NotZip }
  | { kind: typeof BundleCheckKind.TooLarge }
