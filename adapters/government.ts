import type { Adapter } from '@/lib/adapter/types'

const DATA_GOV_KEY = {
  env: 'DATA_GOV_API_KEY',
  signup: 'https://api.data.gov/signup/',
}

const FEDERAL_REGISTER_FIELDS =
  'https://www.federalregister.gov/api/v1/documents.json?fields[]=document_number&fields[]=title&fields[]=type' +
  '&fields[]=abstract&fields[]=html_url&fields[]=publication_date&fields[]=agencies' +
  '&fields[]=comments_close_on&fields[]=effective_on&fields[]=significant'

/** A filtered Federal Register feed: same documents as `federal-register`, narrowed by `conditions`. */
const federalRegister = (
  id: string,
  name: string,
  description: string,
  conditions: Record<string, string>,
  homepage: string,
): Adapter => ({
  id,
  name,
  description,
  homepage,
  category: 'Government & Law',
  region: 'United States',
  request: {
    url: FEDERAL_REGISTER_FIELDS,
    params: {
      'conditions[publication_date][is]': '{date}',
      ...conditions,
      per_page: 1000,
      order: 'oldest',
    },
  },
  notes: 'Published on business days.',
  map: {
    items: 'results',
    id: '{{document_number}}',
    title: '{{title}}',
    time: '{{publication_date}}',
    url: '{{html_url}}',
    body: '{{abstract}}',
    fields: {
      Type: '{{type}}',
      Agencies: '{{agencies|pluck:name|join}}',
      'Comments close': '{{comments_close_on}}',
      Effective: '{{effective_on}}',
      Significant: '{{significant|yesno}}',
      Document: '{{document_number}}',
    },
  },
})

/** Agencies with their own Federal Register feed: [slug, short name, name]. */
const FEDERAL_REGISTER_AGENCIES: Array<[string, string, string]> = [
  ['environmental-protection-agency', 'EPA', 'Environmental Protection Agency'],
  ['food-and-drug-administration', 'FDA', 'Food and Drug Administration'],
  ['federal-aviation-administration', 'FAA', 'Federal Aviation Administration'],
  [
    'securities-and-exchange-commission',
    'SEC',
    'Securities and Exchange Commission',
  ],
  [
    'federal-communications-commission',
    'FCC',
    'Federal Communications Commission',
  ],
  ['energy-department', 'DOE', 'Department of Energy'],
  ['defense-department', 'DOD', 'Department of Defense'],
  ['homeland-security-department', 'DHS', 'Department of Homeland Security'],
  ['interior-department', 'DOI', 'Department of the Interior'],
  ['agriculture-department', 'USDA', 'Department of Agriculture'],
  ['commerce-department', 'DOC', 'Department of Commerce'],
  ['treasury-department', 'Treasury', 'Department of the Treasury'],
  [
    'health-and-human-services-department',
    'HHS',
    'Department of Health and Human Services',
  ],
  ['transportation-department', 'DOT', 'Department of Transportation'],
  ['labor-department', 'DOL', 'Department of Labor'],
  ['education-department', 'ED', 'Department of Education'],
  ['justice-department', 'DOJ', 'Department of Justice'],
  ['state-department', 'State', 'Department of State'],
  ['internal-revenue-service', 'IRS', 'Internal Revenue Service'],
  [
    'centers-for-medicare-medicaid-services',
    'CMS',
    'Centers for Medicare & Medicaid Services',
  ],
  ['fish-and-wildlife-service', 'FWS', 'Fish and Wildlife Service'],
  [
    'national-oceanic-and-atmospheric-administration',
    'NOAA',
    'National Oceanic and Atmospheric Administration',
  ],
  ['nuclear-regulatory-commission', 'NRC', 'Nuclear Regulatory Commission'],
  [
    'federal-energy-regulatory-commission',
    'FERC',
    'Federal Energy Regulatory Commission',
  ],
  [
    'consumer-financial-protection-bureau',
    'CFPB',
    'Consumer Financial Protection Bureau',
  ],
  ['federal-reserve-system', 'Fed', 'Federal Reserve System'],
  ['coast-guard', 'USCG', 'Coast Guard'],
]

