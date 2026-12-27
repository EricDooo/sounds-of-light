/** Names on the water. Each one shows while a degree takes up at least `from` and at most `to` pixels. */
interface Sea {
  name: string
  longitude: number
  latitude: number
  from: number
  to: number
}

type Named = [name: string, longitude: number, latitude: number]

const OCEANS: Named[] = [
  ['North Pacific Ocean', -148, 32],
  ['South Pacific Ocean', -120, -32],
  ['North Atlantic Ocean', -40, 34],
  ['South Atlantic Ocean', -15, -30],
  ['Indian Ocean', 78, -26],
  ['Pacific Ocean', 165, 22],
]

const SEAS: Named[] = [
  ['North Sea', 3.2, 56.3],
  ['Norwegian Sea', 3.5, 66],
  ['Barents Sea', 38, 73],
  ['Baltic Sea', 19.2, 56.3],
  ['Bay of Biscay', -5, 45.3],
  ['Celtic Sea', -8.2, 50.3],
  ['Tyrrhenian Sea', 12.2, 39.8],
  ['Ionian Sea', 18.5, 37.8],
  ['Adriatic Sea', 15.2, 43.2],
  ['Mediterranean Sea', 18, 34.2],
  ['Black Sea', 34, 43.2],
  ['Red Sea', 38, 20.5],
  ['Arabian Sea', 63, 16],
  ['Bay of Bengal', 88, 14],
  ['South China Sea', 113, 13],
  ['East China Sea', 125, 29],
  ['Philippine Sea', 131, 20],
  ['Sea of Japan', 134.5, 39.5],
  ['Sea of Okhotsk', 149, 54],
  ['Bering Sea', 182, 58],
  ['Java Sea', 111.5, -5],
  ['Coral Sea', 155, -17],
  ['Tasman Sea', 161, -38],
  ['Great Australian Bight', 131, -34.5],
  ['Caribbean Sea', -75, 15],
  ['Gulf of Mexico', -90, 25],
  ['Gulf of Guinea', 3, 2],
  ['Gulf of Alaska', -146, 57],
  ['Hudson Bay', -85.5, 60],
  ['Labrador Sea', -53, 58],
  ['Greenland Sea', -8, 74],
]

const COASTAL_WATERS: Named[] = [
  ['The Minch', -5.75, 58.13],
  ['Sea of the Hebrides', -7.05, 56.72],
  ['Moray Firth', -3.3, 57.95],
  ['North Sea', -1.95, 56.75],
  ['Firth of Forth', -2.55, 56.17],
  ['Firth of Clyde', -5, 55.32],
  ['Atlantic Ocean', -7.15, 55.85],
  ['Irish Sea', -4.9, 53.7],
  ['English Channel', -4.2, 48.93],
  ['Iroise Sea', -5.1, 48.17],
  ['Bay of Biscay', -4.3, 47.42],
  ['Gulf of Saint-Malo', -2.35, 48.86],
  ['Atlantic Ocean', -9.7, 43.55],
  ['Bay of Biscay', -6.3, 44],
  ['Skagerrak', 9, 58.1],
  ['Kattegat', 11.3, 56.9],
  ['Norwegian Sea', 5.2, 63.4],
  ['Gulf of Bothnia', 19.2, 60.7],
  ['Baltic Sea', 20, 58.6],
  ['Adriatic Sea', 14.7, 43.3],
  ['Aegean Sea', 25.2, 38.6],
  ['Sea of Crete', 25, 35.8],
  ['Sea of Marmara', 28.2, 40.75],
  ['Yellow Sea', 125.3, 35.8],
  ['Korea Strait', 129, 34.3],
  ['Bungo Channel', 132.2, 32.9],
  ['Pacific Ocean', 134.6, 33],
  ['Cook Strait', 173.6, -40.4],
  ['Gulf of Maine', -69, 42.9],
  ['Bay of Fundy', -65.8, 45],
  ['Gulf of St. Lawrence', -61.7, 47],
  ['Atlantic Ocean', -42.6, -24.6],
  ['Bass Strait', 146, -39.8],
  ['Lake Superior', -87.5, 47.7],
  ['Lake Michigan', -87, 43.7],
  ['Lake Huron', -82.3, 44.8],
  ['Strait of Magellan', -70.8, -53.6],
]

const between = (from: number, to: number) => (sea: Named) => {
  const [name, longitude, latitude] = sea
  return { name, longitude, latitude, from, to }
}

export const WATERS: Sea[] = [
  ...OCEANS.map(between(0, 12)),
  ...SEAS.map(between(9, 55)),
  ...COASTAL_WATERS.map(between(48, 700)),
]
