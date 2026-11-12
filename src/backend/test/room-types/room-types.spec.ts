import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const tag = `RT${suffix}`;
const owner = signAccessToken({ sub: 991001, role: Role.OWNER });
const frontDesk = signAccessToken({ sub: 991002, role: Role.FRONT_DESK });

const createdTypes: number[] = [];
const createdRooms: number[] = [];

const body = (over: Record<string, unknown> = {}) => ({
  name: `${tag} Deluxe`,
  description: 'A spacious room',
  basePrice: 4200,
  capacity: 2,
  amenities: ['wifi'],
  ...over,
});

afterAll(async () => {
  await prisma.room.deleteMany({ where: { id: { in: createdRooms } } });
  await prisma.roomTypeImage.deleteMany({ where: { roomTypeId: { in: createdTypes } } });
  await prisma.seasonalPrice.deleteMany({ where: { roomTypeId: { in: createdTypes } } });
  await prisma.roomType.deleteMany({ where: { id: { in: createdTypes } } });
  await prisma.amenity.deleteMany({ where: { label: { startsWith: tag } } });
  await prisma.auditLog.deleteMany({ where: { userId: { in: [991001, 991002] } } });
  await prisma.$disconnect();
});

const post = (payload: Record<string, unknown>, token = owner) =>
  request(app).post('/api/v1/room-types').set('Authorization', `Bearer ${token}`).send(payload);