export const government: Adapter[] = [
  {
    id: 'federal-register',
    name: 'Federal Register',
    description:
      'Rules, proposed rules, notices and presidential documents published that day.',
    homepage: 'https://www.federalregister.gov/developers/documentation/api/v1',
    category: 'Government & Law',
    region: 'United States',
    request: {
      url:
        'https://www.federalregister.gov/api/v1/documents.json?fields[]=document_number&fields[]=title&fields[]=type' +
        '&fields[]=abstract&fields[]=html_url&fields[]=publication_date&fields[]=agencies' +
        '&fields[]=comments_close_on&fields[]=effective_on&fields[]=significant',
      params: {
        'conditions[publication_date][is]': '{date}',
        per_page: 1000,
        order: 'oldest',
      },
    },
    notes: 'Published on business days.',
    map: {
      items: 'results',
      id: '{{document_number}}',
      title: '{{title}}',
      time: '{{publication_date}}',
      url: '{{html_url}}',
      body: '{{abstract}}',
      fields: {
        Type: '{{type}}',
        Agencies: '{{agencies|pluck:name|join}}',
        'Comments close': '{{comments_close_on}}',
        Effective: '{{effective_on}}',
        Significant: '{{significant|yesno}}',
        Document: '{{document_number}}',
      },
    },
  },
  federalRegister(
    'presidential-documents',
    'Presidential Documents',
    'Executive orders, proclamations, memoranda and other presidential documents in the Federal Register.',
    { 'conditions[type][]': 'PRESDOCU' },
    'https://www.federalregister.gov/presidential-documents',
  ),
  federalRegister(
    'executive-orders',
    'Executive Orders',
    'Executive orders as published in the Federal Register.',
    {
      'conditions[type][]': 'PRESDOCU',
      'conditions[presidential_document_type][]': 'executive_order',
    },
    'https://www.federalregister.gov/presidential-documents/executive-orders',
  ),
  federalRegister(
    'final-rules',
    'Final Rules',
    'Final rules published in the Federal Register.',
    { 'conditions[type][]': 'RULE' },
    'https://www.federalregister.gov/documents/search?conditions%5Btype%5D%5B%5D=RULE',
  ),
  federalRegister(
    'proposed-rules',
    'Proposed Rules',
    'Proposed rules open for public comment, from the Federal Register.',
    { 'conditions[type][]': 'PRORULE' },
    'https://www.federalregister.gov/documents/search?conditions%5Btype%5D%5B%5D=PRORULE',
  ),
  ...FEDERAL_REGISTER_AGENCIES.map(([slug, short, name]) =>
    federalRegister(
      `federal-register-${short.toLowerCase()}`,
      `Federal Register: ${short}`,
      `Rules, proposed rules and notices from the ${name}.`,
      { 'conditions[agencies][]': slug },
      `https://www.federalregister.gov/agencies/${slug}`,
    ),
  ),
  {
    id: 'fema-declarations',
    name: 'FEMA Disaster Declarations',
    description: 'Major disaster, emergency and fire management declarations.',
    homepage: 'https://www.fema.gov/about/openfema/data-sets',
    category: 'Government & Law',
    region: 'United States',
    request: {
      url: 'https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries',
      params: {
        $filter:
          "declarationDate ge '{date}T00:00:00.000Z' and declarationDate lt '{date+1}T00:00:00.000Z'",
        $top: 1000,
      },
    },
    // One row per designated county: fold them into one event per disaster.
    jq: `[.DisasterDeclarationsSummaries | group_by(.disasterNumber)[] | .[0] + {areas: map(.designatedArea) | unique}]`,
    map: {
      id: '{{femaDeclarationString}}',
      title:
        '{{femaDeclarationString}}: {{declarationTitle|title}} ({{state}})',
      time: '{{declarationDate}}',
      allDay: true,
      url: 'https://www.fema.gov/disaster/{{disasterNumber}}',
      fields: {
        Declaration:
          '{{declarationType|lookup:DR=Major disaster,EM=Emergency,FM=Fire management}}',
        Incident: '{{incidentType}}',
        'Incident began': '{{incidentBeginDate|slice:0:10}}',
        'Incident ended': '{{incidentEndDate|slice:0:10}}',
        Areas: '{{areas|join|truncate:400}}',
      },
    },
  },
  {
    id: 'fec-filings',
    name: 'FEC Filings',
    description:
      'Campaign finance reports received by the Federal Election Commission.',
    homepage: 'https://api.open.fec.gov/developers/',
    category: 'Government & Law',
    region: 'United States',
    request: {
      url: 'https://api.open.fec.gov/v1/filings/',
      params: {
        min_receipt_date: '{date}',
        max_receipt_date: '{date}',
        per_page: 100,
        api_key: '{secret:DATA_GOV_API_KEY|DEMO_KEY}',
      },
    },
    key: DATA_GOV_KEY,
    notes: 'Shows the first 100 filings received that day.',
    map: {
      items: 'results',
      id: '{{file_number}}',
      title:
        '{{committee_name|caps ?? candidate_name|caps ?? committee_id|prefix:"Committee "}}: {{document_description ?? form_type}}',
      time: '{{receipt_date}}',
      allDay: true,
      url: '{{pdf_url ?? html_url}}',
      fields: {
        Form: '{{form_type}}',
        Receipts: '{{total_receipts|number:0|prefix:$}}',
        Disbursements: '{{total_disbursements|number:0|prefix:$}}',
        'Cash on hand': '{{cash_on_hand_end_period|number:0|prefix:$}}',
        Party: '{{party_full|title}}',
        State: '{{state}}',
      },
    },
  },
  {
    id: 'uk-commons-divisions',
    name: 'UK House of Commons Votes',
    description: 'Recorded divisions (votes) in the House of Commons.',
    homepage: 'https://commonsvotes-api.parliament.uk/swagger/ui/index',
    category: 'Government & Law',
    region: 'United Kingdom',
    timezone: 'Europe/London',
    request: {
      url: 'https://commonsvotes-api.parliament.uk/data/divisions.json/search',
      params: {
        'queryParameters.startDate': '{date}',
        'queryParameters.endDate': '{date}',
        'queryParameters.take': 100,
      },
    },
    map: {
      id: '{{DivisionId}}',
      title: '{{Title}}',
      time: '{{Date}}',
      url: 'https://votes.parliament.uk/votes/commons/division/{{DivisionId}}',
      fields: {
        Ayes: '{{AyeCount}}',
        Noes: '{{NoCount}}',
        Division: 'No. {{Number}}',
      },
    },
  },
  {
    id: 'uk-written-questions',
    name: 'UK Parliament Written Questions',
    description:
      'Written questions tabled by MPs and peers to government departments.',
    homepage: 'https://questions-statements.parliament.uk/',
    category: 'Government & Law',
    region: 'United Kingdom',
    timezone: 'Europe/London',
    request: {
      url: 'https://questions-statements-api.parliament.uk/api/writtenquestions/questions',
      params: { tabledWhenFrom: '{date}', tabledWhenTo: '{date}', take: 1000 },
    },
    map: {
      items: 'results',
      id: '{{value.id}}',
      title: '{{value.heading ?? value.questionText|truncate:140}}',
      time: '{{value.dateTabled}}',
      allDay: true,
      url: 'https://questions-statements.parliament.uk/written-questions/detail/{{value.dateTabled|slice:0:10}}/{{value.uin}}',
      body: '{{value.questionText}}',
      fields: {
        To: '{{value.answeringBodyName}}',
        House: '{{value.house}}',
        Answered: '{{value.dateAnswered|slice:0:10}}',
        UIN: '{{value.uin}}',
      },
    },
  },
]

