import { NextResponse } from 'next/server'
import { adapters } from '@/adapters'

export const dynamic = 'force-static'

/** Every built-in adapter definition, as plain JSON. */
export function GET() {
  return NextResponse.json({ adapters })
}
