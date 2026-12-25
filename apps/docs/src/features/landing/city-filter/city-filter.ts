export const CITIES = ['Bandung', 'Lisbon', 'Nairobi', 'Osaka', 'Quito'];

export const matches = (city: string, text: string): boolean =>
  city.toLowerCase().includes(text.trim().toLowerCase());
