/**
 * Peek at any JSON/CSV endpoint through jqp, e.g. while writing an adapter:
 *   npx tsx scripts/probe.ts 'https://example.com/api?x=1' '.items[:2]'
 */
import { DEFAULT_JQP_URL, jqpRequestUrl } from '../lib/adapter/run'

const [url, filter = '.', max = '1500'] = process.argv.slice(2)
if (!url) {
  console.error('usage: probe.ts <url> [jq filter] [max chars]')
  process.exit(1)
}
const res = await fetch(
  jqpRequestUrl(process.env.JQP_URL ?? DEFAULT_JQP_URL, url, filter),
)
const text = await res.text()
console.log(
  `[${res.status}]`,
  text.length > +max ? text.slice(0, +max) + ` …(${text.length} chars)` : text,
)