export const health: Adapter[] = (
  [
    ['food', 'Food', 'food/enforcement'],
    ['drug', 'Drug', 'drug/enforcement'],
  ] as const
).map(([slug, label, path]) => ({
  id: `fda-${slug}-recalls`,
  name: `FDA ${label} Recalls`,
  description: `${label} recall enforcement reports from the US Food and Drug Administration.`,
  homepage: `https://open.fda.gov/apis/${path}/`,
  category: 'Health & Safety' as const,
  region: 'United States',
  request: {
    url: `https://api.fda.gov/${path}.json`,
    params: { search: 'report_date:{date:YYYYMMDD}', limit: 1000 },
    notFoundIsEmpty: true,
  },
  notes: 'Reports are published weekly, usually on Wednesdays.',
  map: {
    items: 'results',
    id: '{{recall_number}}',
    title: '{{recalling_firm}}: {{product_description|text|truncate:110}}',
    time: '{{report_date}}',
    body: '{{reason_for_recall}}\n\n{{product_description}}',
    fields: {
      Class: '{{classification}}',
      Status: '{{status}}',
      Firm: '{{recalling_firm}}',
      Location: '{{city}}{{state|prefix:", "}}',
      Distribution: '{{distribution_pattern}}',
      Quantity: '{{product_quantity}}',
      Initiated:
        '{{recall_initiation_date|slice:0:4}}-{{recall_initiation_date|slice:4:6}}-{{recall_initiation_date|slice:6:8}}',
      Recall: '{{recall_number}}',
    },
  },
}))

