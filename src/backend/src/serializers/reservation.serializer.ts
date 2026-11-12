import { Reservation, Room, RoomType, Guest, User, Folio, FolioItem } from '@prisma/client';
import { serializeFolio } from './folio.serializer';
import { serializeUserSummary } from './user.serializer';

type FolioWithItems = Folio & {
  items: FolioItem[];
};

type ReservationWithRelations = Reservation & {
  room: Room & { type: RoomType };
  guest: Guest;
  createdBy: User;
  folio?: FolioWithItems | null;
};

export function nightsBetween(checkIn: Date, checkOut: Date) {
  return Math.round((checkOut.getTime() - checkIn.getTime()) / 86_400_000);
}

export function serializeReservation(reservation: ReservationWithRelations) {
  const { room, guest, createdBy, checkIn, checkOut, folio, ...rest } = reservation;
  return {
    ...rest,
    nights: nightsBetween(checkIn, checkOut),
    checkIn: checkIn.toISOString().slice(0, 10),
    checkOut: checkOut.toISOString().slice(0, 10),
    guest: { id: guest.id, fullName: guest.fullName, phone: guest.phone, email: guest.email },
    room: {
      id: room.id,
      number: room.number,
      type: room.type.name,
      basePrice: room.type.basePrice.toString(),
      status: room.status,
    },
    createdBy: serializeUserSummary(createdBy),
    ...(folio ? { folio: serializeFolio(folio) } : {}),
  };
}