describe('room type creation', () => {
  it('requires authentication', async () => {
    const res = await request(app).post('/api/v1/room-types').send(body());
    expect(res.status).toBe(401);
  });

  it('forbids front desk from managing types', async () => {
    const res = await post(body(), frontDesk);
    expect(res.status).toBe(403);
  });

  it('creates a type with its price, capacity and amenities', async () => {
    const res = await post(body());

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe(`${tag} Deluxe`);
    expect(res.body.data.basePrice).toBe('4200.00');
    expect(res.body.data.capacity).toBe(2);
    expect(res.body.data.amenities).toEqual([{ key: 'wifi', label: 'Wifi', icon: 'wifi' }]);
    expect(res.body.data.images).toEqual([]);
    expect(res.body.data.coverImage).toBeNull();
    expect(res.body.data.roomsCount).toBe(0);
    createdTypes.push(res.body.data.id);
  });

  it('derives the code from the name', async () => {
    const res = await request(app)
      .get(`/api/v1/room-types/${createdTypes[0]}`)
      .set('Authorization', `Bearer ${owner}`);

    expect(res.body.data.code).toBe(`${tag.toUpperCase()}_DELUXE`);
  });

  it('finds a type by its code as well as its id', async () => {
    const res = await request(app)
      .get(`/api/v1/room-types/${tag.toUpperCase()}_DELUXE`)
      .set('Authorization', `Bearer ${owner}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(createdTypes[0]);
  });

  it('rejects a duplicate name', async () => {
    const res = await post(body());
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROOM_TYPE_ALREADY_EXISTS');
  });

  it('adds an unknown amenity to the catalogue instead of rejecting it', async () => {
    const res = await post(body({ name: `${tag} Custom`, amenities: [`${tag} Espresso Machine`] }));

    expect(res.status).toBe(201);
    expect(res.body.data.amenities).toEqual([
      {
        key: `${tag.toLowerCase()}_espresso_machine`,
        label: `${tag} Espresso Machine`,
        icon: 'check',
      },
    ]);
    createdTypes.push(res.body.data.id);

    const stored = await prisma.amenity.findUnique({
      where: { key: `${tag.toLowerCase()}_espresso_machine` },
    });
    expect(stored).not.toBeNull();
  });

  it('does not store the same custom amenity twice under different spellings', async () => {
    const res = await post(
      body({
        name: `${tag} Twin`,
        amenities: [`${tag} espresso machine`, `${tag} Espresso Machine`],
      }),
    );

    expect(res.status).toBe(201);
    expect(res.body.data.amenities).toHaveLength(1);
    createdTypes.push(res.body.data.id);
  });

  it('rejects a negative price', async () => {
    const res = await post(body({ name: `${tag} Cheap`, basePrice: -5 }));
    expect(res.status).toBe(400);
  });

  it('names the offending field when validation fails', async () => {
    const res = await post(body({ name: `${tag} Tiny`, basePrice: 'not a number' }));

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('basePrice');
    expect(res.body.errors[0].field).toBe('basePrice');
  });

  it('treats the empty strings a form sends as fields nobody filled in', async () => {
    const res = await post(
      body({
        name: `${tag} Blank`,
        description: '',
        images: [{ url: 'https://images.pexels.com/photos/1/a.jpeg', caption: '' }],
      }),
    );

    expect(res.status).toBe(201);
    expect(res.body.data.description).toBeNull();
    expect(res.body.data.images[0].caption).toBeNull();
    createdTypes.push(res.body.data.id);
  });

  it('keeps an external image url but stores no Cloudinary handle for it', async () => {
    const stored = await prisma.roomTypeImage.findFirst({
      where: { roomTypeId: createdTypes[createdTypes.length - 1] },
    });

    expect(stored?.url).toBe('https://images.pexels.com/photos/1/a.jpeg');
    expect(stored?.publicId).toBeNull();
  });

  it('uses a supplied publicId over one parsed from the url', async () => {
    const res = await post(
      body({
        name: `${tag} Handled`,
        images: [
          { url: 'https://images.pexels.com/photos/9/z.jpeg', publicId: 'room-types/given' },
        ],
      }),
    );

    expect(res.status).toBe(201);
    createdTypes.push(res.body.data.id);

    const stored = await prisma.roomTypeImage.findFirst({
      where: { roomTypeId: res.body.data.id },
    });
    expect(stored?.publicId).toBe('room-types/given');
  });

  it('rejects an image url that is not https', async () => {
    const res = await post(
      body({ name: `${tag} Insecure`, images: [{ url: 'http://example.com/a.jpg' }] }),
    );

    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('images.0.url');
  });
});

describe('seasonal pricing on a type', () => {
  it('reports the base price when no season is running', async () => {
    const res = await request(app)
      .get(`/api/v1/room-types/${createdTypes[0]}`)
      .set('Authorization', `Bearer ${owner}`);

    expect(res.body.data.isSeasonalPricingApplied).toBe(false);
    expect(res.body.data.currentPrice).toBe('4200.00');
    expect(res.body.data.activeSeasonalPrice).toBeNull();
  });

  it('reports the seasonal rate while a season covers today', async () => {
    const from = new Date();
    from.setUTCHours(0, 0, 0, 0);
    from.setUTCDate(from.getUTCDate() - 1);
    const to = new Date(from);
    to.setUTCDate(to.getUTCDate() + 5);

    await prisma.seasonalPrice.create({
      data: {
        roomTypeId: createdTypes[0],
        name: `${tag} Peak`,
        startDate: from,
        endDate: to,
        rate: '5500',
      },
    });

    const res = await request(app)
      .get(`/api/v1/room-types/${createdTypes[0]}`)
      .set('Authorization', `Bearer ${owner}`);

    expect(res.body.data.isSeasonalPricingApplied).toBe(true);
    expect(res.body.data.currentPrice).toBe('5500.00');
    expect(res.body.data.basePrice).toBe('4200.00');
    expect(res.body.data.activeSeasonalPrice.name).toBe(`${tag} Peak`);
  });
});

describe('room type listing and deactivation', () => {
  it('lists types newest first with a room count', async () => {
    const res = await request(app)
      .get(`/api/v1/room-types?search=${tag}&limit=50`)
      .set('Authorization', `Bearer ${owner}`);

    expect(res.status).toBe(200);
    expect(res.body.data[0].name).toBe(`${tag} Handled`);
    expect(res.body.data[0].roomsCount).toBe(0);
  });

  it('deactivates a type without deleting it, and its rooms keep their own flag', async () => {
    const typeId = createdTypes[0];
    const room = await prisma.room.create({
      data: { number: `${tag}-1`, floor: 1, roomTypeId: typeId },
    });
    createdRooms.push(room.id);

    const res = await request(app)
      .delete(`/api/v1/room-types/${typeId}`)
      .set('Authorization', `Bearer ${owner}`);

    expect(res.status).toBe(200);
    expect(res.body.data.active).toBe(false);

    const stillThere = await prisma.roomType.findUnique({ where: { id: typeId } });
    expect(stillThere).not.toBeNull();

    // The cascade is derived, not written, so the room's own flag is untouched.
    const roomAfter = await prisma.room.findUnique({ where: { id: room.id } });
    expect(roomAfter?.active).toBe(true);
  });

  it('hides rooms of a deactivated type from availability', async () => {
    const res = await request(app)
      .get('/api/v1/rooms/availability?from=2034-01-10&to=2034-01-12&limit=100')
      .set('Authorization', `Bearer ${owner}`);

    const numbers = res.body.data.map((r: { number: string }) => r.number);
    expect(numbers).not.toContain(`${tag}-1`);
  });

  it('leaves a deactivated type out of the list by default', async () => {
    const res = await request(app)
      .get(`/api/v1/room-types?search=${tag}&limit=50`)
      .set('Authorization', `Bearer ${owner}`);

    const ids = res.body.data.map((t: { id: number }) => t.id);
    expect(ids).not.toContain(createdTypes[0]);
  });

  it('includes it when asked', async () => {
    const res = await request(app)
      .get(`/api/v1/room-types?search=${tag}&includeInactive=true&limit=50`)
      .set('Authorization', `Bearer ${owner}`);

    const ids = res.body.data.map((t: { id: number }) => t.id);
    expect(ids).toContain(createdTypes[0]);
  });

  it('brings them back when the type is reactivated', async () => {
    await request(app)
      .post(`/api/v1/room-types/${createdTypes[0]}/activate`)
      .set('Authorization', `Bearer ${owner}`);

    const res = await request(app)
      .get('/api/v1/rooms/availability?from=2034-01-10&to=2034-01-12&limit=100')
      .set('Authorization', `Bearer ${owner}`);

    const numbers = res.body.data.map((r: { number: string }) => r.number);
    expect(numbers).toContain(`${tag}-1`);
  });
});

describe('amenity catalogue', () => {
  it('lists amenities with their icons', async () => {
    const res = await request(app)
      .get('/api/v1/room-types/amenities')
      .set('Authorization', `Bearer ${owner}`);

    expect(res.status).toBe(200);
    const wifi = res.body.data.find((a: { key: string }) => a.key === 'wifi');
    expect(wifi).toMatchObject({ key: 'wifi', icon: 'wifi' });
  });

  it('derives the key from the label so it cannot be mistyped', async () => {
    const res = await request(app)
      .post('/api/v1/room-types/amenities')
      .set('Authorization', `Bearer ${owner}`)
      .send({ label: `${tag} Coffee Machine`, icon: 'coffee' });

    expect(res.status).toBe(201);
    expect(res.body.data.key).toBe(`${tag.toLowerCase()}_coffee_machine`);
  });

  it('rejects a duplicate amenity', async () => {
    const res = await request(app)
      .post('/api/v1/room-types/amenities')
      .set('Authorization', `Bearer ${owner}`)
      .send({ label: `${tag} Coffee Machine`, icon: 'coffee' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('AMENITY_EXISTS');
  });

  it('forbids front desk from adding amenities', async () => {
    const res = await request(app)
      .post('/api/v1/room-types/amenities')
      .set('Authorization', `Bearer ${frontDesk}`)
      .send({ label: `${tag} Nope`, icon: 'x' });

    expect(res.status).toBe(403);
  });
});

describe('gallery', () => {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const url = (name: string) =>
    `https://res.cloudinary.com/${cloud}/image/upload/v1700000000/room-types/${name}.jpg`;

  it('attaches uploaded images in the order they were sent', async () => {
    const res = await request(app)
      .patch(`/api/v1/room-types/${createdTypes[1]}`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ images: [{ url: url('a') }, { url: url('b'), caption: 'Bathroom' }] });

    expect(res.status).toBe(200);
    expect(res.body.data.images).toHaveLength(2);
    expect(res.body.data.images[0].isCover).toBe(true);
    expect(res.body.data.images[1].caption).toBe('Bathroom');
    expect(res.body.data.coverImage).toBe(url('a'));
  });

  it('keeps ids for images that stay and honours an explicit cover', async () => {
    const before = await request(app)
      .get(`/api/v1/room-types/${createdTypes[1]}`)
      .set('Authorization', `Bearer ${owner}`);
    const keptId = before.body.data.images[1].id;

    const res = await request(app)
      .patch(`/api/v1/room-types/${createdTypes[1]}`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ images: [{ url: url('b'), isCover: true }, { url: url('c') }] });

    expect(res.status).toBe(200);
    expect(res.body.data.images).toHaveLength(2);
    expect(res.body.data.images[0].id).toBe(keptId);
    expect(res.body.data.coverImage).toBe(url('b'));
  });

  it('leaves the gallery alone when images is omitted', async () => {
    const res = await request(app)
      .patch(`/api/v1/room-types/${createdTypes[1]}`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ capacity: 3 });

    expect(res.body.data.capacity).toBe(3);
    expect(res.body.data.images).toHaveLength(2);
  });

  it('rejects a reorder that does not list every image once', async () => {
    const res = await request(app)
      .patch(`/api/v1/room-types/${createdTypes[1]}/images/order`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ imageIds: [999999] });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_ORDER');
  });

  it('404s when deleting an image that belongs to another type', async () => {
    const res = await request(app)
      .delete(`/api/v1/room-types/${createdTypes[0]}/images/999999`)
      .set('Authorization', `Bearer ${owner}`);

    expect(res.status).toBe(404);
  });
});
