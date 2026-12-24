/** All Taglish labels live here so wording is easy to change. */
export const strings = {
  appName: 'Submeter',
  nav: {
    label: 'Main menu',
    rooms: 'Mga Kwarto',
    settings: 'Settings',
  },
  rooms: {
    title: 'Mga Kwarto',
    emptyTitle: 'Wala pang kwarto',
    emptyBody: 'Dito lalabas ang mga kwarto at tenant mo.',
  },
  settings: {
    title: 'Settings',
    emptyTitle: 'Wala pang settings',
    emptyBody: 'Dito ilalagay ang backup ng data mo.',
  },
  notFound: {
    title: 'Hindi mahanap ang page',
    body: 'Baka mali o luma na ang link.',
    action: 'Bumalik sa Mga Kwarto',
  },
  states: {
    loading: 'Sandali lang…',
    errorTitle: 'May problema',
    errorBody: 'Hindi mabuksan ang page na ito. Subukan ulit.',
    retry: 'Subukan ulit',
  },
} as const
