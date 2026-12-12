/**
 * Manual-location fallback. Coordinates are city centres rounded to two decimals
 * (about 1 km, which changes prayer times by well under a minute). Time zones are IANA names,
 * so daylight-saving changes are handled by the browser's Intl data.
 */
export type City = { id: string; name: string; country: string; lat: number; lon: number; tz: string };

export const CITIES: City[] = [
  { id: "addis-ababa", name: "Addis Ababa", country: "Ethiopia", lat: 9.03, lon: 38.74, tz: "Africa/Addis_Ababa" },
  { id: "dire-dawa", name: "Dire Dawa", country: "Ethiopia", lat: 9.6, lon: 41.85, tz: "Africa/Addis_Ababa" },
  { id: "harar", name: "Harar", country: "Ethiopia", lat: 9.31, lon: 42.12, tz: "Africa/Addis_Ababa" },
  { id: "jimma", name: "Jimma", country: "Ethiopia", lat: 7.67, lon: 36.83, tz: "Africa/Addis_Ababa" },
  { id: "dessie", name: "Dessie", country: "Ethiopia", lat: 11.13, lon: 39.63, tz: "Africa/Addis_Ababa" },
  { id: "makkah", name: "Makkah", country: "Saudi Arabia", lat: 21.42, lon: 39.83, tz: "Asia/Riyadh" },
  { id: "madinah", name: "Madinah", country: "Saudi Arabia", lat: 24.47, lon: 39.61, tz: "Asia/Riyadh" },
  { id: "riyadh", name: "Riyadh", country: "Saudi Arabia", lat: 24.71, lon: 46.68, tz: "Asia/Riyadh" },
  { id: "dubai", name: "Dubai", country: "United Arab Emirates", lat: 25.2, lon: 55.27, tz: "Asia/Dubai" },
  { id: "cairo", name: "Cairo", country: "Egypt", lat: 30.04, lon: 31.24, tz: "Africa/Cairo" },
  { id: "khartoum", name: "Khartoum", country: "Sudan", lat: 15.5, lon: 32.56, tz: "Africa/Khartoum" },
  { id: "nairobi", name: "Nairobi", country: "Kenya", lat: -1.29, lon: 36.82, tz: "Africa/Nairobi" },
  { id: "mogadishu", name: "Mogadishu", country: "Somalia", lat: 2.05, lon: 45.32, tz: "Africa/Mogadishu" },
  { id: "djibouti", name: "Djibouti", country: "Djibouti", lat: 11.59, lon: 43.15, tz: "Africa/Djibouti" },
  { id: "lagos", name: "Lagos", country: "Nigeria", lat: 6.52, lon: 3.38, tz: "Africa/Lagos" },
  { id: "istanbul", name: "Istanbul", country: "Türkiye", lat: 41.01, lon: 28.98, tz: "Europe/Istanbul" },
  { id: "london", name: "London", country: "United Kingdom", lat: 51.51, lon: -0.13, tz: "Europe/London" },
  { id: "paris", name: "Paris", country: "France", lat: 48.86, lon: 2.35, tz: "Europe/Paris" },
  { id: "berlin", name: "Berlin", country: "Germany", lat: 52.52, lon: 13.4, tz: "Europe/Berlin" },
  { id: "stockholm", name: "Stockholm", country: "Sweden", lat: 59.33, lon: 18.07, tz: "Europe/Stockholm" },
  { id: "new-york", name: "New York", country: "United States", lat: 40.71, lon: -74.01, tz: "America/New_York" },
  { id: "washington", name: "Washington, DC", country: "United States", lat: 38.91, lon: -77.04, tz: "America/New_York" },
  { id: "minneapolis", name: "Minneapolis", country: "United States", lat: 44.98, lon: -93.27, tz: "America/Chicago" },
  { id: "los-angeles", name: "Los Angeles", country: "United States", lat: 34.05, lon: -118.24, tz: "America/Los_Angeles" },
  { id: "toronto", name: "Toronto", country: "Canada", lat: 43.65, lon: -79.38, tz: "America/Toronto" },
  { id: "karachi", name: "Karachi", country: "Pakistan", lat: 24.86, lon: 67.0, tz: "Asia/Karachi" },
  { id: "dhaka", name: "Dhaka", country: "Bangladesh", lat: 23.81, lon: 90.41, tz: "Asia/Dhaka" },
  { id: "jakarta", name: "Jakarta", country: "Indonesia", lat: -6.21, lon: 106.85, tz: "Asia/Jakarta" },
  { id: "kuala-lumpur", name: "Kuala Lumpur", country: "Malaysia", lat: 3.14, lon: 101.69, tz: "Asia/Kuala_Lumpur" },
  { id: "sydney", name: "Sydney", country: "Australia", lat: -33.87, lon: 151.21, tz: "Australia/Sydney" },
];

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
