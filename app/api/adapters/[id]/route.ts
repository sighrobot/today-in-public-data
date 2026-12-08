import { NextResponse } from 'next/server'
import { adapterById, adapters } from '@/adapters'

export const dynamic = 'force-static'

export function generateStaticParams() {
  return adapters.map((a) => ({ id: a.id }))
}

/** One adapter definition, as plain JSON. */
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const adapter = adapterById[id]
  if (!adapter)
    return NextResponse.json(
      { error: `unknown adapter "${id}"` },
      { status: 404 },
    )
  return NextResponse.json(adapter)
}
