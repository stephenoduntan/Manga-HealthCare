export interface NigeriaLocation {
  state: string;
  cities: string[];
  primaryEmergencyNumber: string;
  secondaryEmergencyLabel: string;
  secondaryEmergencyNumber: string;
}

export const NIGERIA_LOCATIONS: NigeriaLocation[] = [
  { state: 'Lagos', cities: ['Lagos', 'Ikeja', 'Victoria Island', 'Lekki', 'Surulere', 'Yaba'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'LASAMBUS', secondaryEmergencyNumber: '767' },
  { state: 'FCT Abuja', cities: ['Abuja', 'Garki', 'Wuse', 'Maitama', 'Gwarinpa'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'FCT EMS', secondaryEmergencyNumber: '112' },
  { state: 'Rivers', cities: ['Port Harcourt', 'Obio-Akpor', 'Bonny'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'RS EMS', secondaryEmergencyNumber: '112' },
  { state: 'Oyo', cities: ['Ibadan', 'Ogbomoso', 'Oyo'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Oyo EMS', secondaryEmergencyNumber: '615' },
  { state: 'Kano', cities: ['Kano', 'Nassarawa', 'Fagge'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Enugu', cities: ['Enugu', 'Nsukka', 'Awgu'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Ogun', cities: ['Abeokuta', 'Sagamu', 'Ota'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Ogun EMS', secondaryEmergencyNumber: '112' },
  { state: 'Kaduna', cities: ['Kaduna', 'Zaria', 'Kafanchan'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Anambra', cities: ['Awka', 'Onitsha', 'Nnewi'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Delta', cities: ['Asaba', 'Warri', 'Sapele'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Edo', cities: ['Benin City', 'Ekpoma', 'Auchi'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Abia', cities: ['Umuahia', 'Aba'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Adamawa', cities: ['Yola', 'Mubi'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Akwa Ibom', cities: ['Uyo', 'Eket', 'Ikot Ekpene'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Bauchi', cities: ['Bauchi', 'Azare'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Bayelsa', cities: ['Yenagoa'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Benue', cities: ['Makurdi', 'Gboko', 'Otukpo'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Borno', cities: ['Maiduguri'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Cross River', cities: ['Calabar', 'Ikom'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Ebonyi', cities: ['Abakaliki'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Ekiti', cities: ['Ado-Ekiti'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Gombe', cities: ['Gombe'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Imo', cities: ['Owerri', 'Orlu'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Jigawa', cities: ['Dutse'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Katsina', cities: ['Katsina', 'Funtua'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Kebbi', cities: ['Birnin Kebbi'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Kogi', cities: ['Lokoja', 'Okene'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Kwara', cities: ['Ilorin', 'Offa'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Nasarawa', cities: ['Lafia', 'Keffi'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Niger', cities: ['Minna', 'Suleja'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Ondo', cities: ['Akure', 'Ondo', 'Owo'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Osun', cities: ['Osogbo', 'Ile-Ife'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Plateau', cities: ['Jos'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Sokoto', cities: ['Sokoto'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Taraba', cities: ['Jalingo'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Yobe', cities: ['Damaturu'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
  { state: 'Zamfara', cities: ['Gusau'], primaryEmergencyNumber: '112', secondaryEmergencyLabel: 'Emergency', secondaryEmergencyNumber: '112' },
];

export function getEmergencyHotlineForState(stateName?: string | null): {
  state: string;
  primary: string;
  secondaryLabel: string;
  secondaryNumber: string;
} {
  const normalized = (stateName || 'Lagos').trim().toLowerCase();
  const match =
    NIGERIA_LOCATIONS.find((l) => l.state.toLowerCase() === normalized) ?? NIGERIA_LOCATIONS[0]!;
  return {
    state: match.state,
    primary: match.primaryEmergencyNumber,
    secondaryLabel: match.secondaryEmergencyLabel,
    secondaryNumber: match.secondaryEmergencyNumber,
  };
}
