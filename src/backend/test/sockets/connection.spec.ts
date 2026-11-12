import http from 'http';
import { AddressInfo } from 'net';
import { io as ioc } from 'socket.io-client';
import { Role, Room } from '@prisma/client';
import app from '../../src/app';
import { initSockets } from '../../src/sockets/socket';
import { emitRoomStatus } from '../../src/sockets/emit';
import { signAccessToken } from '../../src/utils/jwt';

let httpServer: http.Server;
let url: string;
const token = signAccessToken({ sub: 1, role: Role.MANAGER });

beforeAll((done) => {
    httpServer = http.createServer(app);
    initSockets(httpServer);
    httpServer.listen(() => {
        url = `http://localhost:${(httpServer.address() as AddressInfo).port}`;
        done();
    });
});

afterAll(() => {
    httpServer.close();
});

describe('Socket.io handshake and events', () => {
    it('rejects a connection with no token', (done) => {
        const client = ioc(url);
        client.on('connect_error', (err) => {
            expect(err.message).toBe('UNAUTHORIZED');
            client.close();
            done();
        });
    });

    it('rejects an invalid token', (done) => {
        const client = ioc(url, { auth: { token: 'not-a-jwt' } });
        client.on('connect_error', (err) => {
            expect(err.message).toBe('TOKEN_INVALID');
            client.close();
            done();
        });
    });

    it('accepts a valid token and broadcasts room:status:updated', (done) => {
        const client = ioc(url, { auth: { token } });

        client.on('connect', () => {
            client.on('room:status:updated', (payload) => {
                expect(payload.roomId).toBe(7);
                expect(payload.number).toBe('301');
                expect(payload.status).toBe('CLEANING');
                expect(payload.at).toBeTruthy();
                client.close();
                done();
            });

            emitRoomStatus({ id: 7, number: '301', status: 'CLEANING' } as unknown as Room);
        });
    });
});