health.push(
  {
    id: 'fda-device-recalls',
    name: 'FDA Medical Device Recalls',
    description:
      'Medical device recalls posted by the US Food and Drug Administration.',
    homepage: 'https://open.fda.gov/apis/device/recall/',
    category: 'Health & Safety',
    region: 'United States',
    request: {
      url: 'https://api.fda.gov/device/recall.json',
      params: { search: 'event_date_posted:{date:YYYYMMDD}', limit: 1000 },
      notFoundIsEmpty: true,
    },
    map: {
      items: 'results',
      id: '{{product_res_number}}',
      title: '{{recalling_firm}}: {{product_description|text|truncate:110}}',
      time: '{{event_date_posted}}',
      url: 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?id={{cfres_id}}',
      body: '{{reason_for_recall}}',
      fields: {
        Status: '{{recall_status}}',
        'Root cause': '{{root_cause_description}}',
        Action: '{{action|truncate:300}}',
        Distribution: '{{distribution_pattern|truncate:300}}',
        Quantity: '{{product_quantity}}',
      },
    },
  },
  {
    id: 'clinical-trials',
    name: 'New Clinical Trials',
    description: 'Studies first posted to ClinicalTrials.gov that day.',
    homepage: 'https://clinicaltrials.gov/data-api/api',
    category: 'Science & Research',
    region: 'Global',
    request: {
      url: 'https://clinicaltrials.gov/api/v2/studies',
      params: {
        'filter.advanced': 'AREA[StudyFirstPostDate]RANGE[{date},{date}]',
        pageSize: 1000,
        fields:
          'NCTId,BriefTitle,OverallStatus,Condition,LeadSponsorName,StudyFirstPostDate,Phase,StudyType,BriefSummary',
      },
    },
    map: {
      items: 'studies',
      id: '{{protocolSection.identificationModule.nctId}}',
      title: '{{protocolSection.identificationModule.briefTitle}}',
      time: '{{protocolSection.statusModule.studyFirstPostDateStruct.date}}',
      url: 'https://clinicaltrials.gov/study/{{protocolSection.identificationModule.nctId}}',
      body: '{{protocolSection.descriptionModule.briefSummary}}',
      fields: {
        Status:
          '{{protocolSection.statusModule.overallStatus|replace:_:" "|lower|capitalize}}',
        Conditions:
          '{{protocolSection.conditionsModule.conditions|join|truncate:200}}',
        Sponsor:
          '{{protocolSection.sponsorCollaboratorsModule.leadSponsor.name}}',
        Type: '{{protocolSection.designModule.studyType|lower|capitalize}}',
        Phase:
          '{{protocolSection.designModule.phases|join|replace:PHASE:"Phase "}}',
        'NCT ID': '{{protocolSection.identificationModule.nctId}}',
      },
    },
  },
)
