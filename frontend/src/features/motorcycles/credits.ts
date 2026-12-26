/** Where a picture comes from. The licences ask for the maker, the source, the licence and a note about changes. */
export type Credit = {
  /** What people see in the app. */
  shows: string
  /** The name that the maker gave it. */
  title: string
  maker: string
  url: string
  licence: string
}

/** The photos in public/images/motorcycles, all from Wikimedia Commons. */
export const photoCredits: Credit[] = [
  photo('BMW R 1250 RT', '2022-09 R1250 RT im Böhmerwald.jpg', 'Bayahusa', 'CC BY-SA 4.0'),
  photo('Harley-Davidson Sportster S', 'NZ7 0026 (52366690383).jpg', 'Bengt Nyman from Vaxholm, Sweden', 'CC BY-SA 2.0'),
  photo('Honda CB500X', '2021 Honda CB500X.jpg', 'Chanokchon', 'CC BY-SA 4.0'),
  photo('Honda Click125', '2022 Honda Click 125.jpg', 'Chanokchon', 'CC BY-SA 4.0'),
  photo('Honda Rebel 500', '2020 Honda Rebel 500.jpg', 'Chanokchon', 'CC BY-SA 4.0'),
  photo('Kawasaki Ninja 400', 'Kawasaki Ninja 400 KRT Edition (facelift model) right side.jpg', 'Mr.choppers', 'CC BY-SA 4.0'),
  photo('Kawasaki Versys 650', 'Versys 2006.JPG', 'Dirku2000', 'CC BY 3.0'),
  photo('KTM 390 Duke', 'KTM Duke 390 my 2021.jpeg', 'Riottoso', 'Public domain'),
  photo('Royal Enfield Meteor 350', 'Royal Enfield Meteor 350 in Pune.jpg', 'Ashwin Baindur', 'CC BY-SA 4.0'),
  photo('Suzuki V-Strom 650XT', '2015 Suzuki V-Strom 650XT ABS.JPG', 'Nevilleg', 'CC BY-SA 4.0'),
  photo('Triumph Street Triple 765 R', 'Triumph Street Triple 765 RS (2022).jpg', 'Darktiger0512', 'CC BY 4.0'),
  photo('Vespa Primavera 150', '2021 Vespa Primavera 75th, front left.jpg', 'Mr.choppers', 'CC BY-SA 3.0'),
  photo('Yamaha MT-07', '2019 Yamaha MT-07 in Mat Light Gray Met, front right.jpg', 'Mr.choppers', 'CC BY-SA 4.0'),
  photo('Yamaha NMAX', '2020 Yamaha NMAX 155 ABS (20200810) 01.jpg', 'オーバードライブ83', 'CC BY-SA 4.0'),
  photo('Yamaha YZF-R7', '2021 Yamaha YZF-R7.jpg', 'Chanokchon', 'CC BY-SA 4.0'),
]

/** The 3D models in components/garage/models, all from Sketchfab. */
export const modelCredits: Credit[] = [
  model('Scooter', 'Vino', 'minghauLoh', 'vino-2205f4e69bc64df3aab03c71ab9d7492'),
  model('Naked', 'Three Cylinder Naked Street Bike', 'Jamie Hamel-Smith', 'three-cylinder-naked-street-bike-0897a975845647919728095d117a6255'),
  model('Sport', 'SPY-HYPERSPORT', 'Amvall', 'spy-hypersport-158b48d550144451a59731720f63650a'),
  model('Cruiser', 'Low Poly Racing Bike', 'rautkrutant055', 'low-poly-racing-bike-557f70513c63494abfb289a3691557ba'),
  model('Adventure and Touring', 'Motorcycle', 'Silas6', 'motorcycle-693e83d86e1e4e5b95e4314dbdd95d40'),
]

/** "CC BY-SA 4.0" has its text at creativecommons.org/licenses/by-sa/4.0. Public domain has none. */
export function licenceUrl(licence: string): string | null {
  const [, type, version] = /^CC (\S+) (\S+)$/.exec(licence) ?? []
  return type ? `https://creativecommons.org/licenses/${type.toLowerCase()}/${version}/` : null
}

function photo(shows: string, title: string, maker: string, licence: string): Credit {
  return { shows, title, maker, licence, url: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(title.replaceAll(' ', '_'))}` }
}

function model(shows: string, title: string, maker: string, page: string): Credit {
  return { shows, title, maker, licence: 'CC BY 4.0', url: `https://sketchfab.com/3d-models/${page}` }
}
