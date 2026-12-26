export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(new Date());
export const beDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : 'Ongoing');
