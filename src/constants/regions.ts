export const GHANA_REGIONS = [
  'Greater Accra Region',
  'Ashanti Region',
  'Western Region',
  'Volta Region',
  'Eastern Region',
  'Central Region',
  'Northern Region',
  'Upper East Region',
  'Upper West Region',
  'Bono Region',
  'Bono East Region',
  'Ahafo Region',
  'Western North Region',
  'Oti Region',
  'Savannah Region',
  'North East Region',
] as const;

export type GhanaRegion = typeof GHANA_REGIONS[number];
