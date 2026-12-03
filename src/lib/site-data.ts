// UREDLJIVI PODATKI — vse spodnje vrednosti so začasni primeri (placeholder) in jih je treba zamenjati s pravimi.

export type Service = { id: string; name: string; description: string; price: number; duration: number; category: string };
export type Barber = { id: string; name: string; role: string; bio: string; specialties: string[] };

export const services: Service[] = [
  { id: "signature-cut", name: "Signature Cut", category: "Striženje", description: "Posvet, natančno striženje s škarjami in strojčkom, umivanje in styling.", price: 35, duration: 45 },
  { id: "skin-fade", name: "Skin Fade", category: "Striženje", description: "Brezhiben prehod do kože z ostrim zaključkom linij.", price: 32, duration: 40 },
  { id: "beard-sculpt", name: "Beard Sculpt", category: "Brada", description: "Oblikovanje brade, topla brisača, britje kontur z britvijo in olje.", price: 25, duration: 30 },
  { id: "royal-shave", name: "Royal Shave", category: "Britje", description: "Tradicionalno mokro britje z vročimi brisačami in pomirjajočo nego.", price: 30, duration: 40 },
  { id: "cut-beard", name: "Cut & Beard Ritual", category: "Paket", description: "Celovito striženje in oblikovanje brade v enem obisku.", price: 55, duration: 75 },
  { id: "junior", name: "Junior Cut", category: "Striženje", description: "Striženje za mlade gospode do 12. leta.", price: 20, duration: 30 },
];

export const barbers: Barber[] = [
  { id: "barber-1", name: "Brivec 01", role: "Master Barber", bio: "Kratek opis brivca — izkušnje, slog in pristop (primer besedila).", specialties: ["Klasični kroji", "Britje z britvijo"] },
  { id: "barber-2", name: "Brivec 02", role: "Senior Barber", bio: "Kratek opis brivca — izkušnje, slog in pristop (primer besedila).", specialties: ["Fade", "Teksturirani kroji"] },
  { id: "barber-3", name: "Brivec 03", role: "Barber", bio: "Kratek opis brivca — izkušnje, slog in pristop (primer besedila).", specialties: ["Oblikovanje brade", "Moderni kroji"] },
];

export const studio = {
  address: "[Ulica in hišna številka]",
  city: "[Poštna številka in kraj], Slovenija",
  phone: "+386 [telefonska številka]",
  email: "[e-pošta]@[domena].si",
  hours: [
    { day: "Ponedeljek – Petek", time: "09:00 – 20:00" },
    { day: "Sobota", time: "08:00 – 14:00" },
    { day: "Nedelja", time: "Zaprto" },
  ],
};

// Primer terminov za prikaz vmesnika; prave razpoložljivosti še ni.
export const sampleTimes = ["09:00", "09:45", "10:30", "11:15", "12:00", "13:30", "14:15", "15:00", "15:45", "16:30", "17:15", "18:00"];
