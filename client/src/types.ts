export type User = { email: string; roles: string[] }

export type Table = {
  id: number
  number: number
  seats: number
  location: string
}

export type TableAvailability = Table & {
  isBooked: boolean
  fitsParty: boolean
  isAvailable: boolean
}

export type Restaurant = {
  id: number
  name: string
  cuisine: string
  city: string
  address: string
  description: string
  imageUrl: string | null
  modelUrl: string | null
  opensAt: string
  closesAt: string
  tableCount: number
  maxSeats: number
  isActive: boolean
}

export type Reservation = {
  id: number
  referenceCode: string
  restaurantId: number
  restaurantName: string
  tableNumber: number
  tableLocation: string
  date: string
  startTime: string
  endTime: string
  partySize: number
  guestName: string
  specialRequests: string | null
  status: 'Confirmed' | 'Completed' | 'Cancelled'
  canCancel: boolean
}

export type AdminTable = Table & { isActive: boolean }

export type AdminReservation = Reservation & { guestPhone: string }
