beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.BOT_TOKEN = 'test_token';
  process.env.WEBHOOK_SECRET = 'test_secret';
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/newage_bot_test';
  process.env.REDIS_HOST = 'localhost';
  process.env.REDIS_PORT = '6379';
});

afterEach(() => {
  jest.clearAllMocks();
});
