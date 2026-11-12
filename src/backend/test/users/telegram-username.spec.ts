import { createUserSchema, updateUserSchema } from '../../src/validators/user.validators';

const base = {
  firstName: 'Sara',
  lastName: 'Tesfaye',
  email: 'sara@example.com',
  role: 'FRONT_DESK',
};

describe('telegram username validation', () => {
  it('strips a leading at sign on create', () => {
    const result = createUserSchema.parse({ ...base, telegramUsername: '@sara_t' });
    expect(result.telegramUsername).toBe('sara_t');
  });

  it('accepts a bare username unchanged', () => {
    const result = createUserSchema.parse({ ...base, telegramUsername: 'sara_t' });
    expect(result.telegramUsername).toBe('sara_t');
  });

  it('trims surrounding whitespace', () => {
    const result = updateUserSchema.parse({ telegramUsername: '  @sara_t  ' });
    expect(result.telegramUsername).toBe('sara_t');
  });

  it('clears the username when given an empty string', () => {
    const result = updateUserSchema.parse({ telegramUsername: '' });
    expect(result.telegramUsername).toBeNull();
  });

  it('rejects a username that is too short', () => {
    expect(() => updateUserSchema.parse({ telegramUsername: 'abc' })).toThrow();
  });

  it('rejects characters telegram does not allow', () => {
    expect(() => updateUserSchema.parse({ telegramUsername: 'sara-tesfaye' })).toThrow();
    expect(() => updateUserSchema.parse({ telegramUsername: 'sara tesfaye' })).toThrow();
  });

  it('leaves the field absent when not supplied', () => {
    const result = createUserSchema.parse(base);
    expect(result.telegramUsername).toBeUndefined();
  });
});
