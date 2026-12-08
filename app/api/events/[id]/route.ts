import { NextResponse, type NextRequest } from 'next/server'
import { isDateString } from '@/lib/adapter/dates'
import { cacheControl, getEvents, toSourceError } from '@/lib/server/events'

export const maxDuration = 30

/** GET /api/events/:id?date=YYYY-MM-DD → SourceResult | SourceError */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const date = req.nextUrl.searchParams.get('date') ?? ''
  if (!isDateString(date) || date < '1900-01-01' || date > '2100-12-31') {
    return NextResponse.json(
      { adapter: id, date, error: 'date must be YYYY-MM-DD' },
      { status: 400 },
    )
  }
  try {
    const result = await getEvents(id, date)
    return NextResponse.json(result, {
      headers: { 'cache-control': cacheControl(date, true) },
    })
  } catch (e) {
    const error = toSourceError(id, date, e)
    const status = error.error.startsWith('unknown source') ? 404 : 502
    return NextResponse.json(error, {
      status,
      headers: { 'cache-control': cacheControl(date, false) },
    })
  }
}
