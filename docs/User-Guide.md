# User guide — v0.1

1. Follow README setup against a disposable local database and seed synthetic accounts.
2. Open `/en/login` and sign in as `frontdesk@hotel.local` with local fixture password `password123`.
3. Review the front desk dashboard. Use Reservations to select/create a synthetic guest, available room, and confirmed reservation.
4. Open Check-in, select the reservation, verify guest information and capture/upload a synthetic ID image. This requires configured Cloudinary credentials in the ignored backend environment.
5. Complete check-in. Confirm the reservation is checked in, the room is occupied, and the stay folio exists.

Never upload a real identity document for this assignment. Invalid credentials should remain at login; unauthorized roles should be refused. If identity data is missing, complete it before retrying check-in. UI labels can vary by locale. This guide is newly prepared and awaits team walkthrough verification.
