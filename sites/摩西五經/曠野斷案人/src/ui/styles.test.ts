import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

test('styles avoid serif fallbacks', () => {
  const styles = ['../styles.css', '../skin.css']
    .map(path => readFileSync(new URL(path, import.meta.url), 'utf8'))
    .join('\n')
  const forbidden = new RegExp([String.raw`(?<![A-Za-z-])serif(?![A-Za-z-])`, 'PMingLiU', String.fromCharCode(0x65b0, 0x7d30, 0x660e, 0x9ad4), 'Songti'].join('|'), 'i')
  expect(styles).not.toMatch(forbidden)
})
