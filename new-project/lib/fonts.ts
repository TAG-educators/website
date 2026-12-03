// Fonts the admin can pick in Settings. The layout applies the chosen one on the
// server so the first paint already uses it (no jump when the page finishes loading).

export const FONT_URLS: Record<string, string> = {
  'Inter': 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
  'Poppins': 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap',
  'Roboto': 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700;900&display=swap',
  'Open Sans': 'https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;500;600;700;800&display=swap',
  'Lato': 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700;900&display=swap',
  'Montserrat': 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap',
  'Playfair Display': 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700;800;900&display=swap',
  'Source Sans Pro': 'https://fonts.googleapis.com/css2?family=Source+Sans+Pro:wght@400;600;700;900&display=swap',
  'Nunito Sans': 'https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;600;700;800;900&display=swap',
  'DM Sans': 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700;900&display=swap',
};

export const FONT_FAMILY: Record<string, string> = {
  'Inter': "'Inter', system-ui, sans-serif",
  'Poppins': "'Poppins', system-ui, sans-serif",
  'Roboto': "'Roboto', system-ui, sans-serif",
  'Open Sans': "'Open Sans', system-ui, sans-serif",
  'Lato': "'Lato', system-ui, sans-serif",
  'Montserrat': "'Montserrat', system-ui, sans-serif",
  'Playfair Display': "'Playfair Display', Georgia, serif",
  'Source Sans Pro': "'Source Sans Pro', system-ui, sans-serif",
  'Nunito Sans': "'Nunito Sans', system-ui, sans-serif",
  'DM Sans': "'DM Sans', system-ui, sans-serif",
};

export function siteFont(name: string | null | undefined) {
  const font = name && FONT_FAMILY[name] ? name : 'Inter';
  return { name: font, family: FONT_FAMILY[font], url: FONT_URLS[font] };
}
