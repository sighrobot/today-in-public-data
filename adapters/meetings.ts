import type { Adapter } from '@/lib/adapter/types'

/**
 * Public meetings from Legistar, the agenda system many US councils use.
 * Each client is a city or county whose Legistar web API is open.
 */
const legistar = (
  client: string,
  name: string,
  region: string,
  timezone: string,
): Adapter => ({
  id: `${client}-meetings`,
  name: `${name} Public Meetings`,
  description: `Council, committee, board and commission meetings in ${region}, from Legistar.`,
  homepage: `https://${client}.legistar.com/Calendar.aspx`,
  category: 'Government & Law',
  region,
  timezone,
  request: {
    url: `https://webapi.legistar.com/v1/${client}/events`,
    params: { $filter: "EventDate eq datetime'{date}'" },
  },
  map: {
    id: '{{EventId}}',
    title: '{{EventBodyName|text}}{{EventComment|text|prefix:" · "}}',
    time: '{{EventDate|slice:5:7}}/{{EventDate|slice:8:10}}/{{EventDate|slice:0:4}} {{EventTime}}',
    url: '{{EventInSiteURL}}',
    fields: {
      Location: '{{EventLocation|text}}',
      Agenda: '{{EventAgendaStatusName}}',
      'Agenda PDF': '{{EventAgendaFile}}',
      Minutes: '{{EventMinutesFile}}',
      Video: '{{EventVideoPath}}',
    },
  },
})

export const meetings: Adapter[] = [
  legistar('seattle', 'Seattle', 'Seattle', 'America/Los_Angeles'),
  legistar('oakland', 'Oakland', 'Oakland', 'America/Los_Angeles'),
  legistar('sanjose', 'San Jose', 'San Jose', 'America/Los_Angeles'),
  legistar(
    'kingcounty',
    'King County',
    'King County, WA',
    'America/Los_Angeles',
  ),
  legistar('boston', 'Boston', 'Boston', 'America/New_York'),
  legistar('pittsburgh', 'Pittsburgh', 'Pittsburgh', 'America/New_York'),
  legistar('milwaukee', 'Milwaukee', 'Milwaukee', 'America/Chicago'),
  legistar('cook-county', 'Cook County', 'Cook County, IL', 'America/Chicago'),
]
