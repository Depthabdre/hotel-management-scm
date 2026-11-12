import { Guest, Reservation, Room } from '@prisma/client';
import { logger } from '../utils/logger';
import sendEmail from '../providers/email.provider';
import { renderEmail } from '../providers/email-template';
import { nightsBetween } from '../serializers/reservation.serializer';

type ReservationForEmail = Reservation & { room: Room; guest: Guest };

const asDate = (value: Date) => value.toISOString().slice(0, 10);

function stayLine(reservation: ReservationForEmail) {
  const nights = nightsBetween(reservation.checkIn, reservation.checkOut);
  const label = nights === 1 ? 'night' : 'nights';
  return `Room ${reservation.room.number} from ${asDate(reservation.checkIn)} to ${asDate(reservation.checkOut)}, ${nights} ${label}.`;
}

// Guest email is optional on the record, so every send is best-effort and never throws.
function dispatch(reservation: ReservationForEmail, subject: string, text: string, html: string) {
  const to = reservation.guest.email;
  if (!to) {
    logger.info(`No email on file for guest ${reservation.guest.id}; skipping ${subject}`);
    return;
  }

  sendEmail(to, subject, text, html).catch((e) => logger.error(`${subject} email failed`, e));
}

export const guestEmailService = {
  bookingConfirmed(reservation: ReservationForEmail) {
    const stay = stayLine(reservation);
    const total = `${reservation.totalAmount.toFixed(2)} ETB`;

    dispatch(
      reservation,
      `Your Hillside Hotel booking is confirmed`,
      `Your booking is confirmed. ${stay} Total ${total}.`,
      renderEmail({
        heading: 'Your booking is confirmed',
        greeting: `Hello ${reservation.guest.fullName},`,
        intro: `We look forward to hosting you. ${stay}`,
        note: `Booking reference ${reservation.id}. Estimated total ${total}. Please bring a valid ID for check-in.`,
      }),
    );
  },

  bookingCancelled(reservation: ReservationForEmail) {
    const stay = stayLine(reservation);

    dispatch(
      reservation,
      `Your Hillside Hotel booking has been cancelled`,
      `Your booking has been cancelled. ${stay}`,
      renderEmail({
        heading: 'Your booking has been cancelled',
        greeting: `Hello ${reservation.guest.fullName},`,
        intro: `Your reservation has been cancelled. ${stay}`,
        note: `Booking reference ${reservation.id}. If this was not expected please contact the front desk.`,
      }),
    );
  },
};
