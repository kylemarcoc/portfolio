export type SampleFinding = {
  id: string;
  category: string;
  type: string;
  value: string;
  anonymisationValue: string;
  redactionValue: string;
  line: string;
  confidence: number;
};

export const sampleFindings: SampleFinding[] = [
  {
    id: 'name',
    category: 'Personal',
    type: 'Full name',
    value: 'Amelia Bennett',
    anonymisationValue: '[PERSON_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 1',
    confidence: 99,
  },
  {
    id: 'email',
    category: 'Contact',
    type: 'Email address',
    value: 'amelia.bennett@example.com',
    anonymisationValue: '[EMAIL_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 2',
    confidence: 99,
  },
  {
    id: 'phone',
    category: 'Contact',
    type: 'Phone number',
    value: '+44 7700 900 123',
    anonymisationValue: '[PHONE_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 3',
    confidence: 98,
  },
  {
    id: 'address',
    category: 'Contact',
    type: 'Postal address',
    value: '24 Willow Lane, London',
    anonymisationValue: '[ADDRESS_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 4',
    confidence: 96,
  },
  {
    id: 'reference',
    category: 'Identifier',
    type: 'Client reference',
    value: 'NB-2048-731',
    anonymisationValue: '[CLIENT_ID_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 5',
    confidence: 97,
  },
  {
    id: 'birth',
    category: 'Personal',
    type: 'Date of birth',
    value: '14 March 1990',
    anonymisationValue: '[DATE_01]',
    redactionValue: '[REDACTED]',
    line: 'Client details · row 6',
    confidence: 98,
  },
];
